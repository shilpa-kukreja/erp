import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const createOrderSchema = z.object({
  body: z.object({
    partyId: objectId,
    godownId: objectId,
    notes: z.string().trim().max(500).optional(),
    items: z.array(z.object({
      productId: objectId,
      qty: z.number().positive(),
      // We allow passing price, but service will OVERRIDE it with the correct effective price
      unitPricePaise: z.number().int().min(0).optional(), 
    })).min(1, 'At least one item required'),
  }),
});

export const idParam = z.object({ params: z.object({ id: objectId }) });

export const listOrdersQuery = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    status: z.enum(['draft', 'confirmed', 'packed', 'dispatched', 'delivered', 'cancelled']).optional(),
    partyId: objectId.optional(),
    from: z.string().optional(),
    to: z.string().optional(),
  }),
});