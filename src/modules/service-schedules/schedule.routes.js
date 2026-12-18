const express = require('express');
const router = express.Router();
const scheduleController = require('./schedule.controller');
const scheduleValidator = require('./schedule.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

router.use(authenticate, authorizeRoles(ADMIN));

// AMC Schedule Sub-Routes
router.post('/amcs/:amcId/schedules/generate', validate(scheduleValidator.generateSchedulesSchema), scheduleController.generateSchedules);
router.get('/amcs/:amcId/service-schedules', scheduleController.getSchedulesByAmcId);

// Global Service Schedule Routes
router.get('/service-schedules', scheduleController.getServiceSchedules);
router.post('/service-schedules', validate(scheduleValidator.createManualScheduleSchema), scheduleController.createManualSchedule);
router.patch('/service-schedules/:scheduleId', validate(scheduleValidator.rescheduleSchema), scheduleController.rescheduleService);
router.post('/service-schedules/:scheduleId/create-job', validate(scheduleValidator.convertToJobSchema), scheduleController.convertScheduleToJob);
router.post('/service-schedules/:scheduleId/skip', validate(scheduleValidator.skipScheduleSchema), scheduleController.skipSchedule);

module.exports = router;
