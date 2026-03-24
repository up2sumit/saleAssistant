import { Router, Request, Response, NextFunction } from 'express';
import { CustomerService } from './customer.service';
import { authGuard } from '../../core/middleware/auth.guard';
import { getPagination, paginatedResponse } from '../../core/utils/pagination';

const customerRouter: Router = Router();
customerRouter.use(authGuard);

customerRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pagination = getPagination(req);
    const { data, total } = await CustomerService.getAll(pagination);
    res.json(paginatedResponse(data, total, pagination));
  } catch (error) { next(error); }
});

customerRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customer = await CustomerService.getById(req.params.id);
    res.json({ success: true, data: customer });
  } catch (error) { next(error); }
});

export { customerRouter as customerRoutes };
