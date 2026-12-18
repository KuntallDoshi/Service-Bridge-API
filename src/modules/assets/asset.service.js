const { query, executeTransaction } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Add Single Asset to Customer
 */
const addAsset = async (customerId, data) => {
  const result = await query(
    `INSERT INTO dbo.tbl_CustomerAssets (
      customerId, category, type, brand, capacity, modelNo, serialNo, installationDate, warrantyInfo, notes
    ) OUTPUT INSERTED.* VALUES (
      @customerId, @category, @type, @brand, @capacity, @modelNo, @serialNo, @installationDate, @warrantyInfo, @notes
    )`,
    {
      customerId,
      category: data.category || 'AC',
      type: data.type || null,
      brand: data.brand || null,
      capacity: data.capacity || null,
      modelNo: data.modelNo || null,
      serialNo: data.serialNo || null,
      installationDate: data.installationDate || null,
      warrantyInfo: data.warrantyInfo || null,
      notes: data.notes || null
    }
  );

  return result.recordset[0];
};

/**
 * Add Bulk Assets to Customer
 */
const addBulkAssets = async (customerId, assetsArray) => {
  const insertedAssets = [];

  for (const assetData of assetsArray) {
    const asset = await addAsset(customerId, assetData);
    insertedAssets.push(asset);
  }

  return insertedAssets;
};

/**
 * Global Asset List with Filters
 */
