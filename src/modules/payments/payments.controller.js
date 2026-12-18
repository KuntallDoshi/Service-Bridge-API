const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const paymentsService = require('./payments.service');

const recordPayment = asyncHandler(async (req, res) => {
  const payment = await paymentsService.recordPayment(req.body);
  return ApiResponse.created(res, 'Payment recorded successfully', payment);
});

const recordAmcPayment = asyncHandler(async (req, res) => {
  const paymentData = {
    ...req.body,
    amcContractId: req.params.amcId
  };
  const payment = await paymentsService.recordPayment(paymentData);
  return ApiResponse.created(res, 'AMC payment recorded successfully', payment);
});

const getPayments = asyncHandler(async (req, res) => {
  const result = await paymentsService.getPayments(req.query);
  return ApiResponse.success(res, 'Payments fetched successfully', result.data, result.meta);
});

const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await paymentsService.getPaymentById(req.params.paymentId);
  return ApiResponse.success(res, 'Payment details fetched successfully', payment);
});

const updatePayment = asyncHandler(async (req, res) => {
  const updated = await paymentsService.updatePayment(req.params.paymentId, req.body, req.user.userId);
  return ApiResponse.success(res, 'Payment metadata updated successfully', updated);
});

const getPaymentSummary = asyncHandler(async (req, res) => {
  const summary = await paymentsService.getPaymentSummary();
  return ApiResponse.success(res, 'Payment summary metrics fetched successfully', summary);
});

const handlePaymentWebhook = asyncHandler(async (req, res) => {
  // Provider signature verification placeholder
  const provider = req.params.provider;
  return ApiResponse.success(res, `Webhook received from payment provider: ${provider}`, { received: true });
});

module.exports = {
  recordPayment,
  recordAmcPayment,
  getPayments,
  getPaymentById,
  updatePayment,
  getPaymentSummary,
  handlePaymentWebhook
};
