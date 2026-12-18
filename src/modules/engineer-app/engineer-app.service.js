const { query, executeTransaction, sql } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Verify Engineer Ownership of Job
 */
const verifyEngineerJobAccess = async (engineerId, jobId) => {
  const result = await query(
    `SELECT ja.*, sj.status as jobStatus 
     FROM dbo.tbl_JobAssignments ja
     INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id
     WHERE ja.serviceJobId = @jobId AND ja.engineerId = @engineerId AND ja.status = 'ACTIVE'`,
    { jobId, engineerId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.forbidden('You are not actively assigned to this service job');
  }

  return result.recordset[0];
};

/**
 * Verify that a job belongs to the engineer, including historical assignments.
 * This is intentionally read-only access; workflow mutations continue to use
 * verifyEngineerJobAccess and therefore still require an ACTIVE assignment.
 */
const verifyEngineerJobOwnership = async (engineerId, jobId) => {
  const result = await query(
    `SELECT TOP 1 ja.*, sj.status as jobStatus
     FROM dbo.tbl_JobAssignments ja
     INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id
     WHERE ja.serviceJobId = @jobId AND ja.engineerId = @engineerId
     ORDER BY ja.id DESC`,
    { jobId, engineerId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.forbidden('This service job is not assigned to your account');
  }

  return result.recordset[0];
};

/**
 * Get Today's Assigned Jobs for Logged In Engineer
 */
const getTodayJobs = async (engineerId) => {
  const result = await query(
    `SELECT sj.*, ja.assignedAt, ja.acceptedAt,
            c.name as customerName, c.mobile as customerMobile, c.addressLine1, c.city, c.latitude as customerLat, c.longitude as customerLng,
            ca.category as assetCategory, ca.brand as assetBrand, ca.modelNo as assetModel
     FROM dbo.tbl_JobAssignments ja
     INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id
     INNER JOIN dbo.tbl_Customers c ON sj.customerId = c.id
     LEFT JOIN dbo.tbl_CustomerAssets ca ON sj.assetId = ca.id
     WHERE ja.engineerId = @engineerId 
       AND ja.status = 'ACTIVE'
       AND sj.status IN ('ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS', 'ON_HOLD')
       AND (
         CAST(sj.preferredDate AS DATE) = CAST(GETDATE() AS DATE)
         OR sj.preferredDate IS NULL
         OR sj.status IN ('ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS', 'ON_HOLD')
       )
     ORDER BY CASE sj.priority WHEN 'URGENT' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'NORMAL' THEN 3 ELSE 4 END, sj.id ASC`,
    { engineerId }
  );

  return result.recordset;
};

/**
 * Get Upcoming Assigned Jobs for Logged In Engineer
 */
const getUpcomingJobs = async (engineerId) => {
  const result = await query(
    `SELECT sj.*, ja.assignedAt,
            c.name as customerName, c.mobile as customerMobile, c.city as customerCity,
            ca.category as assetCategory, ca.brand as assetBrand, ca.modelNo as assetModel
     FROM dbo.tbl_JobAssignments ja
     INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id
     INNER JOIN dbo.tbl_Customers c ON sj.customerId = c.id
     LEFT JOIN dbo.tbl_CustomerAssets ca ON sj.assetId = ca.id
     WHERE ja.engineerId = @engineerId 
       AND ja.status = 'ACTIVE'
       AND sj.preferredDate > CAST(GETDATE() AS DATE)
     ORDER BY sj.preferredDate ASC`,
    { engineerId }
  );

  return result.recordset;
};

/**
 * Get Job Completion History for Logged In Engineer
 */
const getEngineerHistoryJobs = async (engineerId) => {
  const result = await query(
    `SELECT sj.*, ja.assignedAt,
            c.name as customerName, c.mobile as customerMobile, c.city as customerCity,
            ca.category as assetCategory, ca.brand as assetBrand, ca.modelNo as assetModel
     FROM dbo.tbl_JobAssignments ja
     INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id
     INNER JOIN dbo.tbl_Customers c ON sj.customerId = c.id
     LEFT JOIN dbo.tbl_CustomerAssets ca ON sj.assetId = ca.id
     WHERE ja.engineerId = @engineerId 
       AND sj.status IN ('COMPLETED', 'CANCELLED')
     ORDER BY sj.completedAt DESC`,
    { engineerId }
  );

  return result.recordset;
};

/**
 * Accept Job Assignment
 */
const acceptJob = async (engineerId, jobId) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  await executeTransaction(async (transaction, request) => {
    const updateAssignReq = new sql.Request(transaction);
    await updateAssignReq
      .input('jobId', sql.BigInt, jobId)
      .input('engineerId', sql.BigInt, engineerId)
      .query(`UPDATE dbo.tbl_JobAssignments SET acceptedAt = GETDATE() WHERE serviceJobId = @jobId AND engineerId = @engineerId AND status = 'ACTIVE'`);

    const updateJobReq = new sql.Request(transaction);
    await updateJobReq
      .input('jobId', sql.BigInt, jobId)
      .query(`UPDATE dbo.tbl_ServiceJobs SET status = 'ACCEPTED', updatedAt = GETDATE() WHERE id = @jobId`);
  });

  return { jobId, status: 'ACCEPTED' };
};

/**
 * Start Job Service
 */
const startJob = async (engineerId, jobId, gpsData = {}) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  await query(
    `UPDATE dbo.tbl_ServiceJobs 
     SET status = 'IN_PROGRESS', startedAt = ISNULL(startedAt, GETDATE()), updatedAt = GETDATE() 
     WHERE id = @jobId`,
    { jobId }
  );

  // Update Engineer Profile Status
  await query(
    `UPDATE dbo.tbl_EngineerProfiles SET currentStatus = 'ON_JOB', updatedAt = GETDATE() WHERE userId = @engineerId`,
    { engineerId }
  );

  return { jobId, status: 'IN_PROGRESS', startedAt: new Date().toISOString(), gps: gpsData };
};

