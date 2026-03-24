import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../../database/prisma/client';
import { env } from '../../config/env';
import { UnauthorizedError, NotFoundError } from '../../core/errors';
import { AuditService } from '../audit-logs/audit.service';
import { AuditAction, ActorType } from 'shared-types';
import { AuthPayload } from '../../core/middleware/auth.guard';

const SALT_ROUNDS = 12;
const TOKEN_EXPIRY = '24h';

export class AuthService {
  static async login(email: string, password: string) {
    const admin = await prisma.adminUser.findUnique({ where: { email } });

    if (!admin || !admin.active) {
      // Use a generic message to avoid user enumeration attacks
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValidPassword = await bcrypt.compare(password, admin.password);
    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const payload: AuthPayload = {
      userId: admin.id,
      email: admin.email,
      role: admin.role,
    };

    const token = jwt.sign(payload, env.JWT_SECRET, {
      jwtid: crypto.randomUUID(),
      expiresIn: TOKEN_EXPIRY,
      issuer: 'ai-sales-agent',
      audience: 'admin-web',
    });

    await AuditService.log({
      action: AuditAction.ADMIN_LOGIN,
      actorType: ActorType.ADMIN,
      actorId: admin.id,
      entityType: 'AdminUser',
      entityId: admin.id,
      metadata: { email: admin.email },
    });

    return {
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    };
  }

  static async getMe(userId: string) {
    const admin = await prisma.adminUser.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!admin) {
      throw new NotFoundError('User not found');
    }

    return admin;
  }

  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  static getCookieOptions() {
    return {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict' as const,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      path: '/',
    };
  }
}
