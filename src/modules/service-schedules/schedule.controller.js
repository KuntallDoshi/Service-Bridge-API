const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const scheduleService = require('./schedule.service');

const generateSchedules = asyncHandler(async (req, res) => {
  const schedules = await scheduleService.generateSchedulesForAmc(req.params.amcId, req.body || {});
  return ApiResponse.created(res, 'Service schedules generated successfully', schedules);
});

const getServiceSchedules = asyncHandler(async (req, res) => {
  const schedules = await scheduleService.getServiceSchedules(req.query);
  return ApiResponse.success(res, 'Service schedules fetched successfully', schedules);
});

const getSchedulesByAmcId = asyncHandler(async (req, res) => {
  const schedules = await scheduleService.getSchedulesByAmcId(req.params.amcId);
  return ApiResponse.success(res, 'AMC service schedules fetched successfully', schedules);
});

const createManualSchedule = asyncHandler(async (req, res) => {
  const schedule = await scheduleService.createManualSchedule(req.body);
  return ApiResponse.created(res, 'Manual service schedule created successfully', schedule);
});

const rescheduleService = asyncHandler(async (req, res) => {
  const schedule = await scheduleService.rescheduleService(req.params.scheduleId, req.body);
  return ApiResponse.success(res, 'Service schedule rescheduled successfully', schedule);
});

const skipSchedule = asyncHandler(async (req, res) => {
  const result = await scheduleService.skipSchedule(req.params.scheduleId, req.body.reason);
  return ApiResponse.success(res, 'Service schedule skipped successfully', result);
});

const convertScheduleToJob = asyncHandler(async (req, res) => {
  const job = await scheduleService.convertScheduleToJob(req.params.scheduleId, req.body || {});
  return ApiResponse.created(res, 'Service schedule converted to assignable Service Job successfully', job);
});

module.exports = {
  generateSchedules,
  getServiceSchedules,
  getSchedulesByAmcId,
  createManualSchedule,
  rescheduleService,
  skipSchedule,
  convertScheduleToJob
};
