import { Router, Request, Response, NextFunction } from 'express';
import { NotificationService } from './notification.service';
import { authGuard } from '../../core/middleware/auth.guard';
import { getPagination, paginatedResponse } from '../../core/utils/pagination';

const notificationRouter: Router = Router();
notificationRouter.use(authGuard);

notificationRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pagination = getPagination(req);
    const result = await NotificationService.getAll(pagination.page, pagination.limit);
    res.json(paginatedResponse(result.data, result.total, pagination));
  } catch (error) { next(error); }
});

notificationRouter.get('/unread-count', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const count = await NotificationService.getUnreadCount();
    res.json({ success: true, data: { count } });
  } catch (error) { next(error); }
});

notificationRouter.patch('/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const notification = await NotificationService.markAsRead(req.params.id);
    res.json({ success: true, data: notification });
  } catch (error) { next(error); }
});

notificationRouter.patch('/read-all', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await NotificationService.markAllAsRead();
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) { next(error); }
});

export { notificationRouter as notificationRoutes };
