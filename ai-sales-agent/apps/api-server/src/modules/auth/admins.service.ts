import bcrypt from 'bcryptjs';
import { prisma } from '../../database/prisma/client';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../../core/errors';
import { AuditService } from '../audit-logs/audit.service';
import { AuditAction, ActorType } from 'shared-types';
import type { PaginationParams } from '../../core/utils/pagination';
import type { CreateAdminInput, UpdateAdminInput } from './admins.routes';

const SALT_ROUNDS = 12;

export class AdminsService {
  /**
   * List all admin users (except passwords)
   */
  static async listAdmins(pagination: PaginationParams) {
    const [data, total] = await Promise.all([
      prisma.adminUser.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          active: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: pagination.limit,
        skip: pagination.skip,
      }),
      prisma.adminUser.count(),
    ]);
    return { data, total };
  }

  /**
   * Create a new admin user
   */
  static async createAdmin(data: CreateAdminInput, actorId: string) {
    const existing = await prisma.adminUser.findUnique({ where: { email: data.email } });
    if (existing) throw new BadRequestError('Email already in use');

    const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

    const admin = await prisma.adminUser.create({
      data: {
        email: data.email,
        password: hashedPassword,
        name: data.name,
        role: data.role || 'ADMIN',
      },
    });

    await AuditService.log({
      action: AuditAction.ADMIN_CREATED,
      actorType: ActorType.ADMIN,
      actorId,
      entityType: 'AdminUser',
      entityId: admin.id,
      metadata: { email: admin.email, role: admin.role },
    });

    const { password: _password, ...result } = admin;
    return result;
  }

  /**
   * Update an admin user (name, email, role)
   */
  static async updateAdmin(id: string, data: UpdateAdminInput, actorId: string) {
    const admin = await prisma.adminUser.findUnique({ where: { id } });
    if (!admin) throw new NotFoundError('Admin not found');

    if (data.email && data.email !== admin.email) {
      const existing = await prisma.adminUser.findUnique({ where: { email: data.email } });
      if (existing) throw new BadRequestError('Email already in use');
    }

    const updated = await prisma.adminUser.update({
      where: { id },
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
        active: data.active,
      },
    });

    await AuditService.log({
      action: AuditAction.ADMIN_UPDATED,
      actorType: ActorType.ADMIN,
      actorId,
      entityType: 'AdminUser',
      entityId: id,
      metadata: { changes: data },
    });

    const { password: _password2, ...result } = updated;
    return result;
  }

  /**
   * Reset an admin's password (manual reset by super-admin)
   */
  static async resetPassword(id: string, newPassword: string, actorId: string) {
    const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await prisma.adminUser.update({
      where: { id },
      data: { password: hashedPassword },
    });

    await AuditService.log({
      action: AuditAction.ADMIN_UPDATED,
      actorType: ActorType.ADMIN,
      actorId,
      entityType: 'AdminUser',
      entityId: id,
      metadata: { action: 'PASSWORD_RESET' },
    });
  }

  /**
   * Update own profile
   */
  static async updateProfile(id: string, data: { name?: string; email?: string }) {
    const admin = await prisma.adminUser.findUnique({ where: { id } });
    if (!admin) throw new NotFoundError('User not found');

    if (data.email && data.email !== admin.email) {
      const existing = await prisma.adminUser.findUnique({ where: { email: data.email } });
      if (existing) throw new BadRequestError('Email already in use');
    }

    return prisma.adminUser.update({
      where: { id },
      data: {
        name: data.name,
        email: data.email,
      },
      select: { id: true, email: true, name: true, role: true },
    });
  }

  /**
   * Change own password
   */
  static async changeOwnPassword(id: string, currentPwd: string, newPwd: string) {
    const admin = await prisma.adminUser.findUnique({ where: { id } });
    if (!admin) throw new NotFoundError('User not found');

    const isValid = await bcrypt.compare(currentPwd, admin.password);
    if (!isValid) throw new UnauthorizedError('Current password incorrect');

    const hashedPassword = await bcrypt.hash(newPwd, SALT_ROUNDS);
    await prisma.adminUser.update({
      where: { id },
      data: { password: hashedPassword },
    });
  }

  /**
   * Deactivate an admin
   */
  static async deactivateAdmin(id: string, actorId: string) {
    if (id === actorId) throw new BadRequestError('You cannot deactivate your own account');
    
    await prisma.adminUser.update({
      where: { id },
      data: { active: false },
    });

    await AuditService.log({
      action: AuditAction.ADMIN_DEACTIVATED,
      actorType: ActorType.ADMIN,
      actorId,
      entityType: 'AdminUser',
      entityId: id,
    });
  }
}
