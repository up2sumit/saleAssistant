import { prisma } from '../../database/prisma/client';
import { AuditAction, ActorType } from 'shared-types';

export class AuditService {
  static async log(params: {
    action: AuditAction;
    actorType: ActorType;
    actorId?: string;
    entityType: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
  }) {
    await prisma.auditLog.create({
      data: {
        action: params.action,
        actorType: params.actorType,
        actorId: params.actorId || null,
        entityType: params.entityType,
        entityId: params.entityId || null,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });
  }
}
