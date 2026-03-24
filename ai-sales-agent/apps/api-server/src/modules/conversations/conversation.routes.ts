import { Router, Request, Response, NextFunction } from 'express';
import { ConversationService } from './conversation.service';
import { createConversationSchema, sendMessageSchema } from './conversation.validator';
import { authGuard } from '../../core/middleware/auth.guard';
import { BadRequestError } from '../../core/errors';
import { getPagination, paginatedResponse } from '../../core/utils/pagination';
import { z } from 'zod';

const conversationRouter: Router = Router();
conversationRouter.use(authGuard);

// GET /api/conversations
conversationRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = {
      channel: req.query.channel as string | undefined,
      status: req.query.status as string | undefined,
    };
    const pagination = getPagination(req);
    const [data, total] = await ConversationService.getAll(filters, { skip: pagination.skip, take: pagination.limit });
    res.json(paginatedResponse(data, total, pagination));
  } catch (error) { next(error); }
});

// POST /api/conversations
conversationRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createConversationSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');
    }
    const conversation = await ConversationService.create(parsed.data);
    res.status(201).json({ success: true, data: conversation });
  } catch (error) { next(error); }
});

// GET /api/conversations/:id
conversationRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const conversation = await ConversationService.getById(req.params.id);
    res.json({ success: true, data: conversation });
  } catch (error) { next(error); }
});

// POST /api/conversations/:id/messages
conversationRouter.post('/:id/messages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');
    }
    const result = await ConversationService.sendMessage(req.params.id, parsed.data.content);
    res.json({ success: true, data: result });
  } catch (error) { next(error); }
});

// GET /api/conversations/:id/messages
conversationRouter.get('/:id/messages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const messages = await ConversationService.getMessages(req.params.id);
    res.json({ success: true, data: messages });
  } catch (error) { next(error); }
});

// PATCH /api/conversations/:id/status
conversationRouter.patch('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      status: z.enum([
        'NEW_INQUIRY', 'PRODUCT_DISCUSSION', 'NEGOTIATION_IN_PROGRESS',
        'AWAITING_CUSTOMER_DETAILS', 'DEAL_AGREED', 'ESCALATED', 'CLOSED'
      ]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError('Invalid status');

    const conversation = await ConversationService.updateStatus(req.params.id, parsed.data.status as any);
    res.json({ success: true, data: conversation });
  } catch (error) { next(error); }
});

// PATCH /api/conversations/:id/product
conversationRouter.patch('/:id/product', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({ productId: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError('Product ID required');

    const conversation = await ConversationService.setProduct(req.params.id, parsed.data.productId);
    res.json({ success: true, data: conversation });
  } catch (error) { next(error); }
});

export { conversationRouter as conversationRoutes };
