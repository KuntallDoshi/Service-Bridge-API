const { query, executeTransaction, sql } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Generate N service dates across AMC contract period
 */
const generateSchedulesForAmc = async (amcId, options = {}) => {
  // Fetch AMC contract details
  const amcRes = await query(`SELECT * FROM dbo.tbl_AMCContracts WHERE id = @amcId`, { amcId });
  if (amcRes.recordset.length === 0) {
    throw ApiError.notFound(`AMC contract with ID ${amcId} not found`);
  }

  const amc = amcRes.recordset[0];
  const count = options.serviceCount || amc.serviceCount || 4;
  const start = new Date(amc.startDate);
  const end = new Date(amc.endDate);

  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) {
    throw ApiError.unprocessable('AMC end date must be after start date');
  }

  const intervalMs = diffMs / count;
  const assetId = options.assetId || null;

  return await executeTransaction(async (transaction, request) => {
    // Optionally remove existing PLANNED schedules if re-generating
    const deleteReq = new sql.Request(transaction);
    await deleteReq
      .input('amcId', sql.BigInt, amcId)
      .query(`DELETE FROM dbo.tbl_ServiceSchedules WHERE amcContractId = @amcId AND status = 'PLANNED'`);

    const createdSchedules = [];

    for (let i = 0; i < count; i++) {
      const scheduleDate = new Date(start.getTime() + intervalMs * i + intervalMs / 2);
      const dueDateStr = scheduleDate.toISOString().slice(0, 10);
      const seqNo = i + 1;

      const insertReq = new sql.Request(transaction);
      const res = await insertReq
        .input('amcId', sql.BigInt, amcId)
        .input('assetId', sql.BigInt, assetId)
        .input('seqNo', sql.Int, seqNo)
        .input('dueDate', sql.Date, dueDateStr)
        .input('status', sql.NVarChar, 'PLANNED')
        .input('genBy', sql.NVarChar, 'MANUAL_TRIGGER')
        .query(`
          INSERT INTO dbo.tbl_ServiceSchedules (amcContractId, customerAssetId, sequenceNo, dueDate, status, generatedBy)
          OUTPUT INSERTED.*
          VALUES (@amcId, @assetId, @seqNo, @dueDate, @status, @genBy)
        `);

      createdSchedules.push(res.recordset[0]);
    }

    return createdSchedules;
  });
};

/**
 * Get Service Schedules (Calendar / List View) with Filters
 */
const getServiceSchedules = async (queryParams) => {
  const startDate = queryParams.startDate;
  const endDate = queryParams.endDate;
  const amcContractId = queryParams.amcContractId;
  const customerId = queryParams.customerId;
  const status = queryParams.status;

  let whereClause = 'WHERE 1=1';
  const params = {};

  if (startDate) {
    whereClause += ' AND ss.dueDate >= @startDate';
    params.startDate = startDate;
  }
  if (endDate) {
    whereClause += ' AND ss.dueDate <= @endDate';
    params.endDate = endDate;
  }
  if (amcContractId) {
    whereClause += ' AND ss.amcContractId = @amcContractId';
    params.amcContractId = amcContractId;
  }
  if (customerId) {
    whereClause += ' AND amc.customerId = @customerId';
    params.customerId = customerId;
  }
  if (status) {
    whereClause += ' AND ss.status = @status';
    params.status = status;
  }

  const result = await query(
    `SELECT ss.*, 
            amc.contractNo, amc.customerId,
            c.name as customerName, c.mobile as customerMobile, c.city as customerCity,
            ca.category as assetCategory, ca.brand as assetBrand, ca.modelNo as assetModel
     FROM dbo.tbl_ServiceSchedules ss
     INNER JOIN dbo.tbl_AMCContracts amc ON ss.amcContractId = amc.id
     INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id
     LEFT JOIN dbo.tbl_CustomerAssets ca ON ss.customerAssetId = ca.id
     ${whereClause}
     ORDER BY ss.dueDate ASC, ss.sequenceNo ASC`,
    params
  );

  return result.recordset;
};

/**
 * Get Schedules for a specific AMC Contract
 */
const getSchedulesByAmcId = async (amcId) => {
  const result = await query(
    `SELECT ss.*, ca.category as assetCategory, ca.brand as assetBrand, ca.modelNo as assetModel
     FROM dbo.tbl_ServiceSchedules ss
     LEFT JOIN dbo.tbl_CustomerAssets ca ON ss.customerAssetId = ca.id
     WHERE ss.amcContractId = @amcId
     ORDER BY ss.sequenceNo ASC`,
    { amcId }
  );

  return result.recordset;
};

/**
 * Create Manual Scheduled Service
 */
