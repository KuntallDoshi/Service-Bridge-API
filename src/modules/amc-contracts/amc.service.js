const { query, executeTransaction, sql } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Generate unique contract number: AMC-YYYYMMDD-XXXX
 */
const generateContractNo = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `AMC-${dateStr}-${randomSuffix}`;
};

/**
 * Helper to calculate schedule dates evenly between startDate and endDate
 */
const calculateScheduleDates = (startDateStr, endDateStr, count) => {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  const diffMs = end.getTime() - start.getTime();

  if (diffMs <= 0) {
    throw ApiError.unprocessable('AMC end date must be after start date', 'AMC_DATE_INVALID');
  }

  const intervalMs = diffMs / count;
  const dates = [];

  for (let i = 0; i < count; i++) {
    const scheduleDate = new Date(start.getTime() + intervalMs * i + intervalMs / 2);
    dates.push(scheduleDate.toISOString().slice(0, 10));
  }

  return dates;
};

/**
 * Transactional AMC Contract Registration
 */
const createAmcContract = async (payload, organizationId = 1, createdByUserId = null) => {
  const { customer, amc, assets, generateSchedule } = payload;

  return await executeTransaction(async (transaction, request) => {
    let customerId = customer.customerId;

    // 1. Resolve or Create Customer
    if (!customerId) {
      // Check existing by mobile
      const checkCust = await request
        .input('mobile', sql.NVarChar, customer.mobile)
        .input('orgId', sql.BigInt, organizationId)
        .query(`SELECT id FROM dbo.tbl_Customers WHERE mobile = @mobile AND organizationId = @orgId`);

      if (checkCust.recordset.length > 0) {
        customerId = checkCust.recordset[0].id;
      } else {
        const addr = customer.address || {};
        const insertCustReq = new sql.Request(transaction);
        const newCust = await insertCustReq
          .input('orgId', sql.BigInt, organizationId)
          .input('name', sql.NVarChar, customer.name)
          .input('mobile', sql.NVarChar, customer.mobile)
          .input('email', sql.NVarChar, customer.email || null)
          .input('line1', sql.NVarChar, addr.line1 || null)
          .input('line2', sql.NVarChar, addr.line2 || null)
          .input('city', sql.NVarChar, addr.city || null)
          .input('state', sql.NVarChar, addr.state || null)
          .input('pincode', sql.NVarChar, addr.pincode || null)
          .input('lat', sql.Decimal(10, 8), addr.latitude || null)
          .input('lng', sql.Decimal(11, 8), addr.longitude || null)
          .input('createdByUserId', sql.BigInt, createdByUserId)
          .query(`
            INSERT INTO dbo.tbl_Customers (
              organizationId, name, mobile, email, addressLine1, addressLine2, city, state, pincode, latitude, longitude, createdByUserId
            ) OUTPUT INSERTED.id VALUES (
              @orgId, @name, @mobile, @email, @line1, @line2, @city, @state, @pincode, @lat, @lng, @createdByUserId
            )
          `);
        customerId = newCust.recordset[0].id;
      }
    }

    // 2. Create AMC Contract
    const contractNo = generateContractNo();
    const insertAmcReq = new sql.Request(transaction);
    const amcResult = await insertAmcReq
      .input('customerId', sql.BigInt, customerId)
      .input('planId', sql.BigInt, amc.planId || null)
      .input('contractNo', sql.NVarChar, contractNo)
      .input('startDate', sql.Date, amc.startDate)
      .input('endDate', sql.Date, amc.endDate)
      .input('serviceCount', sql.Int, amc.numberOfServices)
      .input('amount', sql.Decimal(18, 2), amc.amount)
      .input('paymentStatus', sql.NVarChar, amc.paymentStatus || 'PENDING')
      .input('contractStatus', sql.NVarChar, 'ACTIVE')
      .input('notes', sql.NVarChar, amc.notes || null)
      .input('createdByUserId', sql.BigInt, createdByUserId)
      .query(`
        INSERT INTO dbo.tbl_AMCContracts (
          customerId, planId, contractNo, startDate, endDate, serviceCount, amount, paymentStatus, contractStatus, notes, createdByUserId
        ) OUTPUT INSERTED.* VALUES (
          @customerId, @planId, @contractNo, @startDate, @endDate, @serviceCount, @amount, @paymentStatus, @contractStatus, @notes, @createdByUserId
        )
      `);

    const newContract = amcResult.recordset[0];
    const amcContractId = newContract.id;

    // 3. Process Assets & AMCContractAssets junction
    const createdAssetIds = [];

    for (const assetObj of assets) {
      let assetId = assetObj.assetId;

      if (!assetId) {
        const insertAssetReq = new sql.Request(transaction);
        const newAssetRes = await insertAssetReq
          .input('customerId', sql.BigInt, customerId)
          .input('category', sql.NVarChar, assetObj.category || 'AC')
          .input('type', sql.NVarChar, assetObj.type || null)
          .input('brand', sql.NVarChar, assetObj.brand || null)
          .input('capacity', sql.NVarChar, assetObj.capacity || null)
          .input('modelNo', sql.NVarChar, assetObj.modelNo || null)
          .input('serialNo', sql.NVarChar, assetObj.serialNo || null)
          .query(`
            INSERT INTO dbo.tbl_CustomerAssets (
              customerId, category, type, brand, capacity, modelNo, serialNo
            ) OUTPUT INSERTED.id VALUES (
              @customerId, @category, @type, @brand, @capacity, @modelNo, @serialNo
            )
          `);
        assetId = newAssetRes.recordset[0].id;
      }

      createdAssetIds.push(assetId);

      const insertJunctionReq = new sql.Request(transaction);
      await insertJunctionReq
        .input('amcContractId', sql.BigInt, amcContractId)
        .input('customerAssetId', sql.BigInt, assetId)
        .query(`
          INSERT INTO dbo.tbl_AMCContractAssets (amcContractId, customerAssetId, status)
          VALUES (@amcContractId, @customerAssetId, 'ACTIVE')
        `);
    }

    // 4. Initial Payment Entry if supplied
    if (amc.paymentStatus === 'PAID' || amc.paymentStatus === 'PARTIAL') {
      const insertPayReq = new sql.Request(transaction);
      await insertPayReq
        .input('customerId', sql.BigInt, customerId)
        .input('amcContractId', sql.BigInt, amcContractId)
        .input('amount', sql.Decimal(18, 2), amc.amount)
        .input('status', sql.NVarChar, amc.paymentStatus)
        .input('invoiceNo', sql.NVarChar, `INV-${contractNo}`)
        .query(`
          INSERT INTO dbo.tbl_Payments (customerId, amcContractId, amount, status, invoiceNo, method)
          VALUES (@customerId, @amcContractId, @amount, @status, @invoiceNo, 'CASH')
        `);
    }

    // 5. Generate Service Schedules if requested
    if (generateSchedule) {
      const scheduleDates = calculateScheduleDates(amc.startDate, amc.endDate, amc.numberOfServices);

      for (let seq = 0; seq < scheduleDates.length; seq++) {
        const dueDate = scheduleDates[seq];
        const primaryAssetId = createdAssetIds[0] || null;

        const insertScheduleReq = new sql.Request(transaction);
        await insertScheduleReq
          .input('amcContractId', sql.BigInt, amcContractId)
          .input('customerAssetId', sql.BigInt, primaryAssetId)
          .input('sequenceNo', sql.Int, seq + 1)
          .input('dueDate', sql.Date, dueDate)
          .input('status', sql.NVarChar, 'PLANNED')
          .input('generatedBy', sql.NVarChar, 'AUTO')
          .query(`
            INSERT INTO dbo.tbl_ServiceSchedules (amcContractId, customerAssetId, sequenceNo, dueDate, status, generatedBy)
            VALUES (@amcContractId, @customerAssetId, @sequenceNo, @dueDate, @status, @generatedBy)
          `);
      }
    }

    return newContract;
  });
};

