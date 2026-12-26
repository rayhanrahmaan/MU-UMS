import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './sections.controller';

export const sectionsRouter = Router();

sectionsRouter.use(requireAuth);
sectionsRouter.get('/mine', requireRole('teacher'), controller.listOwn);

// Everything below belongs to the admin.
sectionsRouter.use(requireRole('admin'));
sectionsRouter.get('/', controller.list);
sectionsRouter.get('/teacher-options', controller.teacherOptions);
sectionsRouter.post('/', controller.create);
sectionsRouter.put('/:id', controller.update);
sectionsRouter.patch('/:id/archive', controller.setArchived);
