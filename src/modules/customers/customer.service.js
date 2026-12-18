const { query } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Create Customer
 */
const createCustomer = async (data, organizationId = 1, createdByUserId = null) => {
  // Check unique mobile per organization
  const existing = await query(
    `SELECT id FROM dbo.tbl_Customers WHERE mobile = @mobile AND organizationId = @organizationId`,
    { mobile: data.mobile, organizationId }
  );

  if (existing.recordset.length > 0) {
    throw ApiError.conflict(`Customer with mobile ${data.mobile} already exists`);
  }

  const result = await query(
    `INSERT INTO dbo.tbl_Customers (
      organizationId, name, mobile, email, addressLine1, addressLine2, city, state, pincode, latitude, longitude, notes, createdByUserId
    ) OUTPUT INSERTED.* VALUES (
      @organizationId, @name, @mobile, @email, @addressLine1, @addressLine2, @city, @state, @pincode, @latitude, @longitude, @notes, @createdByUserId
    )`,
    {
      organizationId,
      name: data.name,
      mobile: data.mobile,
      email: data.email || null,
      addressLine1: data.addressLine1 || null,
      addressLine2: data.addressLine2 || null,
      city: data.city || null,
      state: data.state || null,
      pincode: data.pincode || null,
      latitude: data.latitude || null,
      longitude: data.longitude || null,
      notes: data.notes || null,
      createdByUserId
    }
  );

  return result.recordset[0];
};

/**
 * Paginated Customers List with Search & Status Filters
 */
