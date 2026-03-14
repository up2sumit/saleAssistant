import { prisma } from '../../database/prisma/client';
import { NotFoundError } from '../../core/errors';

export class EscalationService {
  static async getAll(filters?: { status?: string }) {
    const where = filters?.status ? { status: filters.status } : {};
    return prisma.escalation.findMany({
      where,
      include: { customer: true, product: true, conversation: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getById(id: string) {
    const escalation = await prisma.escalation.findUnique({
      where: { id },
      include: { customer: true, product: true, conversation: true },
    });
    if (!escalation) throw new NotFoundError('Escalation not found');
    return escalation;
  }

  static async updateStatus(id: string, status: string) {
    const existing = await prisma.escalation.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Escalation not found');

    return prisma.escalation.update({
      where: { id },
      data: { status },
      include: { customer: true, product: true },
    });
  }
}