/**
 * Get Checklist for Job
 */
const getJobChecklist = async (engineerId, jobId) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  const jobRes = await query(`SELECT * FROM dbo.tbl_ServiceJobs WHERE id = @jobId`, { jobId });
  const job = jobRes.recordset[0];

  // Saved Checklist answers if any
  const checkRes = await query(`SELECT * FROM dbo.tbl_ServiceChecklists WHERE jobId = @jobId`, { jobId });
  const existingChecklist = checkRes.recordset[0] || null;

  // Template items
  const tmplRes = await query(
    `SELECT TOP 1 * FROM dbo.tbl_ChecklistTemplates WHERE jobType = @jobType AND isActive = 1 ORDER BY id DESC`,
    { jobType: job.type }
  );

  const template = tmplRes.recordset[0] || null;
  const items = template ? JSON.parse(template.items || '[]') : [];

  return {
    jobId,
    checklistTemplateId: template ? template.id : null,
    templateItems: items,
    savedAnswers: existingChecklist ? JSON.parse(existingChecklist.answers || '[]') : []
  };
};

/**
 * Save / Update Checklist Answers (Draft Mode allowed)
 */
const saveChecklist = async (engineerId, jobId, templateId, answersArray) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  const answersJson = JSON.stringify(answersArray);

  const existing = await query(`SELECT id FROM dbo.tbl_ServiceChecklists WHERE jobId = @jobId`, { jobId });

  if (existing.recordset.length > 0) {
    await query(
      `UPDATE dbo.tbl_ServiceChecklists 
       SET checklistTemplateId = @templateId, answers = @answersJson, completedAt = GETDATE() 
       WHERE jobId = @jobId`,
      { jobId, templateId: templateId || null, answersJson }
    );
  } else {
    await query(
      `INSERT INTO dbo.tbl_ServiceChecklists (jobId, checklistTemplateId, answers)
       VALUES (@jobId, @templateId, @answersJson)`,
      { jobId, templateId: templateId || null, answersJson }
    );
  }

  return { jobId, saved: true, answersCount: answersArray.length };
};

/**
 * Add Job Remarks
 */
const addRemarks = async (engineerId, jobId, data) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  const result = await query(
    `INSERT INTO dbo.tbl_JobRemarks (jobId, authorId, problem, diagnosis, actionTaken, remark)
     OUTPUT INSERTED.*
     VALUES (@jobId, @authorId, @problem, @diagnosis, @actionTaken, @remark)`,
    {
      jobId,
      authorId: engineerId,
      problem: data.problem || null,
      diagnosis: data.diagnosis || null,
      actionTaken: data.actionTaken || null,
      remark: data.remark || null
    }
  );

  return result.recordset[0];
};

