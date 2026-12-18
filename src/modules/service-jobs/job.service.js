const { query, executeTransaction, sql } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Generate unique job number: JOB-YYYYMMDD-XXXX
 */
const generateJobNo = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `JOB-${dateStr}-${randomSuffix}`;
};

const billingValues = (data, coverageType = 'NON_AMC') => {
  const serviceCharge = Number(data.serviceCharge || 0);
  const discountAmount = Number(data.discountAmount || 0);
  const paidAmount = Number(data.paidAmount || 0);

  if (discountAmount > serviceCharge) {
    throw ApiError.badRequest('AMC benefit/discount cannot exceed the service charge');
  }
  const payableAmount = serviceCharge - discountAmount;
  if (paidAmount > payableAmount) {
    throw ApiError.badRequest('Paid amount cannot exceed the payable amount');
  }

  let paymentStatus = 'PENDING';
  if (coverageType === 'AMC' && payableAmount === 0) paymentStatus = 'COVERED';
  else if (payableAmount > 0 && paidAmount >= payableAmount) paymentStatus = 'PAID';
  else if (paidAmount > 0) paymentStatus = 'PARTIAL';

  return { serviceCharge, discountAmount, payableAmount, paidAmount, paymentStatus };
};

/**
 * Create Service Job
 */
const createJob = async (data) => {
  const jobNo = generateJobNo();
  const coverageType = data.coverageType === 'AMC' ? 'AMC' : 'NON_AMC';

  const asset = await query(
    `SELECT id FROM dbo.tbl_CustomerAssets
     WHERE id = @assetId AND customerId = @customerId AND isDeleted = 0`,
    { assetId: data.assetId, customerId: data.customerId }
  );
  if (asset.recordset.length === 0) {
    throw ApiError.badRequest('Select a valid appliance belonging to this customer');
  }

  if (coverageType === 'AMC') {
    if (!data.amcContractId) {
      throw ApiError.badRequest('Select an active AMC contract for an AMC-covered job');
    }
    const amc = await query(
      `SELECT amc.id
       FROM dbo.tbl_AMCContracts amc
       INNER JOIN dbo.tbl_AMCContractAssets aca ON aca.amcContractId = amc.id
       WHERE amc.id = @amcContractId
         AND amc.customerId = @customerId
         AND aca.customerAssetId = @assetId
         AND amc.contractStatus = 'ACTIVE'`,
      {
        amcContractId: data.amcContractId,
        customerId: data.customerId,
        assetId: data.assetId
      }
    );
    if (amc.recordset.length === 0) {
      throw ApiError.badRequest('The selected AMC does not actively cover this appliance');
    }
  }

  const billing = billingValues(data, coverageType);

  const result = await query(
    `INSERT INTO dbo.tbl_ServiceJobs (
      jobNo, customerId, assetId, amcContractId, scheduleId, type, priority, complaint, status, preferredDate, source,
      coverageType, serviceCharge, discountAmount, payableAmount, paidAmount, paymentStatus, paymentMethod, billingNotes
    ) OUTPUT INSERTED.* VALUES (
      @jobNo, @customerId, @assetId, @amcContractId, @scheduleId, @type, @priority, @complaint, 'CREATED', @preferredDate, 'MANUAL',
      @coverageType, @serviceCharge, @discountAmount, @payableAmount, @paidAmount, @paymentStatus, @paymentMethod, @billingNotes
    )`,
    {
      jobNo,
      customerId: data.customerId,
      assetId: data.assetId || null,
      amcContractId: data.amcContractId || null,
      scheduleId: data.scheduleId || null,
      type: data.type || 'AMC_SERVICE',
      priority: data.priority || 'NORMAL',
      complaint: data.complaint || null,
      preferredDate: data.preferredDate || null,
      coverageType,
      ...billing,
      paymentMethod: data.paymentMethod || null,
      billingNotes: data.billingNotes || null
    }
  );

  return result.recordset[0];
};

