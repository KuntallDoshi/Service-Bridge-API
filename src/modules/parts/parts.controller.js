const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const partsService = require('./parts.service');

const createPart = asyncHandler(async (req, res) => {
  const part = await partsService.createPart(req.body);
  return ApiResponse.created(res, 'Part master created successfully', part);
});

const getParts = asyncHandler(async (req, res) => {
  const parts = await partsService.getParts(req.query);
  return ApiResponse.success(res, 'Parts catalog fetched successfully', parts);
});

const updatePart = asyncHandler(async (req, res) => {
  const updated = await partsService.updatePart(req.params.partId, req.body);
  return ApiResponse.success(res, 'Part details updated successfully', updated);
});

const adjustInventory = asyncHandler(async (req, res) => {
  const result = await partsService.adjustInventory(req.body, req.user.userId);
  return ApiResponse.success(res, 'Inventory stock adjusted successfully', result);
});

const getLowStockParts = asyncHandler(async (req, res) => {
  const parts = await partsService.getLowStockParts();
  return ApiResponse.success(res, 'Low stock parts fetched successfully', parts);
});

const getInventoryLedger = asyncHandler(async (req, res) => {
  const ledger = await partsService.getInventoryLedger();
  return ApiResponse.success(res, 'Inventory transaction ledger fetched successfully', ledger);
});

module.exports = {
  createPart,
  getParts,
  updatePart,
  adjustInventory,
  getLowStockParts,
  getInventoryLedger
};
