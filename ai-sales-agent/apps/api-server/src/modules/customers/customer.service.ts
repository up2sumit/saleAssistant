import { prisma } from '../../database/prisma/client';
import { NotFoundError } from '../../core/errors';

export class CustomerService {
  static async getAll() {
    return prisma.customer.findMany({
      orderBy: { createdAt: 'desc' },
      include: { conversations: { select: { id: true, channel: true, status: true } } },
    });
  }

  static async getById(id: string) {
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        conversations: { orderBy: { updatedAt: 'desc' } },
        leads: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) throw new NotFoundError('Customer not found');
    return customer;
  }

  static async findOrCreate(params: {
    name: string;
    channel: string;
    phone?: string;
    email?: string;
  }) {
    // Try to find existing customer by email or phone first (more unique)
    if (params.email || params.phone) {
      const existingUnique = await prisma.customer.findFirst({
        where: {
          OR: [
            ...(params.email ? [{ email: params.email }] : []),
            ...(params.phone ? [{ phone: params.phone }] : []),
          ],
        },
      });
      if (existingUnique) return existingUnique;
    }

    // Fallback to name + channel for legacy/demo purposes
    const existingByName = await prisma.customer.findFirst({
      where: {
        name: params.name,
        sourceChannel: params.channel,
      },
    });

    if (existingByName) return existingByName;

    return prisma.customer.create({
      data: {
        name: params.name,
        sourceChannel: params.channel,
        phone: params.phone || null,
        email: params.email || null,
      },
    });
  }
}