const updateJobBilling = async (jobId, data, actorUserId = 1) => {
  const job = await getJobById(jobId);
  const billing = billingValues(data, job.coverageType || 'NON_AMC');

  await query(
    `UPDATE dbo.tbl_ServiceJobs SET
       serviceCharge = @serviceCharge,
       discountAmount = @discountAmount,
       payableAmount = @payableAmount,
       paidAmount = @paidAmount,
       paymentStatus = @paymentStatus,
       paymentMethod = @paymentMethod,
       billingNotes = @billingNotes,
       updatedAt = GETDATE()
     WHERE id = @jobId`,
    {
      jobId,
      ...billing,
      paymentMethod: data.paymentMethod || null,
      billingNotes: data.billingNotes || null
    }
  );

  await query(
    `INSERT INTO dbo.tbl_AuditLogs (actorUserId, action, entityType, entityId, metadata)
     VALUES (@actorUserId, 'JOB_BILLING_UPDATED', 'ServiceJob', @jobId, @metadata)`,
    {
      actorUserId,
      jobId,
      metadata: JSON.stringify({
        coverageType: job.coverageType,
        ...billing,
        paymentMethod: data.paymentMethod || null
      })
    }
  );

  return await getJobById(jobId);
};

/**
 * Paginated Service Jobs List with Search & Multi-Filters
 */
