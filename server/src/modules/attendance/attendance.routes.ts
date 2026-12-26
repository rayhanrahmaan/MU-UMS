import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { scanLimiter } from '../../middleware/rateLimit';
import * as controller from './attendance.controller';

export const attendanceRouter = Router();
const teacher = requireRole('teacher');

attendanceRouter.use(requireAuth);
attendanceRouter.post('/scan', requireRole('student'), scanLimiter, controller.scan);
attendanceRouter.get('/mine', requireRole('student'), controller.listOwn);

// A teacher gets the own sections and an admin all of them.
attendanceRouter.get('/overview', requireRole('teacher', 'admin'), controller.overview);
attendanceRouter.get('/sections/:id/report', requireRole('teacher', 'admin'), controller.sectionReport);

// The service checks that each session belongs to a section of this teacher.
attendanceRouter.get('/sessions', teacher, controller.listSessions);
attendanceRouter.post('/sessions', teacher, controller.startSession);
attendanceRouter.get('/sessions/:id', teacher, controller.getSession);
attendanceRouter.post('/sessions/:id/close', teacher, controller.closeSession);
attendanceRouter.put('/sessions/:id/records/:student', teacher, controller.setStatus);
