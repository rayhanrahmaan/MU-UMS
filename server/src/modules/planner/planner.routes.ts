import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './planner.controller';

export const plannerRouter = Router();

// Read only. A plan stays in the browser and is never saved.
plannerRouter.get('/', requireAuth, requireRole('student'), controller.get);
