const { z } = require('zod');

const singleAssetObject = z.object({
  category: z.string().default('AC'),
  type: z.string().optional().nullable(),
  brand: z.string().optional().nullable(),
  capacity: z.string().optional().nullable(),
  modelNo: z.string().optional().nullable(),
  serialNo: z.string().optional().nullable(),
  installationDate: z.string().optional().nullable(),
  warrantyInfo: z.string().optional().nullable(),
  notes: z.string().optional().nullable()
});

const addAssetSchema = z.object({
  params: z.object({
    customerId: z.string()
  }),
  body: singleAssetObject
});

const bulkAssetSchema = z.object({
  params: z.object({
    customerId: z.string()
  }),
  body: z.object({
    assets: z.array(singleAssetObject).min(1, 'At least one asset is required')
  })
});

const updateAssetSchema = z.object({
  params: z.object({
    assetId: z.string()
  }),
  body: singleAssetObject.partial()
});

const createAmcPlanSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Plan name is required'),
    assetCategory: z.string().default('AC'),
    durationMonths: z.number().int().positive().default(12),
    serviceCount: z.number().int().positive().default(4),
    basePrice: z.number().nonnegative(),
    inclusions: z.union([z.string(), z.array(z.string())]).optional(),
    exclusions: z.union([z.string(), z.array(z.string())]).optional()
  })
});

const updateAmcPlanSchema = z.object({
  params: z.object({
    planId: z.string()
  }),
  body: z.object({
    name: z.string().min(2).optional(),
    assetCategory: z.string().optional(),
    durationMonths: z.number().int().positive().optional(),
    serviceCount: z.number().int().positive().optional(),
    basePrice: z.number().nonnegative().optional(),
    inclusions: z.union([z.string(), z.array(z.string())]).optional(),
    exclusions: z.union([z.string(), z.array(z.string())]).optional(),
    isActive: z.boolean().optional()
  })
});

module.exports = {
  addAssetSchema,
  bulkAssetSchema,
  updateAssetSchema,
  createAmcPlanSchema,
  updateAmcPlanSchema
};
