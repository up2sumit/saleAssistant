import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { UnauthorizedError } from '../errors';
import { tokenBlacklist } from '../services/token-blacklist';

export interface AuthPayload {
  userId: string;
  email: string;
  role: string;
  jti?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function authGuard(req: Request, _res: Response, next: NextFunction): void {
  try {
    const token = req.cookies?.auth_token;

    if (!token) {
      throw new UnauthorizedError('Authentication required');
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;

    if (!decoded.userId || !decoded.email) {
      throw new UnauthorizedError('Invalid token payload');
    }

    if (decoded.jti && tokenBlacklist.isRevoked(decoded.jti)) {
      throw new UnauthorizedError('Token has been revoked');
    }

    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      next(error);
    } else {
      next(new UnauthorizedError('Invalid or expired token'));
    }
  }
}

export function roleGuard(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new UnauthorizedError('Insufficient permissions'));
    }
    next();
  };
}
