const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const customerService = require('./customer.service');

const createCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.createCustomer(
    req.body,
    req.user.organizationId || 1,
    req.user.userId
  );
  return ApiResponse.created(res, 'Customer created successfully', customer);
});

const getCustomers = asyncHandler(async (req, res) => {
  const result = await customerService.getCustomers(req.query);
  return ApiResponse.success(res, 'Customers fetched successfully', result.data, result.meta);
});

const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await customerService.getCustomerById(req.params.customerId);
  return ApiResponse.success(res, 'Customer details fetched successfully', customer);
});

const updateCustomer = asyncHandler(async (req, res) => {
  const updated = await customerService.updateCustomer(req.params.customerId, req.body);
  return ApiResponse.success(res, 'Customer updated successfully', updated);
});

const toggleCustomerStatus = asyncHandler(async (req, res) => {
  const result = await customerService.toggleCustomerStatus(req.params.customerId, req.body.isActive);
  return ApiResponse.success(res, `Customer ${req.body.isActive ? 'activated' : 'deactivated'} successfully`, result);
});

const getCustomerAssets = asyncHandler(async (req, res) => {
  const assets = await customerService.getCustomerAssets(req.params.customerId);
  return ApiResponse.success(res, 'Customer assets fetched successfully', assets);
});

const getCustomerAmcs = asyncHandler(async (req, res) => {
  const amcs = await customerService.getCustomerAmcs(req.params.customerId);
  return ApiResponse.success(res, 'Customer AMC contracts fetched successfully', amcs);
});

const getCustomerServiceHistory = asyncHandler(async (req, res) => {
  const history = await customerService.getCustomerServiceHistory(req.params.customerId);
  return ApiResponse.success(res, 'Customer service history fetched successfully', history);
});

const getCustomerPayments = asyncHandler(async (req, res) => {
  const payments = await customerService.getCustomerPayments(req.params.customerId);
  return ApiResponse.success(res, 'Customer payment history fetched successfully', payments);
});

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  toggleCustomerStatus,
  getCustomerAssets,
  getCustomerAmcs,
  getCustomerServiceHistory,
  getCustomerPayments
};
