import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './analytics.controller';

export const analyticsRouter = Router();

analyticsRouter.use(requireAuth, requireRole('admin'));
analyticsRouter.get('/', controller.overview);
