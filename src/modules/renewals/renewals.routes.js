const express = require('express');
const router = express.Router();
const renewalsController = require('./renewals.controller');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

// Worker Internal Endpoint
router.post('/internal/jobs/process-renewal-reminders', renewalsController.processWorkerJob);

// Admin Routes
router.use(authenticate, authorizeRoles(ADMIN));

router.get('/admin/amcs/expiring', renewalsController.getExpiringAmcs);
router.post('/admin/amcs/:amcId/send-renewal-reminder', renewalsController.sendRenewalReminder);
router.get('/admin/renewal-reminders', renewalsController.getRenewalRemindersHistory);
router.get('/admin/renewal-reminders/rules', renewalsController.getReminderRules);
router.post('/admin/renewal-reminders/rules', renewalsController.saveReminderRules);

module.exports = router;
