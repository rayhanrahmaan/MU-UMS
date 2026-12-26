import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { heavyLimiter } from '../../middleware/rateLimit';
import * as controller from './transcripts.controller';

export const transcriptsRouter = Router();
const office = requireRole('admin', 'staff');

transcriptsRouter.use(requireAuth);
transcriptsRouter.get('/mine', requireRole('student'), controller.listOwn);
// The service lets a student open only an own transcript.
transcriptsRouter.get('/:id/pdf', requireRole('admin', 'staff', 'student'), heavyLimiter, controller.download);

transcriptsRouter.get('/', office, controller.list);
transcriptsRouter.post('/', office, heavyLimiter, controller.issue);
transcriptsRouter.get('/students', office, controller.searchStudents);
transcriptsRouter.get('/students/:id/preview', office, controller.preview);
transcriptsRouter.post('/:id/revoke', office, controller.revoke);
