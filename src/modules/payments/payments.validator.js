const { z } = require('zod');

const recordPaymentSchema = z.object({
  body: z.object({
    customerId: z.union([z.number(), z.string()]),
    amcContractId: z.union([z.number(), z.string()]).optional().nullable(),
    jobId: z.union([z.number(), z.string()]).optional().nullable(),
    invoiceNo: z.string().optional().nullable(),
    amount: z.number().positive('Payment amount must be greater than zero'),
    status: z.string().default('PAID'), // PENDING, PARTIAL, PAID, OVERDUE, REFUNDED, CANCELLED
    method: z.string().default('CASH'), // CASH, UPI, CARD, BANK_TRANSFER, ONLINE
    transactionRef: z.string().optional().nullable()
  })
});

const updatePaymentSchema = z.object({
  params: z.object({
    paymentId: z.string()
  }),
  body: z.object({
    method: z.string().optional(),
    transactionRef: z.string().optional().nullable(),
    status: z.string().optional(),
    invoiceNo: z.string().optional().nullable()
  })
});

module.exports = {
  recordPaymentSchema,
  updatePaymentSchema
};
