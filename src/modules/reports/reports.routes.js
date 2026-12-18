const express = require('express');
const router = express.Router();
const reportsController = require('./reports.controller');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

router.use(authenticate, authorizeRoles(ADMIN));

router.get('/reports/amc-summary', reportsController.getAmcSummary);
router.get('/reports/service-summary', reportsController.getServiceSummary);
router.get('/reports/engineer-performance', reportsController.getEngineerPerformance);
router.get('/reports/revenue', reportsController.getRevenue);
router.get('/reports/customer-service', reportsController.getCustomerService);
router.get('/reports/parts-usage', reportsController.getPartsUsage);
router.post('/reports/export', reportsController.triggerExport);
router.get('/reports/exports/:exportId', reportsController.getExportStatus);

module.exports = router;
