import { Router, Request, Response, NextFunction } from 'express';
import { ConversationService } from '../conversations/conversation.service';
import { z } from 'zod';
import { BadRequestError } from '../../core/errors';
import { env } from '../../config/env';

const webhookRouter: Router = Router();

/**
 * FACEBOOK WEBHOOK VERIFICATION (GET)
 * Meta calls this to verify the server
 */
webhookRouter.get('/fb', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === env.FB_VERIFY_TOKEN) {
      console.log('✅ FB Webhook Verified');
      return res.status(200).send(challenge);
    } else {
      console.warn('❌ FB Webhook Verification Failed: Token mismatch');
      return res.sendStatus(403);
    }
  }
  res.sendStatus(400);
});

/**
 * FACEBOOK WEBHOOK EVENT (POST)
 * Receives incoming messages from Messenger
 */
webhookRouter.post('/fb', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = req;

    if (body.object !== 'page') {
      return res.sendStatus(404);
    }

    console.log('📬 FB WEBHOOK EVENT RECEIVED');

    // Iterate over entries
    for (const entry of body.entry) {
      const webhookEvent = entry.messaging[0];
      const senderId = webhookEvent.sender.id;

      if (webhookEvent.message && webhookEvent.message.text) {
        const text = webhookEvent.message.text;
        console.log(`💬 Message from ${senderId}: ${text}`);

        // 1. Process message via ConversationService
        // We use PSID as the unique identifier
        const conversation = await ConversationService.create({
          customerName: `FB User ${senderId.substring(0, 4)}`,
          channel: 'MESSENGER',
          customerEmail: `${senderId}@fb.messenger`, // Store PSID in email field for tracking
        });

        const result = await ConversationService.sendMessage(conversation.id, text);

        // 2. Send AI reply back to Facebook
        const { FacebookService } = await import('./facebook.service');
        await FacebookService.sendTextMessage(senderId, result.aiMessage.content);
      }
    }

    res.status(200).send('EVENT_RECEIVED');
  } catch (error) {
    console.error('❌ Error handling FB webhook:', error);
    next(error);
  }
});

/**
 * MOCK FACEBOOK WEBHOOK
 * Simulation endpoint to trigger a customer message
 * POST /api/webhooks/mock-fb
 */
webhookRouter.post('/mock-fb', async (req: Request, res: Response, next: NextFunction) => {
  try {
    console.log('📬 NEW MOCK WEBHOOK REQUEST:', JSON.stringify(req.body, null, 2));
    
    const schema = z.object({
      customerName: z.string().default('Marketplace Customer'),
      customerId: z.string().optional(), // External ID simulation
      message: z.string().min(1),
      productId: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid webhook data');
    }

    // 1. Find or create conversation
    // We use "FACEBOOK" as the hardcoded channel for this mock
    const conversation = await ConversationService.create({
      customerName: `${parsed.data.customerName} (${parsed.data.customerId?.substring(0, 4)})`,
      channel: 'MESSENGER',
      productId: parsed.data.productId,
      customerEmail: parsed.data.customerId ? `${parsed.data.customerId}@mock.fb` : undefined,
    });

    // 2. Process message through the agent
    const result = await ConversationService.sendMessage(conversation.id, parsed.data.message);

    res.json({
      success: true,
      data: {
        conversationId: conversation.id,
        reply: result.aiMessage.content,
        decision: result.decision,
      }
    });
  } catch (error) {
    next(error);
  }
});

export { webhookRouter as webhookRoutes };
