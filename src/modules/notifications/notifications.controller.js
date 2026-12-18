const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const notificationsService = require('./notifications.service');

const sendNotification = asyncHandler(async (req, res) => {
  const notification = await notificationsService.sendNotification(req.body);
  return ApiResponse.created(res, 'Notification sent successfully', notification);
});

const getAdminNotifications = asyncHandler(async (req, res) => {
  const logs = await notificationsService.getAdminNotifications();
  return ApiResponse.success(res, 'Notification logs fetched successfully', logs);
});

const getUserInbox = asyncHandler(async (req, res) => {
  const inbox = await notificationsService.getUserInbox(req.user.userId);
  return ApiResponse.success(res, 'User notification inbox fetched successfully', inbox);
});

const markRead = asyncHandler(async (req, res) => {
  const result = await notificationsService.markRead(req.user.userId, req.params.notificationId);
  return ApiResponse.success(res, 'Notification marked as read', result);
});

const registerDevice = asyncHandler(async (req, res) => {
  const { token, platform } = req.body;
  const result = await notificationsService.registerDeviceToken(req.user.userId, token, platform);
  return ApiResponse.created(res, 'Device push token registered successfully', result);
});

const removeDevice = asyncHandler(async (req, res) => {
  const result = await notificationsService.removeDeviceToken(req.user.userId, req.params.deviceId);
  return ApiResponse.success(res, 'Device token removed successfully', result);
});

module.exports = {
  sendNotification,
  getAdminNotifications,
  getUserInbox,
  markRead,
  registerDevice,
  removeDevice
};
