import { Router, Request, Response, NextFunction } from 'express';
import { LeadService } from './lead.service';
import { authGuard } from '../../core/middleware/auth.guard';
import { BadRequestError } from '../../core/errors';
import { getPagination, paginatedResponse } from '../../core/utils/pagination';
import { z } from 'zod';

const leadRouter: Router = Router();
leadRouter.use(authGuard);

leadRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = { status: req.query.status as string | undefined };
    const pagination = getPagination(req);
    const [data, total] = await LeadService.getAll(filters, { skip: pagination.skip, take: pagination.limit });
    res.json(paginatedResponse(data, total, pagination));
  } catch (error) { next(error); }
});

leadRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const lead = await LeadService.getById(req.params.id);
    res.json({ success: true, data: lead });
  } catch (error) { next(error); }
});

leadRouter.patch('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = z.object({
      status: z.enum(['NEW', 'QUALIFIED', 'DEAL_AGREED', 'OWNER_PENDING', 'CLOSED', 'REJECTED']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError('Invalid status');

    const lead = await LeadService.updateStatus(req.params.id, parsed.data.status, req.user!.userId);
    res.json({ success: true, data: lead });
  } catch (error) { next(error); }
});

export { leadRouter as leadRoutes };
