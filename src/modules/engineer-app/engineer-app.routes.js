const express = require('express');
const router = express.Router();
const engineerAppController = require('./engineer-app.controller');
const engineerAppValidator = require('./engineer-app.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const uploadMiddleware = require('../../middleware/upload.middleware');
const { ENGINEER, ADMIN } = require('../../constants/roles');

router.use(authenticate, authorizeRoles(ENGINEER, ADMIN));

// Job List Routes
router.get('/jobs/today', engineerAppController.getTodayJobs);
router.get('/jobs/upcoming', engineerAppController.getUpcomingJobs);
router.get('/jobs/history', engineerAppController.getEngineerHistoryJobs);
router.get('/jobs/:jobId', engineerAppController.getJobDetails);

// Workflow Actions
router.post('/jobs/:jobId/accept', engineerAppController.acceptJob);
router.post('/jobs/:jobId/start', validate(engineerAppValidator.startJobSchema), engineerAppController.startJob);

// Checklist Actions
router.get('/jobs/:jobId/checklist', engineerAppController.getJobChecklist);
router.put('/jobs/:jobId/checklist', validate(engineerAppValidator.saveChecklistSchema), engineerAppController.saveChecklist);

// Remarks & Parts
router.post('/jobs/:jobId/remarks', validate(engineerAppValidator.addRemarksSchema), engineerAppController.addRemarks);
router.put('/jobs/:jobId/billing', validate(engineerAppValidator.updateBillingSchema), engineerAppController.updateJobBilling);
router.post('/jobs/:jobId/parts', validate(engineerAppValidator.addPartUsedSchema), engineerAppController.addPartUsed);
router.patch('/jobs/:jobId/parts/:partUsedId', engineerAppController.updatePartUsed);
router.delete('/jobs/:jobId/parts/:partUsedId', engineerAppController.deletePartUsed);

// Multer Uploads (Photos & Signature)
router.post('/jobs/:jobId/photos', uploadMiddleware.singlePhoto, engineerAppController.uploadPhoto);
router.post('/jobs/:jobId/signature', uploadMiddleware.singleSignature, engineerAppController.uploadSignature);

// Final Completion Engine
router.post('/jobs/:jobId/complete', engineerAppController.completeJob);

// On-Site Context History
router.get('/customers/:customerId/service-history', engineerAppController.getCustomerServiceHistory);
router.get('/assets/:assetId/service-history', engineerAppController.getAssetServiceHistory);

module.exports = router;
