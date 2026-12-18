const express = require('express');
const router = express.Router();
const settingsController = require('./settings.controller');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

router.use(authenticate, authorizeRoles(ADMIN));

router.get('/settings', settingsController.getSettings);
router.patch('/settings', settingsController.updateSettings);

router.get('/settings/service-types', settingsController.getServiceTypes);
router.put('/settings/service-types', settingsController.updateServiceTypes);

router.get('/settings/branding', settingsController.getBranding);
router.patch('/settings/branding', settingsController.updateBranding);

module.exports = router;
