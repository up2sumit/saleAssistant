import { Router, Request, Response, NextFunction } from 'express';
import { ProductService } from './product.service';
import { createProductSchema, updateProductSchema } from './product.validator';
import { authGuard } from '../../core/middleware/auth.guard';
import { BadRequestError } from '../../core/errors';
import { getPagination, paginatedResponse } from '../../core/utils/pagination';

const productRouter: Router = Router();

// All product routes require authentication
productRouter.use(authGuard);

// GET /api/products
productRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as string | undefined;
    const pagination = getPagination(req);
    const [data, total] = await ProductService.getAll(status, { skip: pagination.skip, take: pagination.limit });
    res.json(paginatedResponse(data, total, pagination));
  } catch (error) { next(error); }
});

// GET /api/products/:id
productRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await ProductService.getById(req.params.id);
    res.json({ success: true, data: product });
  } catch (error) { next(error); }
});

// POST /api/products
productRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createProductSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');
    }
    const product = await ProductService.create(parsed.data, req.user!.userId);
    res.status(201).json({ success: true, data: product });
  } catch (error) { next(error); }
});

// PATCH /api/products/:id
productRouter.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateProductSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');
    }
    const product = await ProductService.update(req.params.id, parsed.data, req.user!.userId);
    res.json({ success: true, data: product });
  } catch (error) { next(error); }
});

// DELETE /api/products/:id (soft delete / deactivate)
productRouter.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await ProductService.deactivate(req.params.id, req.user!.userId);
    res.json({ success: true, data: product });
  } catch (error) { next(error); }
});

export { productRouter as productRoutes };
