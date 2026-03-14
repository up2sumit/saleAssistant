import { z } from 'zod';

export const createConversationSchema = z.object({
  customerName: z.string().min(1, 'Customer name is required').max(200),
  channel: z.enum(['MESSENGER', 'WHATSAPP', 'INSTAGRAM']),
  customerPhone: z.string().max(20).optional(),
  customerEmail: z.string().email().max(255).optional(),
  productId: z.string().uuid().optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1, 'Message cannot be empty').max(5000),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
