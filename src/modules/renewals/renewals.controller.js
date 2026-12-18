const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const renewalsService = require('./renewals.service');

const getExpiringAmcs = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.daysBefore, 10) || 30;
  const list = await renewalsService.getExpiringAmcs(days);
  return ApiResponse.success(res, `AMCs expiring within ${days} days fetched successfully`, list);
});

const sendRenewalReminder = asyncHandler(async (req, res) => {
  const result = await renewalsService.sendRenewalReminder(req.params.amcId, req.body.channel || 'WHATSAPP');
  return ApiResponse.success(res, 'Renewal reminder dispatched successfully', result);
});

const getRenewalRemindersHistory = asyncHandler(async (req, res) => {
  const history = await renewalsService.getRenewalRemindersHistory();
  return ApiResponse.success(res, 'Renewal reminders queue history fetched successfully', history);
});

const processWorkerJob = asyncHandler(async (req, res) => {
  const result = await renewalsService.processRenewalRemindersWorker();
  return ApiResponse.success(res, 'Worker job processed renewal reminders successfully', result);
});

const getReminderRules = asyncHandler(async (req, res) => {
  const rules = await renewalsService.getReminderRules();
  return ApiResponse.success(res, 'Current renewal reminder rules fetched successfully', rules);
});

const saveReminderRules = asyncHandler(async (req, res) => {
  const result = await renewalsService.saveReminderRules(req.body);
  return ApiResponse.success(res, 'Renewal reminder rules updated successfully', result);
});

module.exports = {
  getExpiringAmcs,
  sendRenewalReminder,
  getRenewalRemindersHistory,
  processWorkerJob,
  getReminderRules,
  saveReminderRules
};
