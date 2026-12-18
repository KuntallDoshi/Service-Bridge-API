const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const settingsService = require('./settings.service');

const getSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.getAppSettings();
  return ApiResponse.success(res, 'Organization app settings fetched successfully', settings);
});

const updateSettings = asyncHandler(async (req, res) => {
  const updated = await settingsService.updateAppSettings(req.body);
  return ApiResponse.success(res, 'Organization app settings updated successfully', updated);
});

const getServiceTypes = asyncHandler(async (req, res) => {
  const types = await settingsService.getServiceTypes();
  return ApiResponse.success(res, 'Service types fetched successfully', types);
});

const updateServiceTypes = asyncHandler(async (req, res) => {
  const updated = await settingsService.updateServiceTypes(req.body.serviceTypes || req.body);
  return ApiResponse.success(res, 'Service types updated successfully', updated);
});

const getBranding = asyncHandler(async (req, res) => {
  const branding = await settingsService.getBrandingSettings();
  return ApiResponse.success(res, 'Company branding settings fetched successfully', branding);
});

const updateBranding = asyncHandler(async (req, res) => {
  const updated = await settingsService.updateBrandingSettings(req.body);
  return ApiResponse.success(res, 'Company branding settings updated successfully', updated);
});

module.exports = {
  getSettings,
  updateSettings,
  getServiceTypes,
  updateServiceTypes,
  getBranding,
  updateBranding
};
