const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const dashboardService = require('./dashboard.service');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getSummaryMetrics();
  return ApiResponse.success(res, 'Dashboard summary metrics fetched successfully', summary);
});

const getServiceTrend = asyncHandler(async (req, res) => {
  const trend = await dashboardService.getServiceTrend(req.query.period);
  return ApiResponse.success(res, 'Service completion trend fetched successfully', trend);
});

const getRevenue = asyncHandler(async (req, res) => {
  const revenue = await dashboardService.getRevenueMetrics();
  return ApiResponse.success(res, 'Dashboard revenue metrics fetched successfully', revenue);
});

const getUpcomingServices = asyncHandler(async (req, res) => {
  const services = await dashboardService.getUpcomingServices(parseInt(req.query.days, 10) || 14);
  return ApiResponse.success(res, 'Upcoming scheduled services fetched successfully', services);
});

const getEngineerWorkload = asyncHandler(async (req, res) => {
  const workload = await dashboardService.getEngineerWorkload();
  return ApiResponse.success(res, 'Engineer workload summary fetched successfully', workload);
});

module.exports = {
  getSummary,
  getServiceTrend,
  getRevenue,
  getUpcomingServices,
  getEngineerWorkload
};
