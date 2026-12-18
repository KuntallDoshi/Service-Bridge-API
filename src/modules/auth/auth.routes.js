const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const authValidator = require('./auth.validator');
const validate = require('../../middleware/validate.middleware');
const authenticate = require('../../middleware/auth.middleware');

router.post('/bootstrap-admin', validate(authValidator.bootstrapAdminSchema), authController.bootstrapAdmin);
router.post('/login', validate(authValidator.loginSchema), authController.login);
router.post('/refresh', validate(authValidator.refreshTokenSchema), authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.post('/change-password', authenticate, validate(authValidator.changePasswordSchema), authController.changePassword);
router.post('/forgot-password', validate(authValidator.forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(authValidator.resetPasswordSchema), authController.resetPassword);

module.exports = router;
