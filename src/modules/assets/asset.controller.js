const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const assetService = require('./asset.service');

const addAsset = asyncHandler(async (req, res) => {
  const asset = await assetService.addAsset(req.params.customerId, req.body);
  return ApiResponse.created(res, 'Asset added successfully', asset);
});

const addBulkAssets = asyncHandler(async (req, res) => {
  const assets = await assetService.addBulkAssets(req.params.customerId, req.body.assets);
  return ApiResponse.created(res, 'Bulk assets added successfully', assets);
});

const getGlobalAssets = asyncHandler(async (req, res) => {
  const result = await assetService.getGlobalAssets(req.query);
  return ApiResponse.success(res, 'Assets fetched successfully', result.data, result.meta);
});

const getAssetById = asyncHandler(async (req, res) => {
  const asset = await assetService.getAssetById(req.params.assetId);
  return ApiResponse.success(res, 'Asset details fetched successfully', asset);
});

const updateAsset = asyncHandler(async (req, res) => {
  const updated = await assetService.updateAsset(req.params.assetId, req.body);
  return ApiResponse.success(res, 'Asset updated successfully', updated);
});

const deleteAsset = asyncHandler(async (req, res) => {
  const result = await assetService.deleteAsset(req.params.assetId);
  return ApiResponse.success(res, 'Asset deleted successfully', result);
});

/* AMC Plans */
const createAmcPlan = asyncHandler(async (req, res) => {
  const plan = await assetService.createAmcPlan(req.body);
  return ApiResponse.created(res, 'AMC plan created successfully', plan);
});

const getAmcPlans = asyncHandler(async (req, res) => {
  const plans = await assetService.getAmcPlans(req.query);
  return ApiResponse.success(res, 'AMC plans fetched successfully', plans);
});

const updateAmcPlan = asyncHandler(async (req, res) => {
  const updated = await assetService.updateAmcPlan(req.params.planId, req.body);
  return ApiResponse.success(res, 'AMC plan updated successfully', updated);
});

module.exports = {
  addAsset,
  addBulkAssets,
  getGlobalAssets,
  getAssetById,
  updateAsset,
  deleteAsset,
  createAmcPlan,
  getAmcPlans,
  updateAmcPlan
};
