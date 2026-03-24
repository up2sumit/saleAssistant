import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { AuthService } from './auth.service';
import { AdminsService } from './admins.service';
import { loginSchema } from './auth.validator';
import { authGuard } from '../../core/middleware/auth.guard';
import { BadRequestError } from '../../core/errors';
import { AuditService } from '../audit-logs/audit.service';
import { AuditAction, ActorType } from 'shared-types';
import { tokenBlacklist } from '../../core/services/token-blacklist';
import rateLimit from 'express-rate-limit';
import { env } from '../../config/env';

const updateProfileSchema = z.object({
  name: z.string().min(1, 'Name cannot be empty').max(100).optional(),
  email: z.string().email('Invalid email address').optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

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

      // Revoke the token so it cannot be reused before natural expiry
      const token = req.cookies?.auth_token as string | undefined;
      if (token) {
        try {
          const decoded = jwt.decode(token) as { jti?: string; exp?: number } | null;
          if (decoded?.jti && decoded?.exp) {
            tokenBlacklist.revoke(decoded.jti, decoded.exp * 1000);
          }
        } catch {
          // If decode fails the cookie is already invalid — proceed with logout
        }
      }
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
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');
    }
    const admin = await AdminsService.updateProfile(req.user!.userId, parsed.data);
    res.json({ success: true, data: admin });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/auth/me/password — change own password
authRouter.patch('/me/password', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new BadRequestError(parsed.error.errors[0]?.message || 'Invalid input');
    }
    await AdminsService.changeOwnPassword(req.user!.userId, parsed.data.currentPassword, parsed.data.newPassword);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
});

export { authRouter as authRoutes };
