import { Router, Request, Response, NextFunction } from 'express';
import { NotificationService } from './notification.service';
import { authGuard } from '../../core/middleware/auth.guard';

const notificationRouter: Router = Router();
notificationRouter.use(authGuard);

notificationRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const result = await NotificationService.getAll(page, pageSize);
    res.json({ success: true, ...result });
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
