const express = require('express');
const router = express.Router();
const jobController = require('./job.controller');
const jobValidator = require('./job.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

router.use(authenticate, authorizeRoles(ADMIN));

router.post('/', validate(jobValidator.createJobSchema), jobController.createJob);
router.get('/', jobController.getJobs);
router.get('/:jobId', jobController.getJobById);
router.patch('/:jobId', validate(jobValidator.updateJobSchema), jobController.updateJob);
router.patch('/:jobId/billing', validate(jobValidator.updateJobBillingSchema), jobController.updateJobBilling);
router.patch('/:jobId/status', validate(jobValidator.updateJobStatusSchema), jobController.updateJobStatus);

// Assignment Routes
router.post('/:jobId/assign', validate(jobValidator.assignEngineerSchema), jobController.assignEngineer);
router.post('/:jobId/reassign', validate(jobValidator.reassignEngineerSchema), jobController.reassignEngineer);
router.post('/:jobId/unassign', validate(jobValidator.unassignEngineerSchema), jobController.unassignEngineer);

// History & Report Routes
router.get('/:jobId/history', jobController.getJobHistory);
router.get('/:jobId/service-report', jobController.getServiceReport);

module.exports = router;
