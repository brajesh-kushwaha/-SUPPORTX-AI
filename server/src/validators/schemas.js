import { z } from 'zod';

export const registerSchema = z.object({
  full_name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  phone: z.string().min(7).max(20).optional(),
  address: z.string().min(5).max(300).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const updateProfileSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  phone: z.string().min(7).max(20).optional(),
  address: z.string().min(5).max(300).optional(),
});

export const chatMessageSchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  message: z.string().min(1).max(2000),
  confirmAction: z
    .object({
      type: z.enum(['cancellation', 'return', 'refund', 'profile_update']),
      orderNumber: z.string().optional(),
      reason: z.string().optional(),
      confirmed: z.boolean(),
    })
    .optional(),
});

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Ticket subject must be at least 3 characters.').max(200),
  description: z.string().trim().min(5, 'Issue description must be at least 5 characters.').max(2000),
  category: z.string().trim().min(2).max(50).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  orderNumber: z.preprocess(
    (val) => {
      if (typeof val !== 'string') return val;
      const trimmed = val.trim();
      return trimmed === '' ? undefined : trimmed;
    },
    z.string().max(40).optional()
  ),
});

export const ticketReplySchema = z.object({
  message: z.string().min(1).max(2000),
  status: z.enum(['open', 'in_progress', 'escalated', 'pending_approval', 'resolved', 'closed']).optional(),
});

export const orderActionSchema = z.object({
  reason: z.string().min(3).max(500),
  confirmed: z.boolean().optional().default(false),
});

export const createOrderSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(10).default(1),
  shippingAddress: z.string().min(5).max(300),
  paymentMethod: z.enum(['UPI', 'Credit Card', 'Debit Card', 'Cash on Delivery']).default('UPI'),
  confirmed: z.boolean(),
});

export const reviewRequestSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  review_notes: z.string().max(500).optional(),
});

export const createProductSchema = z.object({
  sku: z.string().min(3).max(50),
  name: z.string().min(3).max(150),
  slug: z.string().min(3).max(150),
  category: z.string().min(2).max(50),
  brand: z.string().min(2).max(50),
  description: z.string().min(5).max(1000),
  price: z.number().nonnegative(),
  mrp: z.number().nonnegative().optional(),
  stock_quantity: z.number().int().nonnegative(),
  features: z.array(z.string()).optional(),
  specs: z.record(z.string()).optional(),
  image_url: z.string().url().optional(),
});

export const createFaqSchema = z.object({
  category: z.string().min(2).max(50),
  question: z.string().min(5).max(300),
  answer: z.string().min(5).max(2000),
  tags: z.array(z.string()).optional(),
});