/**
 * List AMC Contracts with Filters
 */
const getAmcContracts = async (queryParams) => {
  const page = parseInt(queryParams.page, 10) || 1;
  const limit = parseInt(queryParams.limit, 10) || 20;
  const offset = (page - 1) * limit;
  const status = queryParams.status; // ACTIVE, EXPIRED, EXPIRING, etc.
  const paymentStatus = queryParams.paymentStatus;
  const search = queryParams.search;

  let whereClause = 'WHERE 1=1';
  const params = { limit, offset };

  if (status) {
    if (status === 'expiringSoon') {
      whereClause += ` AND amc.contractStatus = 'ACTIVE' AND amc.endDate BETWEEN GETDATE() AND DATEADD(day, 30, GETDATE())`;
    } else {
      whereClause += ` AND amc.contractStatus = @status`;
      params.status = status;
    }
  }

  if (paymentStatus) {
    whereClause += ` AND amc.paymentStatus = @paymentStatus`;
    params.paymentStatus = paymentStatus;
  }

  if (search) {
    whereClause += ` AND (amc.contractNo LIKE @search OR c.name LIKE @search OR c.mobile LIKE @search)`;
    params.search = `%${search}%`;
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM dbo.tbl_AMCContracts amc INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id ${whereClause}`,
    params
  );
  const total = countResult.recordset[0].total;

  const dataResult = await query(
    `SELECT amc.*, c.name as customerName, c.mobile as customerMobile, c.city as customerCity,
            p.name as planName,
            (SELECT COUNT(*) FROM dbo.tbl_AMCContractAssets WHERE amcContractId = amc.id) as assetCount,
            (SELECT COUNT(*) FROM dbo.tbl_ServiceSchedules WHERE amcContractId = amc.id) as totalSchedules,
            (SELECT COUNT(*) FROM dbo.tbl_ServiceSchedules WHERE amcContractId = amc.id AND status = 'COMPLETED') as completedSchedules
     FROM dbo.tbl_AMCContracts amc
     INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id
     LEFT JOIN dbo.tbl_AMCPlans p ON amc.planId = p.id
     ${whereClause}
     ORDER BY amc.id DESC
     OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`,
    params
  );

  return {
    data: dataResult.recordset,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
};

/**
 * Get AMC Contract Detail with Customer, Assets, Schedules, Payments
 */
const getAmcById = async (amcId) => {
  const result = await query(
    `SELECT amc.*, c.name as customerName, c.mobile as customerMobile, c.email as customerEmail, c.addressLine1, c.city,
            p.name as planName
     FROM dbo.tbl_AMCContracts amc
     INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id
     LEFT JOIN dbo.tbl_AMCPlans p ON amc.planId = p.id
     WHERE amc.id = @amcId`,
    { amcId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound(`AMC Contract with ID ${amcId} not found`);
  }

  const contract = result.recordset[0];

  // Linked Assets
  const assetsRes = await query(
    `SELECT ca.* 
     FROM dbo.tbl_CustomerAssets ca
     INNER JOIN dbo.tbl_AMCContractAssets caa ON ca.id = caa.customerAssetId
     WHERE caa.amcContractId = @amcId AND ca.isDeleted = 0`,
    { amcId }
  );
  contract.assets = assetsRes.recordset;

  // Schedules
  const scheduleRes = await query(
    `SELECT ss.* 
     FROM dbo.tbl_ServiceSchedules ss
     WHERE ss.amcContractId = @amcId
     ORDER BY ss.sequenceNo ASC`,
    { amcId }
  );
  contract.schedules = scheduleRes.recordset;

  // Payments
  const paymentRes = await query(
    `SELECT p.* 
     FROM dbo.tbl_Payments p
     WHERE p.amcContractId = @amcId
     ORDER BY p.id DESC`,
    { amcId }
  );
  contract.payments = paymentRes.recordset;

  return contract;
};

/**
 * Upload & Link AMC Document (Multer handler result)
 */
const uploadAmcDocument = async (amcId, fileRelativePath) => {
  await getAmcById(amcId);

  await query(
    `UPDATE dbo.tbl_AMCContracts SET documentUrl = @documentUrl, updatedAt = GETDATE() WHERE id = @amcId`,
    { amcId, documentUrl: fileRelativePath }
  );

  return { amcId, documentUrl: fileRelativePath };
};

/**
 * Update Contract Status
 */
const updateAmcStatus = async (amcId, status, reason = null) => {
  await getAmcById(amcId);

  await query(
    `UPDATE dbo.tbl_AMCContracts 
     SET contractStatus = @status, 
         notes = ISNULL(notes, '') + @reason, 
         updatedAt = GETDATE() 
     WHERE id = @amcId`,
    { amcId, status, reason: reason ? `\n[Status Change to ${status}]: ${reason}` : '' }
  );

  return { amcId, contractStatus: status };
};

/**
 * Renew Contract into new AMC record (preserving history)
 */
const renewAmcContract = async (amcId, renewData) => {
  const oldContract = await getAmcById(amcId);

  const newStartDate = renewData.startDate || new Date().toISOString().slice(0, 10);
  const newEndDate = renewData.endDate || new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);
  const contractNo = generateContractNo();

  return await executeTransaction(async (transaction, request) => {
    // 1. Mark old contract RENEWED
    const markOldReq = new sql.Request(transaction);
    await markOldReq
      .input('amcId', sql.BigInt, amcId)
      .query(`UPDATE dbo.tbl_AMCContracts SET contractStatus = 'RENEWED', updatedAt = GETDATE() WHERE id = @amcId`);

    // 2. Create new contract
    const createNewReq = new sql.Request(transaction);
    const newAmcRes = await createNewReq
      .input('customerId', sql.BigInt, oldContract.customerId)
      .input('planId', sql.BigInt, oldContract.planId || null)
      .input('contractNo', sql.NVarChar, contractNo)
      .input('startDate', sql.Date, newStartDate)
      .input('endDate', sql.Date, newEndDate)
      .input('serviceCount', sql.Int, renewData.numberOfServices || oldContract.serviceCount)
      .input('amount', sql.Decimal(18, 2), renewData.amount || oldContract.amount)
      .input('paymentStatus', sql.NVarChar, renewData.paymentStatus || 'PENDING')
      .input('contractStatus', sql.NVarChar, 'ACTIVE')
      .input('previousAmcId', sql.BigInt, amcId)
      .query(`
        INSERT INTO dbo.tbl_AMCContracts (
          customerId, planId, contractNo, startDate, endDate, serviceCount, amount, paymentStatus, contractStatus, previousAmcId
        ) OUTPUT INSERTED.* VALUES (
          @customerId, @planId, @contractNo, @startDate, @endDate, @serviceCount, @amount, @paymentStatus, @contractStatus, @previousAmcId
        )
      `);

    const newAmc = newAmcRes.recordset[0];

    // 3. Relink existing assets
    for (const asset of oldContract.assets) {
      const linkReq = new sql.Request(transaction);
      await linkReq
        .input('newAmcId', sql.BigInt, newAmc.id)
        .input('assetId', sql.BigInt, asset.id)
        .query(`
          INSERT INTO dbo.tbl_AMCContractAssets (amcContractId, customerAssetId, status)
          VALUES (@newAmcId, @assetId, 'ACTIVE')
        `);
    }

    return newAmc;
  });
};

/**
 * Update AMC Contract Details
 */
const updateAmcDetails = async (amcId, updateData) => {
  await getAmcById(amcId);
  const updates = [];
  const params = { amcId };

  if (updateData.notes !== undefined) { updates.push('notes = @notes'); params.notes = updateData.notes; }
  if (updateData.amount !== undefined) { updates.push('amount = @amount'); params.amount = updateData.amount; }
  if (updateData.paymentStatus !== undefined) { updates.push('paymentStatus = @paymentStatus'); params.paymentStatus = updateData.paymentStatus; }
  if (updateData.endDate !== undefined) { updates.push('endDate = @endDate'); params.endDate = updateData.endDate; }

  if (updates.length > 0) {
    updates.push('updatedAt = GETDATE()');
    await query(`UPDATE dbo.tbl_AMCContracts SET ${updates.join(', ')} WHERE id = @amcId`, params);
  }

  return await getAmcById(amcId);
};

/**
 * Attach Asset to existing AMC Contract
 */
const attachAssetToAmc = async (amcId, assetId) => {
  await getAmcById(amcId);

  await query(
    `IF NOT EXISTS (SELECT 1 FROM dbo.tbl_AMCContractAssets WHERE amcContractId = @amcId AND customerAssetId = @assetId)
     BEGIN
       INSERT INTO dbo.tbl_AMCContractAssets (amcContractId, customerAssetId, status)
       VALUES (@amcId, @assetId, 'ACTIVE')
     END`,
    { amcId, assetId }
  );

  return { amcId, assetId, status: 'ATTACHED' };
};

/**
 * Detach Asset from AMC Contract
 */
const detachAssetFromAmc = async (amcId, assetId) => {
  await getAmcById(amcId);

  await query(
    `DELETE FROM dbo.tbl_AMCContractAssets WHERE amcContractId = @amcId AND customerAssetId = @assetId`,
    { amcId, assetId }
  );

  return { amcId, assetId, status: 'DETACHED' };
};

/**
 * Get AMC Service Usage Breakdown (Included vs Completed vs Remaining)
 */
const getAmcUsage = async (amcId) => {
  const amc = await getAmcById(amcId);

  const usageRes = await query(
    `SELECT 
       COUNT(*) as totalSchedules,
       SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completedServices,
       SUM(CASE WHEN status IN ('PLANNED', 'SCHEDULED') THEN 1 ELSE 0 END) as remainingServices,
       SUM(CASE WHEN status = 'CANCELLED' THEN 1 ELSE 0 END) as cancelledServices
     FROM dbo.tbl_ServiceSchedules
     WHERE amcContractId = @amcId`,
    { amcId }
  );

  const usage = usageRes.recordset[0];

  return {
    amcId,
    contractNo: amc.contractNo,
    totalServicesIncluded: amc.serviceCount,
    totalSchedulesGenerated: usage.totalSchedules,
    completedServices: usage.completedServices || 0,
    remainingServices: usage.remainingServices || 0,
    cancelledServices: usage.cancelledServices || 0
  };
};

module.exports = {
  createAmcContract,
  getAmcContracts,
  getAmcById,
  uploadAmcDocument,
  updateAmcStatus,
  renewAmcContract,
  updateAmcDetails,
  attachAssetToAmc,
  detachAssetFromAmc,
  getAmcUsage
};
