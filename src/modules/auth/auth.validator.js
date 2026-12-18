const { z } = require('zod');

const loginSchema = z.object({
  body: z.object({
    username: z.string().min(1, 'Email or mobile number is required'), // email or mobile
    password: z.string().min(1, 'Password is required')
  })
});

const bootstrapAdminSchema = z.object({
  body: z.object({
    setupKey: z.string().min(1, 'Setup key is required').optional(),
    name: z.string().min(2).default('System Admin'),
    mobile: z.string().min(10, 'Mobile must be at least 10 digits'),
    email: z.string().email('A valid email is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    organizationId: z.union([z.number(), z.string()]).optional().default(1)
  })
});

const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required')
  })
});

const changePasswordSchema = z.object({
  body: z.object({
    oldPassword: z.string().min(1, 'Old password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters long')
  })
});

const forgotPasswordSchema = z.object({
  body: z.object({
    username: z.string().min(1, 'Email or mobile number is required')
  })
});

const resetPasswordSchema = z.object({
  body: z.object({
    resetToken: z.string().min(1, 'Reset token is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters long')
  })
});

module.exports = {
  bootstrapAdminSchema,
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema
};
