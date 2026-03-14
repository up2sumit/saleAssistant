import { Router, Request, Response, NextFunction } from 'express';
import { EscalationService } from './escalation.service';
import { authGuard } from '../../core/middleware/auth.guard';
import { BadRequestError } from '../../core/errors';
import { z } from 'zod';

const escalationRouter: Router = Router();
escalationRouter.use(authGuard);

escalationRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = { status: req.query.status as string | undefined };
    const escalations = await EscalationService.getAll(filters);
    res.json({ success: true, data: escalations });
  } catch (error) { next(error); }
});

escalationRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const escalation = await EscalationService.getById(req.params.id);
    res.json({ success: true, data: escalation });
  } catch (error) { next(error); }
});

escalationRouter.patch('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({ status: z.enum(['PENDING', 'REVIEWED', 'RESOLVED']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError('Invalid status');

    const escalation = await EscalationService.updateStatus(req.params.id, parsed.data.status);
    res.json({ success: true, data: escalation });
  } catch (error) { next(error); }
});

export { escalationRouter as escalationRoutes };
