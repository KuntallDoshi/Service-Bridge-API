const { z } = require('zod');

const createEngineerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name is required'),
    mobile: z.string().min(10, 'Mobile is required'),
    email: z.string().email().optional().nullable(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    employeeCode: z.string().min(2, 'Employee code is required'),
    address: z.string().optional().nullable(),
    skillTags: z.union([z.string(), z.array(z.string())]).optional(),
    serviceArea: z.string().optional().nullable()
  })
});

const updateEngineerSchema = z.object({
  params: z.object({
    engineerId: z.string()
  }),
  body: z.object({
    name: z.string().optional(),
    mobile: z.string().optional(),
    email: z.string().email().optional().nullable(),
    address: z.string().optional().nullable(),
    skillTags: z.union([z.string(), z.array(z.string())]).optional(),
    serviceArea: z.string().optional().nullable(),
    currentStatus: z.enum(['AVAILABLE', 'ON_JOB', 'OFF_DUTY', 'INACTIVE']).optional()
  })
});

const resetPasswordSchema = z.object({
  params: z.object({
    engineerId: z.string()
  }),
  body: z.object({
    newPassword: z.string().min(6, 'New password must be at least 6 characters')
  })
});

module.exports = {
  createEngineerSchema,
  updateEngineerSchema,
  resetPasswordSchema
};
