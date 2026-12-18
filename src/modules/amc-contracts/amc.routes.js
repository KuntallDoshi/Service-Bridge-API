const express = require('express');
const router = express.Router();
const amcController = require('./amc.controller');
const amcValidator = require('./amc.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const uploadMiddleware = require('../../middleware/upload.middleware');
const { ADMIN, ENGINEER } = require('../../constants/roles');

router.use(authenticate);

router.post('/', authorizeRoles(ADMIN, ENGINEER), validate(amcValidator.registerAmcSchema), amcController.createAmcContract);
router.get('/', authorizeRoles(ADMIN, ENGINEER), amcController.getAmcContracts);
router.get('/:amcId', authorizeRoles(ADMIN, ENGINEER), amcController.getAmcById);
router.patch('/:amcId', authorizeRoles(ADMIN), amcController.updateAmcDetails);

// Assets linked to AMC
router.post('/:amcId/assets', authorizeRoles(ADMIN), amcController.attachAsset);
router.delete('/:amcId/assets/:assetId', authorizeRoles(ADMIN), amcController.detachAsset);

// Document & Usage
router.post('/:amcId/document', authorizeRoles(ADMIN), uploadMiddleware.singleDocument, amcController.uploadDocument);
router.get('/:amcId/usage', authorizeRoles(ADMIN, ENGINEER), amcController.getAmcUsage);

router.patch('/:amcId/status', authorizeRoles(ADMIN), validate(amcValidator.updateAmcStatusSchema), amcController.updateStatus);
router.post('/:amcId/renew', authorizeRoles(ADMIN), amcController.renewAmc);

module.exports = router;
