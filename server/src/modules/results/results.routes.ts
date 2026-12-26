import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './results.controller';

export const resultsRouter = Router();

resultsRouter.use(requireAuth);
// Works on the signed-in student. There is no student ID to change in the request.
resultsRouter.get('/summary', requireRole('student'), controller.summary);
resultsRouter.get('/mine', requireRole('student'), controller.listOwn);

// A teacher reaches only the own sections. The service checks each one.
resultsRouter.get('/sections', requireRole('teacher', 'admin'), controller.listSections);
resultsRouter.get('/sections/:id', requireRole('teacher', 'admin'), controller.getMarksheet);
resultsRouter.get('/sections/:id/changes', requireRole('teacher', 'admin'), controller.listChanges);
resultsRouter.put('/sections/:id/marks', requireRole('teacher'), controller.saveMarks);
// The teacher submits. The admin approves, publishes and reopens.
resultsRouter.post('/sections/:id/:action', requireRole('teacher', 'admin'), controller.changeStatus);
