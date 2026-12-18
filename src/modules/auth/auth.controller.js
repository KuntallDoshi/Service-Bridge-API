const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const authService = require('./auth.service');

const bootstrapAdmin = asyncHandler(async (req, res) => {
  const { setupKey: bodySetupKey, ...adminData } = req.body;
  const setupKey = req.get('x-setup-key') || bodySetupKey;
  const admin = await authService.bootstrapAdmin(adminData, setupKey);
  return ApiResponse.created(res, 'Initial admin created successfully', admin);
});

const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const data = await authService.login(username, password);
  return ApiResponse.success(res, 'Login successful', data);
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const tokens = await authService.refreshAccessToken(refreshToken);
  return ApiResponse.success(res, 'Token refreshed successfully', tokens);
});

const logout = asyncHandler(async (req, res) => {
  return ApiResponse.success(res, 'Logged out successfully');
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.user.userId);
  return ApiResponse.success(res, 'User profile fetched successfully', user);
});

const changePassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  await authService.changePassword(req.user.userId, oldPassword, newPassword);
  return ApiResponse.success(res, 'Password changed successfully');
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.username);
  return ApiResponse.success(res, 'Password reset instructions / token generated', result);
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body.resetToken, req.body.newPassword);
  return ApiResponse.success(res, 'Password reset successfully', result);
});

module.exports = {
  bootstrapAdmin,
  login,
  refresh,
  logout,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword
};