const getCustomers = async (queryParams) => {
  const page = parseInt(queryParams.page, 10) || 1;
  const limit = parseInt(queryParams.limit, 10) || 20;
  const offset = (page - 1) * limit;
  const search = queryParams.search || '';
  const status = queryParams.status; // active/inactive

  let whereClause = 'WHERE 1=1';
  const params = { limit, offset };

  if (search) {
    whereClause += ` AND (c.name LIKE @search OR c.mobile LIKE @search OR c.email LIKE @search OR c.city LIKE @search)`;
    params.search = `%${search}%`;
  }

  if (status !== undefined && status !== '') {
    whereClause += ` AND c.isActive = @isActive`;
    params.isActive = status === 'true' || status === '1' ? 1 : 0;
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM dbo.tbl_Customers c ${whereClause}`,
    params
  );
  const total = countResult.recordset[0].total;

  const dataResult = await query(
    `SELECT c.*, 
            (SELECT COUNT(*) FROM dbo.tbl_CustomerAssets WHERE customerId = c.id AND isDeleted = 0) as assetCount,
            (SELECT COUNT(*) FROM dbo.tbl_AMCContracts WHERE customerId = c.id AND contractStatus = 'ACTIVE') as activeAmcCount
     FROM dbo.tbl_Customers c
     ${whereClause}
     ORDER BY c.id DESC
     OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`,
    params
  );

  return {
    data: dataResult.recordset,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};

/**
 * Get Customer Profile with Summary Counts
 */
const getCustomerById = async (customerId) => {
  const result = await query(
    `SELECT c.*,
            (SELECT COUNT(*) FROM dbo.tbl_CustomerAssets WHERE customerId = c.id AND isDeleted = 0) as totalAssets,
            (SELECT COUNT(*) FROM dbo.tbl_AMCContracts WHERE customerId = c.id) as totalAmcs,
            (SELECT COUNT(*) FROM dbo.tbl_AMCContracts WHERE customerId = c.id AND contractStatus = 'ACTIVE') as activeAmcs,
            (SELECT COUNT(*) FROM dbo.tbl_ServiceJobs WHERE customerId = c.id) as totalJobs,
            (SELECT COUNT(*) FROM dbo.tbl_ServiceJobs WHERE customerId = c.id AND status = 'COMPLETED') as completedJobs,
            ISNULL((SELECT SUM(amount) FROM dbo.tbl_Payments WHERE customerId = c.id AND status = 'PAID'), 0) as totalPaidAmount
     FROM dbo.tbl_Customers c
     WHERE c.id = @customerId`,
    { customerId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound(`Customer with ID ${customerId} not found`);
  }

  return result.recordset[0];
};

/**
 * Update Customer Details
 */
const updateCustomer = async (customerId, data) => {
  await getCustomerById(customerId);

  const updates = [];
  const params = { customerId };

  const fields = ['name', 'mobile', 'email', 'addressLine1', 'addressLine2', 'city', 'state', 'pincode', 'latitude', 'longitude', 'notes'];

  fields.forEach(field => {
    if (data[field] !== undefined) {
      updates.push(`${field} = @${field}`);
      params[field] = data[field];
    }
  });

  if (updates.length === 0) {
    return await getCustomerById(customerId);
  }

  updates.push('updatedAt = GETDATE()');

  const queryText = `UPDATE dbo.tbl_Customers SET ${updates.join(', ')} WHERE id = @customerId`;
  await query(queryText, params);

  return await getCustomerById(customerId);
};

/**
 * Toggle Active Status
 */
const toggleCustomerStatus = async (customerId, isActive) => {
  await getCustomerById(customerId);

  await query(
    `UPDATE dbo.tbl_Customers SET isActive = @isActive, updatedAt = GETDATE() WHERE id = @customerId`,
    { customerId, isActive: isActive ? 1 : 0 }
  );

  return { customerId, isActive };
};

/**
 * Get Customer Assets
 */
const getCustomerAssets = async (customerId) => {
  const result = await query(
    `SELECT ca.*, 
            (SELECT TOP 1 aca.amcContractId
             FROM dbo.tbl_AMCContractAssets aca
             INNER JOIN dbo.tbl_AMCContracts amc ON amc.id = aca.amcContractId
             WHERE aca.customerAssetId = ca.id
               AND aca.status = 'ACTIVE'
               AND amc.contractStatus = 'ACTIVE'
             ORDER BY aca.id DESC) as currentAmcId
     FROM dbo.tbl_CustomerAssets ca
     WHERE ca.customerId = @customerId AND ca.isDeleted = 0
     ORDER BY ca.id DESC`,
    { customerId }
  );

  return result.recordset;
};

/**
 * Get Customer AMC Contracts
 */
const getCustomerAmcs = async (customerId) => {
  const result = await query(
    `SELECT amc.*, p.name as planName,
            (SELECT COUNT(*) FROM dbo.tbl_AMCContractAssets WHERE amcContractId = amc.id) as assetCount,
            (SELECT COUNT(*) FROM dbo.tbl_ServiceSchedules WHERE amcContractId = amc.id) as totalSchedules,
            (SELECT COUNT(*) FROM dbo.tbl_ServiceSchedules WHERE amcContractId = amc.id AND status = 'COMPLETED') as completedSchedules
     FROM dbo.tbl_AMCContracts amc
     LEFT JOIN dbo.tbl_AMCPlans p ON amc.planId = p.id
     WHERE amc.customerId = @customerId
     ORDER BY amc.id DESC`,
    { customerId }
  );

  return result.recordset;
};

/**
 * Get Customer Service History
 */
const getCustomerServiceHistory = async (customerId) => {
  const result = await query(
    `SELECT sj.*, ca.category as assetCategory, ca.brand as assetBrand, ca.modelNo as assetModel,
            u.name as engineerName
     FROM dbo.tbl_ServiceJobs sj
     LEFT JOIN dbo.tbl_CustomerAssets ca ON sj.assetId = ca.id
     LEFT JOIN dbo.tbl_JobAssignments ja ON sj.id = ja.serviceJobId AND ja.status = 'ACTIVE'
     LEFT JOIN dbo.tbl_Users u ON ja.engineerId = u.id
     WHERE sj.customerId = @customerId
     ORDER BY sj.id DESC`,
    { customerId }
  );

  return result.recordset;
};

/**
 * Get Customer Payments History
 */
const getCustomerPayments = async (customerId) => {
  const result = await query(
    `SELECT p.*, amc.contractNo
     FROM dbo.tbl_Payments p
     LEFT JOIN dbo.tbl_AMCContracts amc ON p.amcContractId = amc.id
     WHERE p.customerId = @customerId
     ORDER BY p.id DESC`,
    { customerId }
  );

  return result.recordset;
};

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  toggleCustomerStatus,
  getCustomerAssets,
  getCustomerAmcs,
  getCustomerServiceHistory,
  getCustomerPayments
};
