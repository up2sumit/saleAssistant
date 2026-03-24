import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../../database/prisma/client';
import { authGuard } from '../../core/middleware/auth.guard';
import { getPagination, paginatedResponse } from '../../core/utils/pagination';

const auditLogRouter: Router = Router();
auditLogRouter.use(authGuard);

auditLogRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pagination = getPagination(req);

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      prisma.auditLog.count(),
    ]);

    const data = logs.map(l => ({
      ...l,
      metadata: l.metadata ? JSON.parse(l.metadata) : null,
    }));

    res.json(paginatedResponse(data, total, pagination));
  } catch (error) { next(error); }
});

export { auditLogRouter as auditLogRoutes };
