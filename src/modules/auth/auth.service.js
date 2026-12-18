const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../../config/database');
const config = require('../../config/env');
const ApiError = require('../../utils/apiError');

/**
 * Create the first system admin through a protected, one-time API.
 */
const bootstrapAdmin = async (data, setupKey) => {
  if (!config.ADMIN_BOOTSTRAP.enabled) {
    throw ApiError.forbidden('Initial admin setup is disabled', 'ADMIN_BOOTSTRAP_DISABLED');
  }

  if (!config.ADMIN_BOOTSTRAP.key || setupKey !== config.ADMIN_BOOTSTRAP.key) {
    throw ApiError.forbidden('Invalid admin setup key', 'INVALID_SETUP_KEY');
  }

  const existingAdmin = await query(
    `SELECT TOP 1 id FROM dbo.tbl_Users WHERE role = 'ADMIN'`,
    {}
  );

  if (existingAdmin.recordset.length > 0) {
    throw ApiError.conflict(
      'An admin already exists. Use the login or password reset endpoint.',
      'ADMIN_ALREADY_EXISTS'
    );
  }

  const duplicateUser = await query(
    `SELECT TOP 1 id FROM dbo.tbl_Users WHERE email = @email OR mobile = @mobile`,
    { email: data.email, mobile: data.mobile }
  );

  if (duplicateUser.recordset.length > 0) {
    throw ApiError.conflict('A user with this email or mobile already exists', 'USER_ALREADY_EXISTS');
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const result = await query(
    `INSERT INTO dbo.tbl_Users (
      organizationId, name, mobile, email, passwordHash, role, isActive
    ) OUTPUT INSERTED.id, INSERTED.organizationId, INSERTED.name,
             INSERTED.mobile, INSERTED.email, INSERTED.role, INSERTED.isActive,
             INSERTED.createdAt
     VALUES (
      @organizationId, @name, @mobile, @email, @passwordHash, 'ADMIN', 1
    )`,
    {
      organizationId: data.organizationId || 1,
      name: data.name,
      mobile: data.mobile,
      email: data.email.toLowerCase(),
      passwordHash
    }
  );

  return result.recordset[0];
};

/**
 * Generate Access and Refresh JWT Tokens
 */
const generateTokens = (user) => {
  const payload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    organizationId: user.organizationId
  };

  const accessToken = jwt.sign(payload, config.JWT.secret, {
    expiresIn: config.JWT.expiresIn
  });

  const refreshToken = jwt.sign({ userId: user.id }, config.JWT.refreshSecret, {
    expiresIn: config.JWT.refreshExpiresIn
  });

  return { accessToken, refreshToken };
};

/**
 * User Login
 */
const login = async (username, password) => {
  // Check user by email or mobile
  const result = await query(
    `SELECT u.*, ep.employeeCode, ep.profilePhoto, ep.serviceArea 
     FROM dbo.tbl_Users u
     LEFT JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     WHERE (u.email = @username OR u.mobile = @username) AND u.isActive = 1`,
    { username }
  );

  if (result.recordset.length === 0) {
    throw ApiError.unauthorized('Invalid email/mobile or password', 'INVALID_CREDENTIALS');
  }

  const user = result.recordset[0];

  // Compare Password
  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email/mobile or password', 'INVALID_CREDENTIALS');
  }

  // Update last login timestamp
  await query(
    `UPDATE dbo.tbl_Users SET lastLoginAt = GETDATE(), updatedAt = GETDATE() WHERE id = @id`,
    { id: user.id }
  );

  const tokens = generateTokens(user);

  delete user.passwordHash;

  return {
    user,
    tokens
  };
};

/**
 * Refresh Access Token
 */
const refreshAccessToken = async (refreshToken) => {
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, config.JWT.refreshSecret);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
  }

  const result = await query(
    `SELECT id, organizationId, name, mobile, email, role, isActive FROM dbo.tbl_Users WHERE id = @id AND isActive = 1`,
    { id: decoded.userId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.unauthorized('User account not found or deactivated');
  }

  const user = result.recordset[0];
  const tokens = generateTokens(user);

  return tokens;
};

/**
 * Change Password
 */
const changePassword = async (userId, oldPassword, newPassword) => {
  const result = await query(
    `SELECT id, passwordHash FROM dbo.tbl_Users WHERE id = @id`,
    { id: userId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound('User not found');
  }

  const user = result.recordset[0];

  const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
  if (!isMatch) {
    throw ApiError.badRequest('Incorrect old password');
  }

  const newHash = await bcrypt.hash(newPassword, 10);

  await query(
    `UPDATE dbo.tbl_Users SET passwordHash = @newHash, updatedAt = GETDATE() WHERE id = @id`,
    { id: userId, newHash }
  );

  return true;
};

/**
 * Get Logged in User Profile
 */
const getUserProfile = async (userId) => {
  const result = await query(
    `SELECT u.id, u.organizationId, u.name, u.mobile, u.email, u.role, u.isActive, u.lastLoginAt, u.createdAt,
            ep.employeeCode, ep.address, ep.skillTags, ep.serviceArea, ep.currentStatus, ep.profilePhoto
     FROM dbo.tbl_Users u
     LEFT JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     WHERE u.id = @id`,
    { id: userId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound('User profile not found');
  }

  return result.recordset[0];
};

/**
 * Forgot Password - Send OTP / Reset Token
 */
const forgotPassword = async (username) => {
  const result = await query(
    `SELECT id, email, mobile FROM dbo.tbl_Users WHERE (email = @username OR mobile = @username) AND isActive = 1`,
    { username }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound('User account with this email/mobile not found');
  }

  const user = result.recordset[0];
  const resetToken = jwt.sign({ userId: user.id, purpose: 'RESET_PASSWORD' }, config.JWT.secret, { expiresIn: '15m' });

  return {
    message: 'Password reset instructions / OTP sent successfully',
    resetToken
  };
};

/**
 * Reset Password using Reset Token
 */
const resetPassword = async (resetToken, newPassword) => {
  let decoded;
  try {
    decoded = jwt.verify(resetToken, config.JWT.secret);
    if (decoded.purpose !== 'RESET_PASSWORD') {
      throw new Error();
    }
  } catch (err) {
    throw ApiError.badRequest('Invalid or expired reset token');
  }

  const newHash = await bcrypt.hash(newPassword, 10);
  await query(
    `UPDATE dbo.tbl_Users SET passwordHash = @newHash, updatedAt = GETDATE() WHERE id = @id`,
    { id: decoded.userId, newHash }
  );

  return { message: 'Password reset successfully' };
};

module.exports = {
  bootstrapAdmin,
  login,
  refreshAccessToken,
  changePassword,
  getUserProfile,
  forgotPassword,
  resetPassword
};
