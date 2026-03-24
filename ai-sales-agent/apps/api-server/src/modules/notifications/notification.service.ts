import { NotificationType } from 'shared-types';
import { prisma } from '../../database/prisma/client';
import { logger } from '../../core/logger';

export class NotificationService {
  static async create(params: {
    type: NotificationType;
    title: string;
    message: string;
    metadata?: Record<string, unknown>;
  }) {
    const notification = await prisma.notification.create({
      data: {
        type: params.type,
        title: params.title,
        message: params.message,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      },
    });

    logger.info(`Notification created: [${params.type}] ${params.title}`);
    return notification;
  }

  static async getAll(page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.notification.count(),
    ]);

    return {
      data: notifications.map(n => ({
        ...n,
        metadata: n.metadata ? JSON.parse(n.metadata) : null,
      })),
      total,
      page,
      pageSize,
    };
  }

  static async getUnreadCount() {
    return prisma.notification.count({ where: { read: false } });
  }

  static async markAsRead(id: string) {
    return prisma.notification.update({
      where: { id },
      data: { read: true },
    });
  }

  static async markAllAsRead() {
    logger.info('Marking all notifications as read');
    return prisma.notification.updateMany({
      where: { read: false },
      data: { read: true },
    });
  }
}
