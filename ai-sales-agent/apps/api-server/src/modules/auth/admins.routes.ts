import { Router, Request, Response, NextFunction } from 'express';
import { AdminsService } from './admins.service';
import { authGuard } from '../../core/middleware/auth.guard';
import { UnauthorizedError, ForbiddenError } from '../../core/errors';

const adminsRouter: Router = Router();

// ============================================
// HELPERS
// ============================================

/**
 * Middleware to ensure only SUPER_ADMIN can access certain routes
 */
const superAdminOnly = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'SUPER_ADMIN') {
    return next(new ForbiddenError('Super-admin access required'));
  }
  next();
};

// ============================================
// ROUTES
// ============================================

// GET /api/admins — list all admins
adminsRouter.get('/', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const list = await AdminsService.listAdmins();
    res.json({ success: true, data: list });
  } catch (error) {
    next(error);
  }
});

// POST /api/admins — create new admin
adminsRouter.post('/', authGuard, superAdminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const admin = await AdminsService.createAdmin(req.body, req.user!.userId);
    res.json({ success: true, data: admin });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admins/:id — update admin info (role/status)
adminsRouter.patch('/:id', authGuard, superAdminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const admin = await AdminsService.updateAdmin(req.params.id, req.body, req.user!.userId);
    res.json({ success: true, data: admin });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admins/:id/reset-password — manual reset by super-admin
adminsRouter.patch('/:id/reset-password', authGuard, superAdminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await AdminsService.resetPassword(req.params.id, req.body.password, req.user!.userId);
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