const getJobs = async (queryParams) => {
  const page = parseInt(queryParams.page, 10) || 1;
  const limit = parseInt(queryParams.limit, 10) || 20;
  const offset = (page - 1) * limit;

  const status = queryParams.status;
  const priority = queryParams.priority;
  const type = queryParams.type;
  const engineerId = queryParams.engineerId;
  const customerId = queryParams.customerId;
  const amcContractId = queryParams.amcContractId;
  const search = queryParams.search;
  const startDate = queryParams.startDate;
  const endDate = queryParams.endDate;

  let whereClause = 'WHERE 1=1';
  const params = { limit, offset };

  if (status) {
    whereClause += ' AND sj.status = @status';
    params.status = status;
  }
  if (priority) {
    whereClause += ' AND sj.priority = @priority';
    params.priority = priority;
  }
  if (type) {
    whereClause += ' AND sj.type = @type';
    params.type = type;
  }
  if (customerId) {
    whereClause += ' AND sj.customerId = @customerId';
    params.customerId = customerId;
  }
  if (amcContractId) {
    whereClause += ' AND sj.amcContractId = @amcContractId';
    params.amcContractId = amcContractId;
  }
  if (engineerId) {
    whereClause += ' AND ja.engineerId = @engineerId AND ja.status = \'ACTIVE\'';
    params.engineerId = engineerId;
  }
  if (startDate) {
    whereClause += ' AND sj.createdAt >= @startDate';
    params.startDate = startDate;
  }
  if (endDate) {
    whereClause += ' AND sj.createdAt <= @endDate';
    params.endDate = endDate;
  }
  if (search) {
    whereClause += ' AND (sj.jobNo LIKE @search OR c.name LIKE @search OR c.mobile LIKE @search OR sj.complaint LIKE @search)';
    params.search = `%${search}%`;
  }

  const countResult = await query(
    `SELECT COUNT(*) as total
     FROM dbo.tbl_ServiceJobs sj
     INNER JOIN dbo.tbl_Customers c ON sj.customerId = c.id
     LEFT JOIN dbo.tbl_JobAssignments ja ON sj.id = ja.serviceJobId AND ja.status = 'ACTIVE'
     ${whereClause}`,
    params
  );
  const total = countResult.recordset[0].total;

  const dataResult = await query(
    `SELECT sj.*, 
            c.name as customerName, c.mobile as customerMobile, c.city as customerCity,
            ca.category as assetCategory, ca.brand as assetBrand, ca.modelNo as assetModel,
            u.id as assignedEngineerId, u.name as assignedEngineerName, ep.employeeCode as engineerEmployeeCode
     FROM dbo.tbl_ServiceJobs sj
     INNER JOIN dbo.tbl_Customers c ON sj.customerId = c.id
     LEFT JOIN dbo.tbl_CustomerAssets ca ON sj.assetId = ca.id
     LEFT JOIN dbo.tbl_JobAssignments ja ON sj.id = ja.serviceJobId AND ja.status = 'ACTIVE'
     LEFT JOIN dbo.tbl_Users u ON ja.engineerId = u.id
     LEFT JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     ${whereClause}
     ORDER BY sj.id DESC
     OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`,
    params
  );

  return {
    data: dataResult.recordset,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
};

/**
 * Full Job Details including Assignment, Checklist, Remarks, Photos, Parts, Signature, Timeline
 */
const getJobById = async (jobId) => {
  const result = await query(
    `SELECT sj.*,
            c.name as customerName, c.mobile as customerMobile, c.email as customerEmail, 
            c.addressLine1, c.addressLine2, c.city, c.state, c.pincode, c.latitude as customerLat, c.longitude as customerLng,
            ca.category as assetCategory, ca.type as assetType, ca.brand as assetBrand, ca.capacity as assetCapacity, 
            ca.modelNo as assetModel, ca.serialNo as assetSerial,
            amc.contractNo, amc.contractStatus as amcStatus
     FROM dbo.tbl_ServiceJobs sj
     INNER JOIN dbo.tbl_Customers c ON sj.customerId = c.id
     LEFT JOIN dbo.tbl_CustomerAssets ca ON sj.assetId = ca.id
     LEFT JOIN dbo.tbl_AMCContracts amc ON sj.amcContractId = amc.id
     WHERE sj.id = @jobId`,
    { jobId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound(`Service job ID ${jobId} not found`);
  }

  const job = result.recordset[0];

  // 1. Active Assignment Details
  const assignRes = await query(
    `SELECT TOP 1 ja.*, u.name as engineerName, u.mobile as engineerMobile, ep.employeeCode, ep.serviceArea
     FROM dbo.tbl_JobAssignments ja
     INNER JOIN dbo.tbl_Users u ON ja.engineerId = u.id
     LEFT JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     WHERE ja.serviceJobId = @jobId
     ORDER BY CASE WHEN ja.status = 'ACTIVE' THEN 0 ELSE 1 END, ja.id DESC`,
    { jobId }
  );
  job.activeAssignment = assignRes.recordset[0] || null;

  // 2. Checklist Answers
  const checkRes = await query(`SELECT * FROM dbo.tbl_ServiceChecklists WHERE jobId = @jobId`, { jobId });
  job.checklist = checkRes.recordset[0] || null;

  // 3. Job Remarks
  const remarksRes = await query(
    `SELECT jr.*, u.name as authorName, u.role as authorRole 
     FROM dbo.tbl_JobRemarks jr
     INNER JOIN dbo.tbl_Users u ON jr.authorId = u.id
     WHERE jr.jobId = @jobId ORDER BY jr.id DESC`,
    { jobId }
  );
  job.remarks = remarksRes.recordset;

  // 4. Parts Used
  const partsRes = await query(`SELECT * FROM dbo.tbl_PartsUsed WHERE jobId = @jobId ORDER BY id ASC`, { jobId });
  job.partsUsed = partsRes.recordset;

  // 5. Job Photos & Attachments
  const attachRes = await query(`SELECT * FROM dbo.tbl_JobAttachments WHERE jobId = @jobId ORDER BY id ASC`, { jobId });
  job.attachments = attachRes.recordset;

  // 6. Customer Signature
  const sigRes = await query(`SELECT * FROM dbo.tbl_CustomerSignatures WHERE jobId = @jobId`, { jobId });
  job.signature = sigRes.recordset[0] || null;

  return job;
};

/**
 * Update Job details (priority, preferredDate, complaint, type)
 */
const updateJob = async (jobId, data) => {
  await getJobById(jobId);

  const updates = [];
  const params = { jobId };

  if (data.priority !== undefined) { updates.push('priority = @priority'); params.priority = data.priority; }
  if (data.preferredDate !== undefined) { updates.push('preferredDate = @preferredDate'); params.preferredDate = data.preferredDate; }
  if (data.complaint !== undefined) { updates.push('complaint = @complaint'); params.complaint = data.complaint; }
  if (data.type !== undefined) { updates.push('type = @type'); params.type = data.type; }

  if (updates.length > 0) {
    updates.push('updatedAt = GETDATE()');
    await query(`UPDATE dbo.tbl_ServiceJobs SET ${updates.join(', ')} WHERE id = @jobId`, params);
  }

  return await getJobById(jobId);
};

/**
 * Admin Status Override / Cancel / Close / Reopen
 */
const updateJobStatus = async (jobId, status, reason = null, adminUserId = 1) => {
  const job = await getJobById(jobId);

  let extraFields = '';
  if (status === 'COMPLETED' && !job.completedAt) {
    extraFields = ', completedAt = GETDATE()';
  }

  await query(
    `UPDATE dbo.tbl_ServiceJobs SET status = @status, updatedAt = GETDATE() ${extraFields} WHERE id = @jobId`,
    { jobId, status }
  );

  // Record audit log
  await query(
    `INSERT INTO dbo.tbl_AuditLogs (actorUserId, action, entityType, entityId, metadata)
     VALUES (@adminUserId, @action, 'ServiceJob', @jobId, @metadata)`,
    {
      adminUserId,
      action: `JOB_STATUS_CHANGED_TO_${status}`,
      jobId,
      metadata: JSON.stringify({ oldStatus: job.status, newStatus: status, reason })
    }
  );

  return { jobId, status, reason };
};

/**
 * Assign Engineer to Job
 */
const assignEngineer = async (jobId, engineerId, adminUserId = 1) => {
  const job = await getJobById(jobId);

  if (job.status === 'COMPLETED' || job.status === 'CANCELLED') {
    throw ApiError.badRequest(`Cannot assign engineer to a ${job.status} job`);
  }

  return await executeTransaction(async (transaction, request) => {
    // 1. Create JobAssignment row
    const assignReq = new sql.Request(transaction);
    await assignReq
      .input('jobId', sql.BigInt, jobId)
      .input('engineerId', sql.BigInt, engineerId)
      .input('assignedBy', sql.BigInt, adminUserId)
      .query(`
        INSERT INTO dbo.tbl_JobAssignments (serviceJobId, engineerId, assignedBy, status)
        VALUES (@jobId, @engineerId, @assignedBy, 'ACTIVE')
      `);

    // 2. Update ServiceJob status = ASSIGNED
    const updateJobReq = new sql.Request(transaction);
    await updateJobReq
      .input('jobId', sql.BigInt, jobId)
      .query(`UPDATE dbo.tbl_ServiceJobs SET status = 'ASSIGNED', updatedAt = GETDATE() WHERE id = @jobId`);

    return { jobId, engineerId, status: 'ASSIGNED' };
  });
};

/**
 * Reassign Engineer to Job (MUST PRESERVE PREVIOUS ASSIGNMENT HISTORY)
 */
const reassignEngineer = async (jobId, newEngineerId, reason = null, adminUserId = 1) => {
  await getJobById(jobId);

  return await executeTransaction(async (transaction, request) => {
    // 1. Update old active assignment status to REASSIGNED
    const markOldReq = new sql.Request(transaction);
    await markOldReq
      .input('jobId', sql.BigInt, jobId)
      .query(`
        UPDATE dbo.tbl_JobAssignments 
        SET status = 'REASSIGNED', reassignedAt = GETDATE() 
        WHERE serviceJobId = @jobId AND status = 'ACTIVE'
      `);

    // 2. Insert new active assignment row
    const createNewReq = new sql.Request(transaction);
    await createNewReq
      .input('jobId', sql.BigInt, jobId)
      .input('engineerId', sql.BigInt, newEngineerId)
      .input('assignedBy', sql.BigInt, adminUserId)
      .query(`
        INSERT INTO dbo.tbl_JobAssignments (serviceJobId, engineerId, assignedBy, status)
        VALUES (@jobId, @engineerId, @assignedBy, 'ACTIVE')
      `);

    // 3. Ensure ServiceJob status = ASSIGNED
    const updateJobReq = new sql.Request(transaction);
    await updateJobReq
      .input('jobId', sql.BigInt, jobId)
      .query(`UPDATE dbo.tbl_ServiceJobs SET status = 'ASSIGNED', updatedAt = GETDATE() WHERE id = @jobId`);

    return { jobId, newEngineerId, status: 'REASSIGNED' };
  });
};

/**
 * Unassign Active Assignment from Job
 */
const unassignEngineer = async (jobId, reason = null) => {
  await getJobById(jobId);

  await executeTransaction(async (transaction, request) => {
    const markOldReq = new sql.Request(transaction);
    await markOldReq
      .input('jobId', sql.BigInt, jobId)
      .query(`UPDATE dbo.tbl_JobAssignments SET status = 'CANCELLED' WHERE serviceJobId = @jobId AND status = 'ACTIVE'`);

    const updateJobReq = new sql.Request(transaction);
    await updateJobReq
      .input('jobId', sql.BigInt, jobId)
      .query(`UPDATE dbo.tbl_ServiceJobs SET status = 'CREATED', updatedAt = GETDATE() WHERE id = @jobId`);
  });

  return { jobId, status: 'UNASSIGNED', reason };
};

/**
 * Get Job Assignment & Status History Timeline
 */
const getJobHistory = async (jobId) => {
  const assignmentsRes = await query(
    `SELECT ja.*, 
            e.name as engineerName, e.mobile as engineerMobile, ep.employeeCode,
            a.name as assignedByName
     FROM dbo.tbl_JobAssignments ja
     INNER JOIN dbo.tbl_Users e ON ja.engineerId = e.id
     LEFT JOIN dbo.tbl_EngineerProfiles ep ON e.id = ep.userId
     INNER JOIN dbo.tbl_Users a ON ja.assignedBy = a.id
     WHERE ja.serviceJobId = @jobId
     ORDER BY ja.id ASC`,
    { jobId }
  );

  const auditRes = await query(
    `SELECT al.*, u.name as actorName
     FROM dbo.tbl_AuditLogs al
     INNER JOIN dbo.tbl_Users u ON al.actorUserId = u.id
     WHERE al.entityType = 'ServiceJob' AND al.entityId = @jobId
     ORDER BY al.id ASC`,
    { jobId }
  );

  return {
    assignmentHistory: assignmentsRes.recordset,
    auditHistory: auditRes.recordset
  };
};

/**
 * Get Service Completion Report Summary for Display / Export
 */
const getServiceReport = async (jobId) => {
  const job = await getJobById(jobId);

  return {
    summary: {
      jobNo: job.jobNo,
      type: job.type,
      priority: job.priority,
      status: job.status,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      coverageType: job.coverageType,
      serviceCharge: job.serviceCharge,
      discountAmount: job.discountAmount,
      payableAmount: job.payableAmount,
      paidAmount: job.paidAmount,
      paymentStatus: job.paymentStatus,
      paymentMethod: job.paymentMethod
    },
    customer: {
      name: job.customerName,
      mobile: job.customerMobile,
      email: job.customerEmail,
      address: `${job.addressLine1 || ''} ${job.addressLine2 || ''}, ${job.city || ''}, ${job.state || ''} ${job.pincode || ''}`
    },
    asset: {
      category: job.assetCategory,
      type: job.assetType,
      brand: job.assetBrand,
      capacity: job.assetCapacity,
      modelNo: job.assetModel,
      serialNo: job.assetSerial
    },
    assignedEngineer: job.activeAssignment ? {
      name: job.activeAssignment.engineerName,
      mobile: job.activeAssignment.engineerMobile,
      employeeCode: job.activeAssignment.employeeCode
    } : null,
    checklist: job.checklist ? JSON.parse(job.checklist.answers || '[]') : [],
    remarks: job.remarks,
    partsUsed: job.partsUsed,
    attachments: job.attachments,
    signature: job.signature
  };
};

module.exports = {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  updateJobBilling,
  updateJobStatus,
  assignEngineer,
  reassignEngineer,
  unassignEngineer,
  getJobHistory,
  getServiceReport
};
