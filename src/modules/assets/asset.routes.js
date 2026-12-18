const express = require('express');
const router = express.Router();
const assetController = require('./asset.controller');
const assetValidator = require('./asset.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN, ENGINEER } = require('../../constants/roles');

router.use(authenticate);

// Customer Asset Sub-Routes (also mounted directly under customers in app router)
router.post('/customers/:customerId/assets', authorizeRoles(ADMIN, ENGINEER), validate(assetValidator.addAssetSchema), assetController.addAsset);
router.post('/customers/:customerId/assets/bulk', authorizeRoles(ADMIN, ENGINEER), validate(assetValidator.bulkAssetSchema), assetController.addBulkAssets);

// Global Asset Routes
router.get('/assets', authorizeRoles(ADMIN, ENGINEER), assetController.getGlobalAssets);
router.get('/assets/:assetId', authorizeRoles(ADMIN, ENGINEER), assetController.getAssetById);
router.patch('/assets/:assetId', authorizeRoles(ADMIN), validate(assetValidator.updateAssetSchema), assetController.updateAsset);
router.delete('/assets/:assetId', authorizeRoles(ADMIN), assetController.deleteAsset);

// AMC Plans Routes
router.post('/amc-plans', authorizeRoles(ADMIN), validate(assetValidator.createAmcPlanSchema), assetController.createAmcPlan);
router.get('/amc-plans', authorizeRoles(ADMIN, ENGINEER), assetController.getAmcPlans);
router.patch('/amc-plans/:planId', authorizeRoles(ADMIN), validate(assetValidator.updateAmcPlanSchema), assetController.updateAmcPlan);
router.patch('/amc-plans/:planId/status', authorizeRoles(ADMIN), validate(assetValidator.updateAmcPlanSchema), assetController.updateAmcPlan);

module.exports = router;
