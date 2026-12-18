const { z } = require('zod');

const createTemplateSchema = z.object({
  body: z.object({
    title: z.string().min(2, 'Template title is required'),
    jobType: z.string().default('AMC_SERVICE'),
    assetCategory: z.string().default('AC'),
    items: z.array(
      z.object({
        id: z.union([z.number(), z.string()]),
        label: z.string().min(1),
        type: z.string().default('BOOLEAN'), // BOOLEAN, TEXT, NUMBER, SELECT
        required: z.boolean().default(true),
        options: z.array(z.string()).optional(),
        unit: z.string().optional()
      })
    ).min(1, 'At least one checklist item is required')
  })
});

const updateTemplateSchema = z.object({
  params: z.object({
    templateId: z.string()
  }),
  body: z.object({
    title: z.string().optional(),
    jobType: z.string().optional(),
    assetCategory: z.string().optional(),
    items: z.array(z.any()).optional(),
    isActive: z.boolean().optional()
  })
});

module.exports = {
  createTemplateSchema,
  updateTemplateSchema
};