/**
 * Add Part Used
 */
const addPartUsed = async (engineerId, jobId, data) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  const result = await query(
    `INSERT INTO dbo.tbl_PartsUsed (jobId, partId, partName, quantity, unitPrice, chargeable)
     OUTPUT INSERTED.*
     VALUES (@jobId, @partId, @partName, @quantity, @unitPrice, @chargeable)`,
    {
      jobId,
      partId: data.partId || null,
      partName: data.partName,
      quantity: data.quantity || 1,
      unitPrice: data.unitPrice || 0,
      chargeable: data.chargeable ? 1 : 0
    }
  );

  return result.recordset[0];
};

/**
 * Delete Part Used Entry
 */
const deletePartUsed = async (engineerId, jobId, partUsedId) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  await query(`DELETE FROM dbo.tbl_PartsUsed WHERE id = @partUsedId AND jobId = @jobId`, { partUsedId, jobId });
  return { partUsedId, deleted: true };
};

/**
 * Save Job Photo Attachment (Multer relative URL)
 */
const uploadPhoto = async (engineerId, jobId, photoType, storageUrl) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  const result = await query(
    `INSERT INTO dbo.tbl_JobAttachments (jobId, type, storageUrl, uploadedBy)
     OUTPUT INSERTED.*
     VALUES (@jobId, @type, @storageUrl, @uploadedBy)`,
    {
      jobId,
      type: photoType || 'BEFORE_PHOTO',
      storageUrl,
      uploadedBy: engineerId
    }
  );

  return result.recordset[0];
};

/**
 * Save Customer Signature (Multer relative URL)
 */
const uploadSignature = async (engineerId, jobId, signerName, storageUrl, lat = null, lng = null) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  const existing = await query(`SELECT id FROM dbo.tbl_CustomerSignatures WHERE jobId = @jobId`, { jobId });

  if (existing.recordset.length > 0) {
    await query(
      `UPDATE dbo.tbl_CustomerSignatures 
       SET signerName = @signerName, signatureUrl = @signatureUrl, signedAt = GETDATE(), latitude = @lat, longitude = @lng 
       WHERE jobId = @jobId`,
      { jobId, signerName, signatureUrl: storageUrl, lat, lng }
    );
  } else {
    await query(
      `INSERT INTO dbo.tbl_CustomerSignatures (jobId, signerName, signatureUrl, latitude, longitude)
       VALUES (@jobId, @signerName, @signatureUrl, @lat, @lng)`,
      { jobId, signerName, signatureUrl: storageUrl, lat, lng }
    );
  }

  return { jobId, signerName, signatureUrl: storageUrl };
};

/**
 * Complete Service Job Transaction & Validation Engine
 */