const createManualSchedule = async (data) => {
  const result = await query(
    `INSERT INTO dbo.tbl_ServiceSchedules (
      amcContractId, customerAssetId, sequenceNo, dueDate, windowStart, windowEnd, status, generatedBy
    ) OUTPUT INSERTED.* VALUES (
      @amcContractId, @customerAssetId, @sequenceNo, @dueDate, @windowStart, @windowEnd, 'PLANNED', 'MANUAL'
    )`,
    {
      amcContractId: data.amcContractId,
      customerAssetId: data.customerAssetId || null,
      sequenceNo: data.sequenceNo || 1,
      dueDate: data.dueDate,
      windowStart: data.windowStart || null,
      windowEnd: data.windowEnd || null
    }
  );

  return result.recordset[0];
};

/**
 * Reschedule Service
 */
const rescheduleService = async (scheduleId, data) => {
  const check = await query(`SELECT * FROM dbo.tbl_ServiceSchedules WHERE id = @scheduleId`, { scheduleId });
  if (check.recordset.length === 0) {
    throw ApiError.notFound(`Service schedule ID ${scheduleId} not found`);
  }

  const result = await query(
    `UPDATE dbo.tbl_ServiceSchedules
     SET dueDate = @dueDate,
         windowStart = @windowStart,
         windowEnd = @windowEnd,
         status = 'RESCHEDULED',
         updatedAt = GETDATE()
     OUTPUT INSERTED.*
     WHERE id = @scheduleId`,
    {
      scheduleId,
      dueDate: data.dueDate,
      windowStart: data.windowStart || null,
      windowEnd: data.windowEnd || null
    }
  );

  return result.recordset[0];
};

/**
 * Skip Schedule with Audit Reason
 */
const skipSchedule = async (scheduleId, reason) => {
  const check = await query(`SELECT * FROM dbo.tbl_ServiceSchedules WHERE id = @scheduleId`, { scheduleId });
  if (check.recordset.length === 0) {
    throw ApiError.notFound(`Service schedule ID ${scheduleId} not found`);
  }

  const result = await query(
    `UPDATE dbo.tbl_ServiceSchedules
     SET status = 'SKIPPED', updatedAt = GETDATE()
     OUTPUT INSERTED.*
     WHERE id = @scheduleId`,
    { scheduleId }
  );

  return { schedule: result.recordset[0], reason };
};

/**
 * Convert Scheduled Service into an Assignable Service Job
 */
const convertScheduleToJob = async (scheduleId, options = {}) => {
  const scheduleRes = await query(
    `SELECT ss.*, amc.customerId 
     FROM dbo.tbl_ServiceSchedules ss
     INNER JOIN dbo.tbl_AMCContracts amc ON ss.amcContractId = amc.id
     WHERE ss.id = @scheduleId`,
    { scheduleId }
  );

  if (scheduleRes.recordset.length === 0) {
    throw ApiError.notFound(`Service schedule ID ${scheduleId} not found`);
  }

  const schedule = scheduleRes.recordset[0];

  if (schedule.status === 'JOB_CREATED') {
    throw ApiError.conflict('A service job has already been created for this schedule');
  }

  const jobNo = `JOB-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

  return await executeTransaction(async (transaction, request) => {
    // 1. Mark Schedule status = JOB_CREATED
    const updateSchedReq = new sql.Request(transaction);
    await updateSchedReq
      .input('scheduleId', sql.BigInt, scheduleId)
      .query(`UPDATE dbo.tbl_ServiceSchedules SET status = 'JOB_CREATED', updatedAt = GETDATE() WHERE id = @scheduleId`);

    // 2. Create ServiceJob
    const createJobReq = new sql.Request(transaction);
    const newJobRes = await createJobReq
      .input('jobNo', sql.NVarChar, jobNo)
      .input('customerId', sql.BigInt, schedule.customerId)
      .input('assetId', sql.BigInt, schedule.customerAssetId || null)
      .input('amcContractId', sql.BigInt, schedule.amcContractId)
      .input('scheduleId', sql.BigInt, scheduleId)
      .input('type', sql.NVarChar, 'AMC_SERVICE')
      .input('priority', sql.NVarChar, options.priority || 'NORMAL')
      .input('complaint', sql.NVarChar, options.complaint || `Routine AMC Maintenance Service #${schedule.sequenceNo}`)
      .input('status', sql.NVarChar, 'CREATED')
      .input('preferredDate', sql.Date, options.preferredDate || schedule.dueDate)
      .query(`
        INSERT INTO dbo.tbl_ServiceJobs (
          jobNo, customerId, assetId, amcContractId, scheduleId, type, priority, complaint, status, preferredDate, source
        ) OUTPUT INSERTED.* VALUES (
          @jobNo, @customerId, @assetId, @amcContractId, @scheduleId, @type, @priority, @complaint, @status, @preferredDate, 'SCHEDULED'
        )
      `);

    return newJobRes.recordset[0];
  });
};

module.exports = {
  generateSchedulesForAmc,
  getServiceSchedules,
  getSchedulesByAmcId,
  createManualSchedule,
  rescheduleService,
  skipSchedule,
  convertScheduleToJob
};
