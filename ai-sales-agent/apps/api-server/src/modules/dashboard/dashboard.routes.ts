import { Router, Request, Response, NextFunction } from 'express';
import { DashboardService } from './dashboard.service';
import { authGuard } from '../../core/middleware/auth.guard';

const dashboardRouter: Router = Router();
dashboardRouter.use(authGuard);

dashboardRouter.get('/summary', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await DashboardService.getSummary();
    res.json({ success: true, data: summary });
  } catch (error) { next(error); }
});

dashboardRouter.get('/recent-activity', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const activity = await DashboardService.getRecentActivity();
    res.json({ success: true, data: activity });
  } catch (error) { next(error); }
});

export { dashboardRouter as dashboardRoutes };
