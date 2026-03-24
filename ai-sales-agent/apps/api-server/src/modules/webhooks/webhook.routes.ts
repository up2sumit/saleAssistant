import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { ConversationService } from '../conversations/conversation.service';
import { z } from 'zod';
import { BadRequestError } from '../../core/errors';
import { env } from '../../config/env';
import { logger } from '../../core/logger';
import { authGuard } from '../../core/middleware/auth.guard';

const webhookRouter: Router = Router();

/**
 * Verifies Facebook's X-Hub-Signature-256 header.
 * Requires the raw body buffer (set by express.raw on this route in app.ts).
 * In dev/demo without FB_APP_SECRET configured, verification is skipped.
 */
function verifyFacebookSignature(req: Request): boolean {
  if (!env.FB_APP_SECRET) {
    // Skip verification when no secret is configured (dev / demo mode)
    return env.NODE_ENV !== 'production';
  }

  const signature = req.headers['x-hub-signature-256'] as string | undefined;
  if (!signature) return false;

  // Use the raw buffer if available (express.raw middleware), otherwise stringify
  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(JSON.stringify(req.body));

  const expected =
    'sha256=' +
    crypto.createHmac('sha256', env.FB_APP_SECRET).update(rawBody).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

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
      logger.info('FB webhook verified successfully');
      return res.status(200).send(challenge);
    } else {
      logger.warn('FB webhook verification failed: token mismatch');
      return res.sendStatus(403);
    }
  }
  res.sendStatus(400);
});

/**
 * FACEBOOK WEBHOOK EVENT (POST)
 * Receives incoming messages from Messenger.
 * Signature is verified before any processing.
 */
webhookRouter.post('/fb', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Verify signature first — reject anything that doesn't come from Facebook
    if (!verifyFacebookSignature(req)) {
      logger.warn('FB webhook: signature verification failed — request rejected');
      return res.sendStatus(403);
    }

    const body = req.body;

    if (body.object !== 'page') {
      return res.sendStatus(404);
    }

    logger.info('FB webhook event received');

    // Iterate over entries
    for (const entry of body.entry) {
      const webhookEvent = entry.messaging[0];
      const senderId = webhookEvent.sender.id;

      if (webhookEvent.message && webhookEvent.message.text) {
        const text = webhookEvent.message.text;
        // Log only a truncated PSID — never log the full identifier
        logger.info(`FB message received from PSID ${senderId.substring(0, 4)}***`);

        // 1. Process message via ConversationService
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
    logger.error('FB webhook processing error:', error);
    next(error);
  }
});

/**
 * MOCK FACEBOOK WEBHOOK
 * Simulation endpoint to trigger a customer message — requires authentication.
 * POST /api/webhooks/mock-fb
 */
webhookRouter.post('/mock-fb', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    logger.info('Mock webhook request received');

    const schema = z.object({
      customerName: z.string().default('Marketplace Customer'),
      customerId: z.string().optional(),
      message: z.string().min(1),
      productId: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid webhook data');
    }

    // 1. Find or create conversation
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
      },
    });
  } catch (error) {
    next(error);
  }
});

export { webhookRouter as webhookRoutes };
