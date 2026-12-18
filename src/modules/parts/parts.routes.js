const express = require('express');
const router = express.Router();
const partsController = require('./parts.controller');
const partsValidator = require('./parts.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN, ENGINEER } = require('../../constants/roles');

router.use(authenticate);

// Parts Master
router.post('/parts', authorizeRoles(ADMIN), validate(partsValidator.createPartSchema), partsController.createPart);
router.get('/parts', authorizeRoles(ADMIN, ENGINEER), partsController.getParts);
router.patch('/parts/:partId', authorizeRoles(ADMIN), validate(partsValidator.updatePartSchema), partsController.updatePart);

// Inventory
router.post('/inventory/adjustments', authorizeRoles(ADMIN), validate(partsValidator.inventoryAdjustmentSchema), partsController.adjustInventory);
router.get('/inventory/ledger', authorizeRoles(ADMIN), partsController.getInventoryLedger);
router.get('/inventory/low-stock', authorizeRoles(ADMIN), partsController.getLowStockParts);

module.exports = router;
