const bcrypt = require('bcryptjs');
const { query, executeTransaction, sql } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Create Engineer User & Profile
 */
const createEngineer = async (data, organizationId = 1) => {
  const existing = await query(`SELECT id FROM dbo.tbl_Users WHERE mobile = @mobile`, { mobile: data.mobile });
  if (existing.recordset.length > 0) {
    throw ApiError.conflict(`User with mobile '${data.mobile}' already exists`);
  }

  const existingCode = await query(`SELECT id FROM dbo.tbl_EngineerProfiles WHERE employeeCode = @code`, { code: data.employeeCode });
  if (existingCode.recordset.length > 0) {
    throw ApiError.conflict(`Employee code '${data.employeeCode}' is already in use`);
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const skillTagsJson = typeof data.skillTags === 'object' ? JSON.stringify(data.skillTags) : data.skillTags;

  return await executeTransaction(async (transaction, request) => {
    // 1. Create User
    const userReq = new sql.Request(transaction);
    const userRes = await userReq
      .input('orgId', sql.BigInt, organizationId)
      .input('name', sql.NVarChar, data.name)
      .input('mobile', sql.NVarChar, data.mobile)
      .input('email', sql.NVarChar, data.email || null)
      .input('passHash', sql.NVarChar, passwordHash)
      .query(`
        INSERT INTO dbo.tbl_Users (organizationId, name, mobile, email, passwordHash, role, isActive)
        OUTPUT INSERTED.id
        VALUES (@orgId, @name, @mobile, @email, @passHash, 'ENGINEER', 1)
      `);

    const userId = userRes.recordset[0].id;

    // 2. Create EngineerProfile
    const profileReq = new sql.Request(transaction);
    const profileRes = await profileReq
      .input('userId', sql.BigInt, userId)
      .input('empCode', sql.NVarChar, data.employeeCode)
      .input('address', sql.NVarChar, data.address || null)
      .input('skills', sql.NVarChar, skillTagsJson || null)
      .input('area', sql.NVarChar, data.serviceArea || null)
      .query(`
        INSERT INTO dbo.tbl_EngineerProfiles (userId, employeeCode, address, skillTags, serviceArea, currentStatus)
        OUTPUT INSERTED.*
        VALUES (@userId, @empCode, @address, @skills, @area, 'AVAILABLE')
      `);

    return {
      userId,
      name: data.name,
      mobile: data.mobile,
      email: data.email,
      role: 'ENGINEER',
      profile: profileRes.recordset[0]
    };
  });
};

/**
 * List Engineers with Filters (active status, area, availability)
 */
const getEngineers = async (queryParams = {}) => {
  let whereClause = "WHERE u.role = 'ENGINEER'";
  const params = {};

  if (queryParams.isActive !== undefined && queryParams.isActive !== '') {
    whereClause += ' AND u.isActive = @isActive';
    params.isActive = queryParams.isActive === 'true' || queryParams.isActive === '1' ? 1 : 0;
  }
  if (queryParams.serviceArea) {
    whereClause += ' AND ep.serviceArea LIKE @serviceArea';
    params.serviceArea = `%${queryParams.serviceArea}%`;
  }
  if (queryParams.status) {
    whereClause += ' AND ep.currentStatus = @status';
    params.status = queryParams.status;
  }

  const result = await query(
    `SELECT u.id as engineerId, u.name, u.mobile, u.email, u.isActive, u.lastLoginAt,
            ep.employeeCode, ep.address, ep.skillTags, ep.serviceArea, ep.currentStatus, ep.profilePhoto,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments WHERE engineerId = u.id AND status = 'ACTIVE') as activeJobsCount,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments WHERE engineerId = u.id AND status = 'COMPLETED') as completedJobsCount
     FROM dbo.tbl_Users u
     INNER JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     ${whereClause}
     ORDER BY u.name ASC`,
    params
  );

  return result.recordset;
};

/**
 * Get Engineer Profile & Performance Summary
 */
const getEngineerById = async (engineerId) => {
  const result = await query(
    `SELECT u.id as engineerId, u.name, u.mobile, u.email, u.isActive, u.lastLoginAt, u.createdAt,
            ep.employeeCode, ep.address, ep.skillTags, ep.serviceArea, ep.currentStatus, ep.profilePhoto,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments WHERE engineerId = u.id) as totalAssignedJobs,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments WHERE engineerId = u.id AND status = 'ACTIVE') as activeJobs,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments WHERE engineerId = u.id AND status = 'COMPLETED') as completedJobs
     FROM dbo.tbl_Users u
     INNER JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     WHERE u.id = @engineerId AND u.role = 'ENGINEER'`,
    { engineerId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound(`Engineer ID ${engineerId} not found`);
  }

  return result.recordset[0];
};

/**
 * Update Engineer Details
 */
const updateEngineer = async (engineerId, data) => {
  await getEngineerById(engineerId);

  // Update Users table fields if provided
  if (data.name || data.mobile || data.email) {
    const userUpdates = [];
    const userParams = { engineerId };
    if (data.name) { userUpdates.push('name = @name'); userParams.name = data.name; }
    if (data.mobile) { userUpdates.push('mobile = @mobile'); userParams.mobile = data.mobile; }
    if (data.email) { userUpdates.push('email = @email'); userParams.email = data.email; }
    userUpdates.push('updatedAt = GETDATE()');
    await query(`UPDATE dbo.tbl_Users SET ${userUpdates.join(', ')} WHERE id = @engineerId`, userParams);
  }

  // Update EngineerProfiles fields if provided
  const profileUpdates = [];
  const profileParams = { engineerId };
  if (data.address !== undefined) { profileUpdates.push('address = @address'); profileParams.address = data.address; }
  if (data.serviceArea !== undefined) { profileUpdates.push('serviceArea = @serviceArea'); profileParams.serviceArea = data.serviceArea; }
  if (data.currentStatus !== undefined) { profileUpdates.push('currentStatus = @currentStatus'); profileParams.currentStatus = data.currentStatus; }
  if (data.skillTags !== undefined) {
    profileUpdates.push('skillTags = @skills');
    profileParams.skills = typeof data.skillTags === 'object' ? JSON.stringify(data.skillTags) : data.skillTags;
  }

  if (profileUpdates.length > 0) {
    profileUpdates.push('updatedAt = GETDATE()');
    await query(`UPDATE dbo.tbl_EngineerProfiles SET ${profileUpdates.join(', ')} WHERE userId = @engineerId`, profileParams);
  }

  return await getEngineerById(engineerId);
};

/**
 * Reset Engineer Password
 */
const resetPassword = async (engineerId, newPassword) => {
  await getEngineerById(engineerId);
  const passwordHash = await bcrypt.hash(newPassword, 10);

  await query(
    `UPDATE dbo.tbl_Users SET passwordHash = @passwordHash, updatedAt = GETDATE() WHERE id = @engineerId`,
    { engineerId, passwordHash }
  );

  return { engineerId, success: true };
};

/**
 * Get Engineer Job History & Active Assignments
 */
const getEngineerJobs = async (engineerId) => {
  await getEngineerById(engineerId);

  const result = await query(
    `SELECT sj.*, ja.status as assignmentStatus, ja.assignedAt, ja.acceptedAt,
            c.name as customerName, c.mobile as customerMobile, c.city as customerCity,
            ca.category as assetCategory, ca.brand as assetBrand, ca.modelNo as assetModel,
            amc.contractNo, amc.contractStatus as amcStatus
     FROM dbo.tbl_JobAssignments ja
     INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id
     INNER JOIN dbo.tbl_Customers c ON sj.customerId = c.id
     LEFT JOIN dbo.tbl_CustomerAssets ca ON sj.assetId = ca.id
     LEFT JOIN dbo.tbl_AMCContracts amc ON sj.amcContractId = amc.id
     WHERE ja.engineerId = @engineerId
     ORDER BY ja.id DESC`,
    { engineerId }
  );

  return result.recordset;
};

/**
 * Customers and AMC contracts registered by this engineer.
 */
const getEngineerActivity = async (engineerId) => {
  await getEngineerById(engineerId);

  const customers = await query(
    `SELECT TOP 100 c.*,
            (SELECT COUNT(*) FROM dbo.tbl_AMCContracts WHERE customerId = c.id AND contractStatus = 'ACTIVE') as activeAmcCount
     FROM dbo.tbl_Customers c
     WHERE c.createdByUserId = @engineerId
     ORDER BY c.id DESC`,
    { engineerId }
  );

  const amcs = await query(
    `SELECT TOP 100 amc.*, p.name as planName, c.name as customerName, c.mobile as customerMobile
     FROM dbo.tbl_AMCContracts amc
     INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id
     LEFT JOIN dbo.tbl_AMCPlans p ON amc.planId = p.id
     WHERE amc.createdByUserId = @engineerId
     ORDER BY amc.id DESC`,
    { engineerId }
  );

  return {
    customers: customers.recordset,
    amcs: amcs.recordset
  };
};

/**
 * Get Engineer Availability & Workload
 */
const getEngineersAvailability = async (serviceArea = null) => {
  let whereClause = "WHERE u.role = 'ENGINEER' AND u.isActive = 1";
  const params = {};

  if (serviceArea) {
    whereClause += ' AND ep.serviceArea LIKE @serviceArea';
    params.serviceArea = `%${serviceArea}%`;
  }

  const result = await query(
    `SELECT u.id as engineerId, u.name, u.mobile, ep.employeeCode, ep.serviceArea, ep.currentStatus,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments ja INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id WHERE ja.engineerId = u.id AND ja.status = 'ACTIVE' AND sj.status IN ('ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS')) as activeWorkloadCount
     FROM dbo.tbl_Users u
     INNER JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     ${whereClause}
     ORDER BY activeWorkloadCount ASC`,
    params
  );

  return result.recordset;
};

module.exports = {
  createEngineer,
  getEngineers,
  getEngineerById,
  updateEngineer,
  resetPassword,
  getEngineerJobs,
  getEngineerActivity,
  getEngineersAvailability
};
