import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../../database/prisma/client';
import { authGuard } from '../../core/middleware/auth.guard';

const auditLogRouter: Router = Router();
auditLogRouter.use(authGuard);

auditLogRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 30;
    const skip = (page - 1) * pageSize;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.auditLog.count(),
    ]);

    res.json({
      success: true,
      data: logs.map(l => ({
        ...l,
        metadata: l.metadata ? JSON.parse(l.metadata) : null,
      })),
      total,
      page,
      pageSize,
    });
  } catch (error) { next(error); }
});

export { auditLogRouter as auditLogRoutes };
