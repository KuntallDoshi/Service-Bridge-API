const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const amcService = require('./amc.service');

const createAmcContract = asyncHandler(async (req, res) => {
  const amc = await amcService.createAmcContract(
    req.body,
    req.user.organizationId || 1,
    req.user.userId
  );
  return ApiResponse.created(res, 'AMC contract created successfully', amc);
});

const getAmcContracts = asyncHandler(async (req, res) => {
  const result = await amcService.getAmcContracts(req.query);
  return ApiResponse.success(res, 'AMC contracts fetched successfully', result.data, result.meta);
});

const getAmcById = asyncHandler(async (req, res) => {
  const amc = await amcService.getAmcById(req.params.amcId);
  return ApiResponse.success(res, 'AMC contract details fetched successfully', amc);
});

const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No document file was uploaded');
  }

  // Construct relative storage URL
  const relativePath = `/uploads/documents/${req.file.filename}`;
  const result = await amcService.uploadAmcDocument(req.params.amcId, relativePath);

  return ApiResponse.success(res, 'AMC contract document uploaded successfully', result);
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const result = await amcService.updateAmcStatus(req.params.amcId, status, reason);
  return ApiResponse.success(res, `AMC contract status changed to ${status}`, result);
});

const renewAmc = asyncHandler(async (req, res) => {
  const newContract = await amcService.renewAmcContract(req.params.amcId, req.body);
  return ApiResponse.created(res, 'AMC contract renewed successfully into new contract', newContract);
});

const updateAmcDetails = asyncHandler(async (req, res) => {
  const result = await amcService.updateAmcDetails(req.params.amcId, req.body);
  return ApiResponse.success(res, 'AMC contract details updated successfully', result);
});

const attachAsset = asyncHandler(async (req, res) => {
  const { assetId } = req.body;
  const result = await amcService.attachAssetToAmc(req.params.amcId, assetId);
  return ApiResponse.success(res, 'Asset attached to AMC contract successfully', result);
});

const detachAsset = asyncHandler(async (req, res) => {
  const result = await amcService.detachAssetFromAmc(req.params.amcId, req.params.assetId);
  return ApiResponse.success(res, 'Asset detached from AMC contract successfully', result);
});

const getAmcUsage = asyncHandler(async (req, res) => {
  const usage = await amcService.getAmcUsage(req.params.amcId);
  return ApiResponse.success(res, 'AMC contract service usage breakdown fetched successfully', usage);
});

module.exports = {
  createAmcContract,
  getAmcContracts,
  getAmcById,
  uploadDocument,
  updateStatus,
  renewAmc,
  updateAmcDetails,
  attachAsset,
  detachAsset,
  getAmcUsage
};
