const express = require('express');
const router = express.Router();
const engineerController = require('./engineer.controller');
const engineerValidator = require('./engineer.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN } = require('../../constants/roles');

router.use(authenticate, authorizeRoles(ADMIN));

router.post('/', validate(engineerValidator.createEngineerSchema), engineerController.createEngineer);
router.get('/', engineerController.getEngineers);
router.get('/availability', engineerController.getEngineersAvailability);
router.get('/:engineerId', engineerController.getEngineerById);
router.patch('/:engineerId', validate(engineerValidator.updateEngineerSchema), engineerController.updateEngineer);
router.patch('/:engineerId/status', validate(engineerValidator.updateEngineerSchema), engineerController.updateEngineer);
router.post('/:engineerId/reset-password', validate(engineerValidator.resetPasswordSchema), engineerController.resetPassword);
router.get('/:engineerId/jobs', engineerController.getEngineerJobs);
router.get('/:engineerId/activity', engineerController.getEngineerActivity);

module.exports = router;
