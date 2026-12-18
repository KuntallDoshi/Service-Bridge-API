const { z } = require('zod');

const createJobSchema = z.object({
  body: z.object({
    customerId: z.union([z.number(), z.string()]),
    assetId: z.union([z.number(), z.string()]),
    amcContractId: z.union([z.number(), z.string()]).optional().nullable(),
    scheduleId: z.union([z.number(), z.string()]).optional().nullable(),
    type: z.string().default('AMC_SERVICE'), // AMC_SERVICE, COMPLAINT, REPAIR, INSTALLATION, INSPECTION, OTHER
    priority: z.string().default('NORMAL'), // LOW, NORMAL, HIGH, URGENT
    complaint: z.string().min(3, 'Work description is required'),
    preferredDate: z.string().min(10, 'Preferred date is required'),
    coverageType: z.enum(['AMC', 'NON_AMC']).default('NON_AMC'),
    serviceCharge: z.number().nonnegative().default(0),
    discountAmount: z.number().nonnegative().default(0),
    paidAmount: z.number().nonnegative().default(0),
    paymentMethod: z.string().optional().nullable(),
    billingNotes: z.string().optional().nullable()
  })
});

const updateJobSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    priority: z.string().optional(),
    preferredDate: z.string().optional().nullable(),
    complaint: z.string().optional().nullable(),
    type: z.string().optional()
  })
});

const updateJobStatusSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    status: z.string(), // CREATED, ASSIGNED, ACCEPTED, EN_ROUTE, IN_PROGRESS, ON_HOLD, COMPLETED, CANCELLED, REOPENED
    reason: z.string().optional().nullable()
  })
});

const updateJobBillingSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    serviceCharge: z.number().nonnegative(),
    discountAmount: z.number().nonnegative().default(0),
    paidAmount: z.number().nonnegative().default(0),
    paymentMethod: z.string().optional().nullable(),
    billingNotes: z.string().optional().nullable()
  })
});

const assignEngineerSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    engineerId: z.union([z.number(), z.string()]),
    visitDate: z.string().optional().nullable()
  })
});

const reassignEngineerSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    engineerId: z.union([z.number(), z.string()]),
    reason: z.string().optional().nullable()
  })
});

const unassignEngineerSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    reason: z.string().optional().nullable()
  }).optional()
});

module.exports = {
  createJobSchema,
  updateJobSchema,
  updateJobStatusSchema,
  updateJobBillingSchema,
  assignEngineerSchema,
  reassignEngineerSchema,
  unassignEngineerSchema
};
