const express = require('express');
const router = express.Router();
const notificationsController = require('./notifications.controller');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

// Authenticated User Endpoints
router.get('/notifications', authenticate, notificationsController.getUserInbox);
router.patch('/notifications/:notificationId/read', authenticate, notificationsController.markRead);
router.post('/devices', authenticate, notificationsController.registerDevice);
router.delete('/devices/:deviceId', authenticate, notificationsController.removeDevice);

// Admin Notification Endpoints
router.post('/admin/notifications/send', authenticate, authorizeRoles(ADMIN), notificationsController.sendNotification);
router.get('/admin/notifications', authenticate, authorizeRoles(ADMIN), notificationsController.getAdminNotifications);

module.exports = router;
