const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const reportsService = require('./reports.service');

const getAmcSummary = asyncHandler(async (req, res) => {
  const report = await reportsService.getAmcSummaryReport();
  return ApiResponse.success(res, 'AMC summary report fetched successfully', report);
});

const getServiceSummary = asyncHandler(async (req, res) => {
  const report = await reportsService.getServiceSummaryReport();
  return ApiResponse.success(res, 'Service summary report fetched successfully', report);
});

const getEngineerPerformance = asyncHandler(async (req, res) => {
  const report = await reportsService.getEngineerPerformanceReport();
  return ApiResponse.success(res, 'Engineer performance report fetched successfully', report);
});

const getRevenue = asyncHandler(async (req, res) => {
  const report = await reportsService.getRevenueReport();
  return ApiResponse.success(res, 'Revenue report fetched successfully', report);
});

const getCustomerService = asyncHandler(async (req, res) => {
  const report = await reportsService.getCustomerServiceReport();
  return ApiResponse.success(res, 'Customer service history report fetched successfully', report);
});

const getPartsUsage = asyncHandler(async (req, res) => {
  const report = await reportsService.getPartsUsageReport();
  return ApiResponse.success(res, 'Parts usage report fetched successfully', report);
});

const triggerExport = asyncHandler(async (req, res) => {
  const { reportType, format } = req.body || {};
  const result = await reportsService.triggerReportExport(reportType || 'AMC_SUMMARY', format || 'CSV');
  return ApiResponse.created(res, 'Async report export job triggered successfully', result);
});

const getExportStatus = asyncHandler(async (req, res) => {
  const result = await reportsService.getExportStatus(req.params.exportId);
  return ApiResponse.success(res, 'Report export status fetched successfully', result);
});

module.exports = {
  getAmcSummary,
  getServiceSummary,
  getEngineerPerformance,
  getRevenue,
  getCustomerService,
  getPartsUsage,
  triggerExport,
  getExportStatus
};
