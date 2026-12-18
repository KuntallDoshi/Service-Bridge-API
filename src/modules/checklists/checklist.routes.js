const express = require('express');
const router = express.Router();
const checklistController = require('./checklist.controller');
const checklistValidator = require('./checklist.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');
const authorizeRoles = require('../../middleware/role.middleware');
const { ADMIN, ENGINEER } = require('../../constants/roles');

router.use(authenticate);

router.post('/checklist-templates', authorizeRoles(ADMIN), validate(checklistValidator.createTemplateSchema), checklistController.createTemplate);
router.get('/checklist-templates', authorizeRoles(ADMIN, ENGINEER), checklistController.getTemplates);
router.get('/checklist-templates/:templateId', authorizeRoles(ADMIN, ENGINEER), checklistController.getTemplateById);
router.patch('/checklist-templates/:templateId', authorizeRoles(ADMIN), validate(checklistValidator.updateTemplateSchema), checklistController.updateTemplate);
router.patch('/checklist-templates/:templateId/status', authorizeRoles(ADMIN), validate(checklistValidator.updateTemplateSchema), checklistController.updateTemplate);

module.exports = router;
