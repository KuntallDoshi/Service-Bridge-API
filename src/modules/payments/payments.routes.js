const express = require('express');
const router = express.Router();
const paymentsController = require('./payments.controller');
const paymentsValidator = require('./payments.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

// Public Webhook Endpoint (No Auth)
router.post('/webhooks/payments/:provider', paymentsController.handlePaymentWebhook);

// Protected Admin Routes
router.use(authenticate, authorizeRoles(ADMIN));

router.post('/admin/payments', validate(paymentsValidator.recordPaymentSchema), paymentsController.recordPayment);
router.get('/admin/payments', paymentsController.getPayments);
router.get('/admin/payment-summary', paymentsController.getPaymentSummary);
router.get('/admin/payments/:paymentId', paymentsController.getPaymentById);
router.patch('/admin/payments/:paymentId', validate(paymentsValidator.updatePaymentSchema), paymentsController.updatePayment);
router.post('/admin/amcs/:amcId/payments', validate(paymentsValidator.recordPaymentSchema), paymentsController.recordAmcPayment);

module.exports = router;