const completeJob = async (engineerId, jobId) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  // 1. Validation Checks
  const checkRes = await query(`SELECT * FROM dbo.tbl_ServiceChecklists WHERE jobId = @jobId`, { jobId });
  if (checkRes.recordset.length === 0) {
    throw ApiError.badRequest('Cannot complete job: Checklist answers have not been submitted', 'CHECKLIST_REQUIRED');
  }

  const sigRes = await query(`SELECT * FROM dbo.tbl_CustomerSignatures WHERE jobId = @jobId`, { jobId });
  if (sigRes.recordset.length === 0) {
    throw ApiError.badRequest('Cannot complete job: Customer signature is required', 'SIGNATURE_REQUIRED');
  }

  const jobRes = await query(`SELECT * FROM dbo.tbl_ServiceJobs WHERE id = @jobId`, { jobId });
  const job = jobRes.recordset[0];

  return await executeTransaction(async (transaction, request) => {
    // A. Update ServiceJob status = COMPLETED, completedAt = GETDATE()
    const updateJobReq = new sql.Request(transaction);
    await updateJobReq
      .input('jobId', sql.BigInt, jobId)
      .query(`UPDATE dbo.tbl_ServiceJobs SET status = 'COMPLETED', completedAt = GETDATE(), updatedAt = GETDATE() WHERE id = @jobId`);

    // B. Update JobAssignments status = COMPLETED
    const updateAssignReq = new sql.Request(transaction);
    await updateAssignReq
      .input('jobId', sql.BigInt, jobId)
      .input('engineerId', sql.BigInt, engineerId)
      .query(`UPDATE dbo.tbl_JobAssignments SET status = 'COMPLETED' WHERE serviceJobId = @jobId AND engineerId = @engineerId AND status = 'ACTIVE'`);

    // C. Update linked ServiceSchedule status = COMPLETED if linked
    if (job.scheduleId) {
      const updateSchedReq = new sql.Request(transaction);
      await updateSchedReq
        .input('scheduleId', sql.BigInt, job.scheduleId)
        .query(`UPDATE dbo.tbl_ServiceSchedules SET status = 'COMPLETED', updatedAt = GETDATE() WHERE id = @scheduleId`);
    }

    // D. Increment completedServiceCount on AMCContract if linked
    if (job.amcContractId) {
      const updateAmcReq = new sql.Request(transaction);
      await updateAmcReq
        .input('amcId', sql.BigInt, job.amcContractId)
        .query(`
          UPDATE dbo.tbl_AMCContracts 
          SET completedServiceCount = completedServiceCount + 1, updatedAt = GETDATE() 
          WHERE id = @amcId
        `);
    }

    // E. Reset Engineer status back to AVAILABLE
    const updateEngReq = new sql.Request(transaction);
    await updateEngReq
      .input('engineerId', sql.BigInt, engineerId)
      .query(`UPDATE dbo.tbl_EngineerProfiles SET currentStatus = 'AVAILABLE', updatedAt = GETDATE() WHERE userId = @engineerId`);

    return { jobId, status: 'COMPLETED', completedAt: new Date().toISOString() };
  });
};

/**
 * Update Part Used Details
 */
const updatePartUsed = async (engineerId, jobId, partUsedId, data) => {
  await verifyEngineerJobAccess(engineerId, jobId);

  const updates = [];
  const params = { partUsedId, jobId };

  if (data.quantity !== undefined) { updates.push('quantity = @quantity'); params.quantity = data.quantity; }
  if (data.unitPrice !== undefined) { updates.push('unitPrice = @unitPrice'); params.unitPrice = data.unitPrice; }

  if (updates.length > 0) {
    await query(`UPDATE dbo.tbl_PartsUsed SET ${updates.join(', ')} WHERE id = @partUsedId AND jobId = @jobId`, params);
  }

  const res = await query(`SELECT * FROM dbo.tbl_PartsUsed WHERE id = @partUsedId`, { partUsedId });
  return res.recordset[0];
};

/**
 * Get Customer Service History for Engineer Context
 */
const getCustomerServiceHistory = async (customerId) => {
  const res = await query(
    `SELECT sj.*, ep.employeeCode, u.name as engineerName
     FROM dbo.tbl_ServiceJobs sj
     LEFT JOIN dbo.tbl_JobAssignments ja ON sj.id = ja.serviceJobId AND ja.status = 'ACTIVE'
     LEFT JOIN dbo.tbl_Users u ON ja.engineerId = u.id
     LEFT JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     WHERE sj.customerId = @customerId
     ORDER BY sj.id DESC`,
    { customerId }
  );
  return res.recordset;
};

/**
 * Get Asset Specific Service History
 */
const getAssetServiceHistory = async (assetId) => {
  const res = await query(
    `SELECT sj.*, ep.employeeCode, u.name as engineerName
     FROM dbo.tbl_ServiceJobs sj
     LEFT JOIN dbo.tbl_JobAssignments ja ON sj.id = ja.serviceJobId AND ja.status = 'ACTIVE'
     LEFT JOIN dbo.tbl_Users u ON ja.engineerId = u.id
     LEFT JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     WHERE sj.assetId = @assetId
     ORDER BY sj.id DESC`,
    { assetId }
  );
  return res.recordset;
};

module.exports = {
  verifyEngineerJobAccess,
  verifyEngineerJobOwnership,
  getTodayJobs,
  getUpcomingJobs,
  getEngineerHistoryJobs,
  acceptJob,
  startJob,
  getJobChecklist,
  saveChecklist,
  addRemarks,
  addPartUsed,
  updatePartUsed,
  deletePartUsed,
  uploadPhoto,
  uploadSignature,
  completeJob,
  getCustomerServiceHistory,
  getAssetServiceHistory
};
