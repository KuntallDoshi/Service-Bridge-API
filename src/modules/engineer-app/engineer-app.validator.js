const { z } = require('zod');

const startJobSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable()
  }).optional()
});

const saveChecklistSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    checklistTemplateId: z.union([z.number(), z.string()]).optional().nullable(),
    answers: z.array(
      z.object({
        id: z.union([z.number(), z.string()]),
        label: z.string().optional(),
        value: z.any()
      })
    ).min(1, 'Checklist answers array required')
  })
});

const addRemarksSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    problem: z.string().optional().nullable(),
    diagnosis: z.string().optional().nullable(),
    actionTaken: z.string().optional().nullable(),
    remark: z.string().optional().nullable()
  })
});

const addPartUsedSchema = z.object({
  params: z.object({
    jobId: z.string()
  }),
  body: z.object({
    partId: z.union([z.number(), z.string()]).optional().nullable(),
    partName: z.string().min(1, 'Part name is required'),
    quantity: z.number().int().positive().default(1),
    unitPrice: z.number().nonnegative().default(0),
    chargeable: z.boolean().default(true)
  })
});

const updateBillingSchema = z.object({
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

module.exports = {
  startJobSchema,
  saveChecklistSchema,
  addRemarksSchema,
  addPartUsedSchema,
  updateBillingSchema
};
