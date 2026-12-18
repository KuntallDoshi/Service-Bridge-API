const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const checklistService = require('./checklist.service');

const createTemplate = asyncHandler(async (req, res) => {
  const template = await checklistService.createTemplate(req.body);
  return ApiResponse.created(res, 'Checklist template created successfully', template);
});

const getTemplates = asyncHandler(async (req, res) => {
  const templates = await checklistService.getTemplates(req.query);
  return ApiResponse.success(res, 'Checklist templates fetched successfully', templates);
});

const getTemplateById = asyncHandler(async (req, res) => {
  const template = await checklistService.getTemplateById(req.params.templateId);
  return ApiResponse.success(res, 'Checklist template details fetched successfully', template);
});

const updateTemplate = asyncHandler(async (req, res) => {
  const updated = await checklistService.updateTemplate(req.params.templateId, req.body);
  return ApiResponse.success(res, 'Checklist template updated successfully', updated);
});

module.exports = {
  createTemplate,
  getTemplates,
  getTemplateById,
  updateTemplate
};
