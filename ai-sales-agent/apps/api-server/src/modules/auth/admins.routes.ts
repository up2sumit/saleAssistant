import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AdminsService } from './admins.service';
import { authGuard } from '../../core/middleware/auth.guard';
import { BadRequestError, ForbiddenError } from '../../core/errors';
import { getPagination, paginatedResponse } from '../../core/utils/pagination';

// ============================================
// SCHEMAS
// ============================================

const createAdminSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['ADMIN', 'SUPER_ADMIN']).default('ADMIN'),
});

const updateAdminSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email('Invalid email address').optional(),
  role: z.enum(['ADMIN', 'SUPER_ADMIN']).optional(),
  active: z.boolean().optional(),
});

const resetPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type UpdateAdminInput = z.infer<typeof updateAdminSchema>;

// ============================================
// HELPERS
// ============================================

const superAdminOnly = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'SUPER_ADMIN') {
    return next(new ForbiddenError('Super-admin access required'));
  }
  next();
};

// ============================================
// ROUTES
// ============================================

const adminsRouter: Router = Router();

// GET /api/admins — list all admins
adminsRouter.get('/', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pagination = getPagination(req);
    const { data, total } = await AdminsService.listAdmins(pagination);
    res.json(paginatedResponse(data, total, pagination));
  } catch (error) {
    next(error);
  }
});

// POST /api/admins — create new admin
adminsRouter.post('/', authGuard, superAdminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createAdminSchema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');

    const admin = await AdminsService.createAdmin(parsed.data, req.user!.userId);
    res.status(201).json({ success: true, data: admin });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admins/:id — update admin info (role/status)
adminsRouter.patch('/:id', authGuard, superAdminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateAdminSchema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');

    const admin = await AdminsService.updateAdmin(req.params.id, parsed.data, req.user!.userId);
    res.json({ success: true, data: admin });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admins/:id/reset-password — manual reset by super-admin
adminsRouter.patch('/:id/reset-password', authGuard, superAdminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');

    await AdminsService.resetPassword(req.params.id, parsed.data.password, req.user!.userId);
    res.json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admins/:id — deactivate admin
adminsRouter.delete('/:id', authGuard, superAdminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await AdminsService.deactivateAdmin(req.params.id, req.user!.userId);
    res.json({ success: true, message: 'Admin deactivated successfully' });
  } catch (error) {
    next(error);
  }
});

export { adminsRouter as adminsRoutes };
