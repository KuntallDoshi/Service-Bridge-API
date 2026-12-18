const express = require('express');
const router = express.Router();
const dashboardController = require('./dashboard.controller');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

router.use(authenticate, authorizeRoles(ADMIN));

router.get('/dashboard/summary', dashboardController.getSummary);
router.get('/dashboard/service-trend', dashboardController.getServiceTrend);
router.get('/dashboard/revenue', dashboardController.getRevenue);
router.get('/dashboard/upcoming-services', dashboardController.getUpcomingServices);
router.get('/dashboard/engineer-workload', dashboardController.getEngineerWorkload);

module.exports = router;
