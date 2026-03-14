import { Router, Request, Response, NextFunction } from 'express';
import { CustomerService } from './customer.service';
import { authGuard } from '../../core/middleware/auth.guard';

const customerRouter: Router = Router();
customerRouter.use(authGuard);

customerRouter.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const customers = await CustomerService.getAll();
    res.json({ success: true, data: customers });
  } catch (error) { next(error); }
});

customerRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const customer = await CustomerService.getById(req.params.id);
    res.json({ success: true, data: customer });
  } catch (error) { next(error); }
});

export { customerRouter as customerRoutes };