const getGlobalAssets = async (queryParams) => {
  const page = parseInt(queryParams.page, 10) || 1;
  const limit = parseInt(queryParams.limit, 10) || 20;
  const offset = (page - 1) * limit;
  const category = queryParams.category;
  const brand = queryParams.brand;
  const customerId = queryParams.customerId;
  const amcStatus = queryParams.amcStatus;

  let whereClause = 'WHERE ca.isDeleted = 0';
  const params = { limit, offset };

  if (category) {
    whereClause += ' AND ca.category = @category';
    params.category = category;
  }
  if (brand) {
    whereClause += ' AND ca.brand LIKE @brand';
    params.brand = `%${brand}%`;
  }
  if (customerId) {
    whereClause += ' AND ca.customerId = @customerId';
    params.customerId = customerId;
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM dbo.tbl_CustomerAssets ca ${whereClause}`,
    params
  );
  const total = countResult.recordset[0].total;

  const dataResult = await query(
    `SELECT ca.*, c.name as customerName, c.mobile as customerMobile, c.city as customerCity,
            amc.id as activeAmcId, amc.contractNo as activeContractNo, amc.contractStatus as amcContractStatus
     FROM dbo.tbl_CustomerAssets ca
     INNER JOIN dbo.tbl_Customers c ON ca.customerId = c.id
     LEFT JOIN dbo.tbl_AMCContractAssets caa ON ca.id = caa.customerAssetId
     LEFT JOIN dbo.tbl_AMCContracts amc ON caa.amcContractId = amc.id AND amc.contractStatus = 'ACTIVE'
     ${whereClause}
     ORDER BY ca.id DESC
     OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`,
    params
  );

  return {
    data: dataResult.recordset,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
};

/**
 * Get Asset Details with Linked AMC & History
 */
const getAssetById = async (assetId) => {
  const result = await query(
    `SELECT ca.*, c.name as customerName, c.mobile as customerMobile, c.addressLine1, c.city
     FROM dbo.tbl_CustomerAssets ca
     INNER JOIN dbo.tbl_Customers c ON ca.customerId = c.id
     WHERE ca.id = @assetId AND ca.isDeleted = 0`,
    { assetId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound(`Asset with ID ${assetId} not found`);
  }

  const asset = result.recordset[0];

  // Linked AMCs
  const amcsResult = await query(
    `SELECT amc.* 
     FROM dbo.tbl_AMCContracts amc
     INNER JOIN dbo.tbl_AMCContractAssets caa ON amc.id = caa.amcContractId
     WHERE caa.customerAssetId = @assetId
     ORDER BY amc.id DESC`,
    { assetId }
  );
  asset.amcHistory = amcsResult.recordset;

  // Service Jobs History
  const jobsResult = await query(
    `SELECT sj.*, u.name as engineerName
     FROM dbo.tbl_ServiceJobs sj
     LEFT JOIN dbo.tbl_JobAssignments ja ON sj.id = ja.serviceJobId AND ja.status = 'ACTIVE'
     LEFT JOIN dbo.tbl_Users u ON ja.engineerId = u.id
     WHERE sj.assetId = @assetId
     ORDER BY sj.id DESC`,
    { assetId }
  );
  asset.serviceHistory = jobsResult.recordset;

  return asset;
};

/**
 * Update Asset
 */
const updateAsset = async (assetId, data) => {
  await getAssetById(assetId);

  const updates = [];
  const params = { assetId };

  const fields = ['category', 'type', 'brand', 'capacity', 'modelNo', 'serialNo', 'installationDate', 'warrantyInfo', 'notes'];

  fields.forEach(field => {
    if (data[field] !== undefined) {
      updates.push(`${field} = @${field}`);
      params[field] = data[field];
    }
  });

  if (updates.length > 0) {
    updates.push('updatedAt = GETDATE()');
    await query(`UPDATE dbo.tbl_CustomerAssets SET ${updates.join(', ')} WHERE id = @assetId`, params);
  }

  return await getAssetById(assetId);
};

/**
 * Soft Delete Asset
 */
const deleteAsset = async (assetId) => {
  await getAssetById(assetId);

  await query(
    `UPDATE dbo.tbl_CustomerAssets SET isDeleted = 1, updatedAt = GETDATE() WHERE id = @assetId`,
    { assetId }
  );

  return { assetId, isDeleted: true };
};

/* ================= AMC PLANS SERVICE ================= */

const createAmcPlan = async (data) => {
  const inclusionsJson = typeof data.inclusions === 'object' ? JSON.stringify(data.inclusions) : data.inclusions;
  const exclusionsJson = typeof data.exclusions === 'object' ? JSON.stringify(data.exclusions) : data.exclusions;

  const result = await query(
    `INSERT INTO dbo.tbl_AMCPlans (
      name, assetCategory, durationMonths, serviceCount, basePrice, inclusions, exclusions
    ) OUTPUT INSERTED.* VALUES (
      @name, @assetCategory, @durationMonths, @serviceCount, @basePrice, @inclusions, @exclusions
    )`,
    {
      name: data.name,
      assetCategory: data.assetCategory || 'AC',
      durationMonths: data.durationMonths || 12,
      serviceCount: data.serviceCount || 4,
      basePrice: data.basePrice || 0,
      inclusions: inclusionsJson || null,
      exclusions: exclusionsJson || null
    }
  );

  return result.recordset[0];
};

const getAmcPlans = async (queryParams) => {
  let whereClause = 'WHERE 1=1';
  const params = {};

  if (queryParams.category) {
    whereClause += ' AND assetCategory = @category';
    params.category = queryParams.category;
  }
  if (queryParams.isActive !== undefined && queryParams.isActive !== '') {
    whereClause += ' AND isActive = @isActive';
    params.isActive = queryParams.isActive === 'true' || queryParams.isActive === '1' ? 1 : 0;
  }

  const result = await query(`SELECT * FROM dbo.tbl_AMCPlans ${whereClause} ORDER BY id DESC`, params);
  return result.recordset;
};

const updateAmcPlan = async (planId, data) => {
  const updates = [];
  const params = { planId };

  if (data.name !== undefined) { updates.push('name = @name'); params.name = data.name; }
  if (data.assetCategory !== undefined) { updates.push('assetCategory = @assetCategory'); params.assetCategory = data.assetCategory; }
  if (data.durationMonths !== undefined) { updates.push('durationMonths = @durationMonths'); params.durationMonths = data.durationMonths; }
  if (data.serviceCount !== undefined) { updates.push('serviceCount = @serviceCount'); params.serviceCount = data.serviceCount; }
  if (data.basePrice !== undefined) { updates.push('basePrice = @basePrice'); params.basePrice = data.basePrice; }
  if (data.inclusions !== undefined) {
    updates.push('inclusions = @inclusions');
    params.inclusions = typeof data.inclusions === 'object' ? JSON.stringify(data.inclusions) : data.inclusions;
  }
  if (data.exclusions !== undefined) {
    updates.push('exclusions = @exclusions');
    params.exclusions = typeof data.exclusions === 'object' ? JSON.stringify(data.exclusions) : data.exclusions;
  }
  if (data.isActive !== undefined) { updates.push('isActive = @isActive'); params.isActive = data.isActive ? 1 : 0; }

  if (updates.length > 0) {
    updates.push('updatedAt = GETDATE()');
    await query(`UPDATE dbo.tbl_AMCPlans SET ${updates.join(', ')} WHERE id = @planId`, params);
  }

  const res = await query(`SELECT * FROM dbo.tbl_AMCPlans WHERE id = @planId`, { planId });
  return res.recordset[0];
};

module.exports = {
  addAsset,
  addBulkAssets,
  getGlobalAssets,
  getAssetById,
  updateAsset,
  deleteAsset,
  createAmcPlan,
  getAmcPlans,
  updateAmcPlan
};
