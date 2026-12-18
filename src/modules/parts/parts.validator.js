const { z } = require('zod');

const createPartSchema = z.object({
  body: z.object({
    sku: z.string().min(2, 'SKU is required'),
    name: z.string().min(2, 'Part name is required'),
    unitPrice: z.number().nonnegative(),
    stockQuantity: z.number().int().default(0),
    reorderThreshold: z.number().int().default(5)
  })
});

const updatePartSchema = z.object({
  params: z.object({
    partId: z.string()
  }),
  body: z.object({
    name: z.string().optional(),
    unitPrice: z.number().nonnegative().optional(),
    stockQuantity: z.number().int().optional(),
    reorderThreshold: z.number().int().optional(),
    isActive: z.boolean().optional()
  })
});

const inventoryAdjustmentSchema = z.object({
  body: z.object({
    partId: z.union([z.number(), z.string()]),
    adjustmentType: z.enum(['IN', 'OUT']),
    quantity: z.number().int().positive('Quantity must be positive'),
    reason: z.string().min(2, 'Reason for adjustment is required')
  })
});

module.exports = {
  createPartSchema,
  updatePartSchema,
  inventoryAdjustmentSchema
};
