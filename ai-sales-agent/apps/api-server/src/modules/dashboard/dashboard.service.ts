import { prisma } from '../../database/prisma/client';

export class DashboardService {
  static async getSummary() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [chatsToday, dealsToday, escalationsToday, pendingFollowUp, totalActiveLeads] =
      await Promise.all([
        prisma.conversation.count({ where: { createdAt: { gte: today } } }),
        prisma.lead.count({
          where: { status: 'DEAL_AGREED', createdAt: { gte: today } },
        }),
        prisma.escalation.count({ where: { createdAt: { gte: today } } }),
        prisma.lead.count({ where: { status: { in: ['NEW', 'QUALIFIED', 'OWNER_PENDING'] } } }),
        prisma.lead.count({
          where: { status: { notIn: ['CLOSED', 'REJECTED'] } },
        }),
      ]);

    return { chatsToday, dealsToday, escalationsToday, pendingFollowUp, totalActiveLeads };
  }

  static async getRecentActivity() {
    const [recentConversations, recentLeads, recentEscalations] = await Promise.all([
      prisma.conversation.findMany({
        take: 5,
        orderBy: { updatedAt: 'desc' },
        include: { customer: true, product: true },
      }),
      prisma.lead.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { customer: true, product: true },
      }),
      prisma.escalation.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { customer: true, product: true },
      }),
    ]);

    return { recentConversations, recentLeads, recentEscalations };
  }
}
