const { z } = require('zod');

const generateSchedulesSchema = z.object({
  params: z.object({
    amcId: z.string()
  }),
  body: z.object({
    serviceCount: z.number().int().min(1).optional(),
    assetId: z.union([z.number(), z.string()]).optional().nullable()
  }).optional()
});

const createManualScheduleSchema = z.object({
  body: z.object({
    amcContractId: z.union([z.number(), z.string()]),
    customerAssetId: z.union([z.number(), z.string()]).optional().nullable(),
    dueDate: z.string().min(10, 'Due date YYYY-MM-DD required'),
    sequenceNo: z.number().int().default(1),
    windowStart: z.string().optional().nullable(),
    windowEnd: z.string().optional().nullable()
  })
});

const rescheduleSchema = z.object({
  params: z.object({
    scheduleId: z.string()
  }),
  body: z.object({
    dueDate: z.string().min(10, 'Due date YYYY-MM-DD required'),
    windowStart: z.string().optional().nullable(),
    windowEnd: z.string().optional().nullable(),
    reason: z.string().optional().nullable()
  })
});

const skipScheduleSchema = z.object({
  params: z.object({
    scheduleId: z.string()
  }),
  body: z.object({
    reason: z.string().min(2, 'Reason for skipping is required')
  })
});

const convertToJobSchema = z.object({
  params: z.object({
    scheduleId: z.string()
  }),
  body: z.object({
    priority: z.string().default('NORMAL'),
    preferredDate: z.string().optional().nullable(),
    complaint: z.string().optional().nullable()
  }).optional()
});

module.exports = {
  generateSchedulesSchema,
  createManualScheduleSchema,
  rescheduleSchema,
  skipScheduleSchema,
  convertToJobSchema
};
