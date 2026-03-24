import { prisma } from '../../database/prisma/client';
import { NotFoundError } from '../../core/errors';
import { AuditService } from '../audit-logs/audit.service';
import { AuditAction, ActorType } from 'shared-types';

export class LeadService {
  static async getAll(
    filters?: { status?: string },
    pagination?: { skip: number; take: number },
  ): Promise<[Awaited<ReturnType<typeof prisma.lead.findMany>>, number]> {
    const where = filters?.status ? { status: filters.status } : {};
    const [data, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        include: { customer: true, product: true, conversation: true },
        orderBy: { createdAt: 'desc' },
        skip: pagination?.skip,
        take: pagination?.take,
      }),
      prisma.lead.count({ where }),
    ]);
    return [data, total];
  }

  static async getById(id: string) {
    const lead = await prisma.lead.findUnique({
      where: { id },
      include: { customer: true, product: true, conversation: true },
    });
    if (!lead) throw new NotFoundError('Lead not found');
    return lead;
  }

  static async updateStatus(id: string, status: string, adminId: string) {
    const lead = await prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new NotFoundError('Lead not found');

    const updated = await prisma.lead.update({
      where: { id },
      data: { status },
      include: { customer: true, product: true },
    });

    await AuditService.log({
      action: AuditAction.LEAD_STATUS_UPDATED,
      actorType: ActorType.ADMIN,
      actorId: adminId,
      entityType: 'Lead',
      entityId: id,
      metadata: { previousStatus: lead.status, newStatus: status },
    });

    return updated;
  }
}
