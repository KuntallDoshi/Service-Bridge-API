const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const jobService = require('./job.service');

const createJob = asyncHandler(async (req, res) => {
  const job = await jobService.createJob(req.body);
  return ApiResponse.created(res, 'Service job created successfully', job);
});

const getJobs = asyncHandler(async (req, res) => {
  const result = await jobService.getJobs(req.query);
  return ApiResponse.success(res, 'Service jobs fetched successfully', result.data, result.meta);
});

const getJobById = asyncHandler(async (req, res) => {
  const job = await jobService.getJobById(req.params.jobId);
  return ApiResponse.success(res, 'Service job details fetched successfully', job);
});

const updateJob = asyncHandler(async (req, res) => {
  const updated = await jobService.updateJob(req.params.jobId, req.body);
  return ApiResponse.success(res, 'Service job updated successfully', updated);
});

const updateJobBilling = asyncHandler(async (req, res) => {
  const updated = await jobService.updateJobBilling(
    req.params.jobId,
    req.body,
    req.user.userId
  );
  return ApiResponse.success(res, 'Service billing updated successfully', updated);
});

const updateJobStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const result = await jobService.updateJobStatus(req.params.jobId, status, reason, req.user.userId);
  return ApiResponse.success(res, `Service job status changed to ${status}`, result);
});

const assignEngineer = asyncHandler(async (req, res) => {
  const { engineerId } = req.body;
  const result = await jobService.assignEngineer(req.params.jobId, engineerId, req.user.userId);
  return ApiResponse.success(res, 'Engineer assigned to service job successfully', result);
});

const reassignEngineer = asyncHandler(async (req, res) => {
  const { engineerId, reason } = req.body;
  const result = await jobService.reassignEngineer(req.params.jobId, engineerId, reason, req.user.userId);
  return ApiResponse.success(res, 'Service job reassigned to new engineer successfully (history preserved)', result);
});

const unassignEngineer = asyncHandler(async (req, res) => {
  const { reason } = req.body || {};
  const result = await jobService.unassignEngineer(req.params.jobId, reason);
  return ApiResponse.success(res, 'Engineer unassigned from service job successfully', result);
});

const getJobHistory = asyncHandler(async (req, res) => {
  const history = await jobService.getJobHistory(req.params.jobId);
  return ApiResponse.success(res, 'Job assignment & audit history timeline fetched successfully', history);
});

const getServiceReport = asyncHandler(async (req, res) => {
  const report = await jobService.getServiceReport(req.params.jobId);
  return ApiResponse.success(res, 'Service completion report generated successfully', report);
});

module.exports = {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  updateJobBilling,
  updateJobStatus,
  assignEngineer,
  reassignEngineer,
  unassignEngineer,
  getJobHistory,
  getServiceReport
};
