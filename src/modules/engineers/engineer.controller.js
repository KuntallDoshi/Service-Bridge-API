const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const engineerService = require('./engineer.service');

const createEngineer = asyncHandler(async (req, res) => {
  const engineer = await engineerService.createEngineer(req.body, req.user.organizationId || 1);
  return ApiResponse.created(res, 'Engineer login profile created successfully', engineer);
});

const getEngineers = asyncHandler(async (req, res) => {
  const engineers = await engineerService.getEngineers(req.query);
  return ApiResponse.success(res, 'Engineers fetched successfully', engineers);
});

const getEngineerById = asyncHandler(async (req, res) => {
  const engineer = await engineerService.getEngineerById(req.params.engineerId);
  return ApiResponse.success(res, 'Engineer profile fetched successfully', engineer);
});

const updateEngineer = asyncHandler(async (req, res) => {
  const updated = await engineerService.updateEngineer(req.params.engineerId, req.body);
  return ApiResponse.success(res, 'Engineer details updated successfully', updated);
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await engineerService.resetPassword(req.params.engineerId, req.body.newPassword);
  return ApiResponse.success(res, 'Engineer password reset successfully', result);
});

const getEngineerJobs = asyncHandler(async (req, res) => {
  const jobs = await engineerService.getEngineerJobs(req.params.engineerId);
  return ApiResponse.success(res, 'Engineer job history fetched successfully', jobs);
});

const getEngineerActivity = asyncHandler(async (req, res) => {
  const activity = await engineerService.getEngineerActivity(req.params.engineerId);
  return ApiResponse.success(res, 'Engineer customer and AMC activity fetched successfully', activity);
});

const getEngineersAvailability = asyncHandler(async (req, res) => {
  const availability = await engineerService.getEngineersAvailability(req.query.serviceArea);
  return ApiResponse.success(res, 'Engineer availability and workload fetched successfully', availability);
});

module.exports = {
  createEngineer,
  getEngineers,
  getEngineerById,
  updateEngineer,
  resetPassword,
  getEngineerJobs,
  getEngineerActivity,
  getEngineersAvailability
};
