import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const createPaymentSchema = z.object({
  body: z.object({
    partyId: objectId,
    amountPaise: z.number().int().positive(),
    mode: z.enum(['cash', 'upi', 'bank', 'cheque', 'card']),
    referenceNo: z.string().trim().max(50).optional(),
    paidAt: z.string().refine((s) => !isNaN(Date.parse(s)), 'Invalid date'),
    notes: z.string().trim().max(500).optional(),
    allocations: z.array(z.object({
      invoiceId: objectId,
      amountPaise: z.number().int().positive(),
    })).optional(),
  }),
});

export const listPaymentsQuery = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    partyId: objectId.optional(),
  }),
});