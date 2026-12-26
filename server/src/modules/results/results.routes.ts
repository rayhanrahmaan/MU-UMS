import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './results.controller';

export const resultsRouter = Router();

resultsRouter.use(requireAuth);
// Works on the signed-in student. There is no student ID to change in the request.
resultsRouter.get('/summary', requireRole('student'), controller.summary);
