const { z } = require('zod');

const registerAmcSchema = z.object({
  body: z.object({
    customer: z.object({
      customerId: z.union([z.number(), z.string()]).optional().nullable(),
      name: z.string().min(2),
      mobile: z.string().min(10),
      email: z.string().email().optional().nullable(),
      address: z.object({
        line1: z.string().optional().nullable(),
        line2: z.string().optional().nullable(),
        city: z.string().optional().nullable(),
        state: z.string().optional().nullable(),
        pincode: z.string().optional().nullable(),
        latitude: z.number().optional().nullable(),
        longitude: z.number().optional().nullable()
      }).optional().nullable()
    }),
    amc: z.object({
      planId: z.union([z.number(), z.string()]),
      startDate: z.string().min(10, 'Start date must be YYYY-MM-DD'),
      endDate: z.string().min(10, 'End date must be YYYY-MM-DD'),
      numberOfServices: z.number().int().min(1, 'Number of services must be at least 1'),
      amount: z.number().nonnegative(),
      paymentStatus: z.string().default('PENDING'),
      notes: z.string().optional().nullable()
    }),
    assets: z.array(
      z.object({
        assetId: z.union([z.number(), z.string()]).optional().nullable(),
        category: z.string().min(1, 'Appliance category is required').default('AC'),
        type: z.string().min(1, 'Appliance type is required'),
        brand: z.string().min(1, 'Appliance brand is required'),
        capacity: z.string().optional().nullable(),
        modelNo: z.string().optional().nullable(),
        serialNo: z.string().optional().nullable()
      })
    ).min(1, 'At least one asset is required for AMC contract'),
    generateSchedule: z.boolean().default(true)
  })
});

const updateAmcSchema = z.object({
  params: z.object({
    amcId: z.string()
  }),
  body: z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    serviceCount: z.number().int().optional(),
    amount: z.number().optional(),
    paymentStatus: z.string().optional(),
    contractStatus: z.string().optional(),
    notes: z.string().optional().nullable()
  })
});

const updateAmcStatusSchema = z.object({
  params: z.object({
    amcId: z.string()
  }),
  body: z.object({
    status: z.string(),
    reason: z.string().optional()
  })
});

module.exports = {
  registerAmcSchema,
  updateAmcSchema,
  updateAmcStatusSchema
};
