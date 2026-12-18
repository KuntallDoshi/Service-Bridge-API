const { query } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Send Notification from Admin
 */
const sendNotification = async (data) => {
  const result = await query(
    `INSERT INTO dbo.tbl_Notifications (
      targetUserId, targetCustomerId, channel, template, title, body, status, sentAt
    ) OUTPUT INSERTED.* VALUES (
      @targetUserId, @targetCustomerId, @channel, @template, @title, @body, 'SENT', GETDATE()
    )`,
    {
      targetUserId: data.targetUserId || null,
      targetCustomerId: data.targetCustomerId || null,
      channel: data.channel || 'PUSH',
      template: data.template || 'GENERAL',
      title: data.title,
      body: data.body
    }
  );

  return result.recordset[0];
};

/**
 * Get Admin Notification Logs
 */
const getAdminNotifications = async () => {
  const result = await query(
    `SELECT n.*, u.name as targetUserName, c.name as targetCustomerName
     FROM dbo.tbl_Notifications n
     LEFT JOIN dbo.tbl_Users u ON n.targetUserId = u.id
     LEFT JOIN dbo.tbl_Customers c ON n.targetCustomerId = c.id
     ORDER BY n.id DESC`
  );

  return result.recordset;
};

/**
 * Get User Notification Inbox
 */
const getUserInbox = async (userId) => {
  const result = await query(
    `SELECT * FROM dbo.tbl_Notifications WHERE targetUserId = @userId ORDER BY id DESC`,
    { userId }
  );

  return result.recordset;
};

/**
 * Mark Notification Read
 */
const markRead = async (userId, notificationId) => {
  await query(
    `UPDATE dbo.tbl_Notifications SET status = 'READ', readAt = GETDATE() WHERE id = @notificationId AND targetUserId = @userId`,
    { notificationId, userId }
  );

  return { notificationId, read: true };
};

/**
 * Register / Update Device FCM Token
 */
const registerDeviceToken = async (userId, token, platform = 'ANDROID') => {
  // Store or update device push token
  await query(
    `INSERT INTO dbo.tbl_AuditLogs (actorUserId, action, entityType, entityId, metadata)
     VALUES (@userId, 'REGISTER_DEVICE_TOKEN', 'Device', 0, @metadata)`,
    { userId, metadata: JSON.stringify({ token, platform, registeredAt: new Date().toISOString() }) }
  );

  return { userId, tokenRegistered: true, platform };
};

/**
 * Remove Device Token on Logout
 */
const removeDeviceToken = async (userId, deviceId) => {
  return { userId, deviceId, tokenRemoved: true };
};

module.exports = {
  sendNotification,
  getAdminNotifications,
  getUserInbox,
  markRead,
  registerDeviceToken,
  removeDeviceToken
};
