const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const engineerAppService = require('./engineer-app.service');
const jobService = require('../service-jobs/job.service');

const getTodayJobs = asyncHandler(async (req, res) => {
  const jobs = await engineerAppService.getTodayJobs(req.user.userId);
  return ApiResponse.success(res, "Today's assigned jobs fetched successfully", jobs);
});

const getUpcomingJobs = asyncHandler(async (req, res) => {
  const jobs = await engineerAppService.getUpcomingJobs(req.user.userId);
  return ApiResponse.success(res, 'Upcoming assigned jobs fetched successfully', jobs);
});

const getEngineerHistoryJobs = asyncHandler(async (req, res) => {
  const jobs = await engineerAppService.getEngineerHistoryJobs(req.user.userId);
  return ApiResponse.success(res, 'Engineer job completion history fetched successfully', jobs);
});

const getJobDetails = asyncHandler(async (req, res) => {
  await engineerAppService.verifyEngineerJobOwnership(req.user.userId, req.params.jobId);
  const job = await jobService.getJobById(req.params.jobId);
  return ApiResponse.success(res, 'Job details fetched successfully', job);
});

const acceptJob = asyncHandler(async (req, res) => {
  const result = await engineerAppService.acceptJob(req.user.userId, req.params.jobId);
  return ApiResponse.success(res, 'Job assignment accepted successfully', result);
});

const startJob = asyncHandler(async (req, res) => {
  const result = await engineerAppService.startJob(req.user.userId, req.params.jobId, req.body);
  return ApiResponse.success(res, 'Service job started successfully', result);
});

const getJobChecklist = asyncHandler(async (req, res) => {
  const checklist = await engineerAppService.getJobChecklist(req.user.userId, req.params.jobId);
  return ApiResponse.success(res, 'Checklist template & answers fetched successfully', checklist);
});

const saveChecklist = asyncHandler(async (req, res) => {
  const { checklistTemplateId, answers } = req.body;
  const result = await engineerAppService.saveChecklist(req.user.userId, req.params.jobId, checklistTemplateId, answers);
  return ApiResponse.success(res, 'Checklist answers saved successfully', result);
});

const addRemarks = asyncHandler(async (req, res) => {
  const remark = await engineerAppService.addRemarks(req.user.userId, req.params.jobId, req.body);
  return ApiResponse.created(res, 'Job remarks logged successfully', remark);
});

const updateJobBilling = asyncHandler(async (req, res) => {
  await engineerAppService.verifyEngineerJobAccess(req.user.userId, req.params.jobId);
  const updated = await jobService.updateJobBilling(
    req.params.jobId,
    req.body,
    req.user.userId
  );
  return ApiResponse.success(res, 'Service billing updated successfully', updated);
});

const addPartUsed = asyncHandler(async (req, res) => {
  const part = await engineerAppService.addPartUsed(req.user.userId, req.params.jobId, req.body);
  return ApiResponse.created(res, 'Part used added to job successfully', part);
});

const deletePartUsed = asyncHandler(async (req, res) => {
  const result = await engineerAppService.deletePartUsed(req.user.userId, req.params.jobId, req.params.partUsedId);
  return ApiResponse.success(res, 'Part entry removed successfully', result);
});

const uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No photo file was uploaded');
  }

  const relativeUrl = `/uploads/photos/${req.file.filename}`;
  const photoType = req.body.type || 'BEFORE_PHOTO';
  const photo = await engineerAppService.uploadPhoto(req.user.userId, req.params.jobId, photoType, relativeUrl);

  return ApiResponse.created(res, 'Job photo uploaded successfully', photo);
});

const uploadSignature = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No signature image file was uploaded');
  }

  const relativeUrl = `/uploads/signatures/${req.file.filename}`;
  const signerName = req.body.signerName || 'Customer';
  const lat = req.body.latitude ? parseFloat(req.body.latitude) : null;
  const lng = req.body.longitude ? parseFloat(req.body.longitude) : null;

  const result = await engineerAppService.uploadSignature(req.user.userId, req.params.jobId, signerName, relativeUrl, lat, lng);
  return ApiResponse.created(res, 'Customer signature uploaded successfully', result);
});

const completeJob = asyncHandler(async (req, res) => {
  const result = await engineerAppService.completeJob(req.user.userId, req.params.jobId);
  return ApiResponse.success(res, 'Service job completed successfully!', result);
});

const updatePartUsed = asyncHandler(async (req, res) => {
  const part = await engineerAppService.updatePartUsed(req.user.userId, req.params.jobId, req.params.partUsedId, req.body);
  return ApiResponse.success(res, 'Part used details updated successfully', part);
});

const getCustomerServiceHistory = asyncHandler(async (req, res) => {
  const history = await engineerAppService.getCustomerServiceHistory(req.params.customerId);
  return ApiResponse.success(res, 'Customer service history fetched successfully', history);
});

const getAssetServiceHistory = asyncHandler(async (req, res) => {
  const history = await engineerAppService.getAssetServiceHistory(req.params.assetId);
  return ApiResponse.success(res, 'Asset service history fetched successfully', history);
});

module.exports = {
  getTodayJobs,
  getUpcomingJobs,
  getEngineerHistoryJobs,
  getJobDetails,
  acceptJob,
  startJob,
  getJobChecklist,
  saveChecklist,
  addRemarks,
  updateJobBilling,
  addPartUsed,
  updatePartUsed,
  deletePartUsed,
  uploadPhoto,
  uploadSignature,
  completeJob,
  getCustomerServiceHistory,
  getAssetServiceHistory
};
