const { z } = require('zod');

const createCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    mobile: z.string().min(10, 'Mobile must be at least 10 digits'),
    email: z.string().email('Invalid email address').optional().nullable(),
    addressLine1: z.string().optional().nullable(),
    addressLine2: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    state: z.string().optional().nullable(),
    pincode: z.string().optional().nullable(),
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable(),
    notes: z.string().optional().nullable()
  })
});

const updateCustomerSchema = z.object({
  params: z.object({
    customerId: z.string()
  }),
  body: z.object({
    name: z.string().min(2).optional(),
    mobile: z.string().min(10).optional(),
    email: z.string().email().optional().nullable(),
    addressLine1: z.string().optional().nullable(),
    addressLine2: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    state: z.string().optional().nullable(),
    pincode: z.string().optional().nullable(),
    latitude: z.number().optional().nullable(),
    longitude: z.number().optional().nullable(),
    notes: z.string().optional().nullable()
  })
});

const toggleStatusSchema = z.object({
  params: z.object({
    customerId: z.string()
  }),
  body: z.object({
    isActive: z.boolean()
  })
});

module.exports = {
  createCustomerSchema,
  updateCustomerSchema,
  toggleStatusSchema
};
