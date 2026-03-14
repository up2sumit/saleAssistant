import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { AdminsService } from './admins.service';
import { loginSchema } from './auth.validator';
import { authGuard } from '../../core/middleware/auth.guard';
import { BadRequestError } from '../../core/errors';
import { AuditService } from '../audit-logs/audit.service';
import { AuditAction, ActorType } from 'shared-types';
import rateLimit from 'express-rate-limit';
import { env } from '../../config/env';

const authRouter: Router = Router();

// Strict rate limit for login endpoint to prevent brute force
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: env.AUTH_RATE_LIMIT_MAX,
  message: { success: false, error: 'Too many login attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/login
authRouter.post('/login', loginLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');
    }

    const { token, admin } = await AuthService.login(parsed.data.email, parsed.data.password);

    res.cookie('auth_token', token, AuthService.getCookieOptions());

    res.json({
      success: true,
      data: admin,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/logout
authRouter.post('/logout', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.user) {
      await AuditService.log({
        action: AuditAction.ADMIN_LOGOUT,
        actorType: ActorType.ADMIN,
        actorId: req.user.userId,
        entityType: 'AdminUser',
        entityId: req.user.userId,
      });
    }

    res.clearCookie('auth_token', AuthService.getCookieOptions());
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me
authRouter.get('/me', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const admin = await AuthService.getMe(req.user!.userId);
    res.json({ success: true, data: admin });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/auth/me — update own profile
authRouter.patch('/me', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const admin = await AdminsService.updateProfile(req.user!.userId, req.body);
    res.json({ success: true, data: admin });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/auth/me/password — change own password
authRouter.patch('/me/password', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await AdminsService.changeOwnPassword(req.user!.userId, req.body.currentPassword, req.body.newPassword);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
});

export { authRouter as authRoutes };
