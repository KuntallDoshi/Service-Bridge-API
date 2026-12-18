const express = require('express');
const router = express.Router();
const customerController = require('./customer.controller');
const customerValidator = require('./customer.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN, ENGINEER } = require('../../constants/roles');

router.use(authenticate);

router.post('/', authorizeRoles(ADMIN, ENGINEER), validate(customerValidator.createCustomerSchema), customerController.createCustomer);
router.get('/', authorizeRoles(ADMIN, ENGINEER), customerController.getCustomers);
router.get('/:customerId', authorizeRoles(ADMIN, ENGINEER), customerController.getCustomerById);
router.patch('/:customerId', authorizeRoles(ADMIN), validate(customerValidator.updateCustomerSchema), customerController.updateCustomer);
router.patch('/:customerId/status', authorizeRoles(ADMIN), validate(customerValidator.toggleStatusSchema), customerController.toggleCustomerStatus);

router.get('/:customerId/assets', authorizeRoles(ADMIN, ENGINEER), customerController.getCustomerAssets);
router.get('/:customerId/amcs', authorizeRoles(ADMIN, ENGINEER), customerController.getCustomerAmcs);
router.get('/:customerId/service-history', authorizeRoles(ADMIN, ENGINEER), customerController.getCustomerServiceHistory);
router.get('/:customerId/payments', authorizeRoles(ADMIN), customerController.getCustomerPayments);

module.exports = router;
