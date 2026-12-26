import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { heavyLimiter } from '../../middleware/rateLimit';
import * as controller from './users.controller';

export const usersRouter = Router();

usersRouter.use(requireAuth, requireRole('admin'));
usersRouter.get('/', controller.list);
usersRouter.post('/students', controller.createStudent);
usersRouter.post('/teachers', controller.createTeacher);
usersRouter.post('/office', controller.createOfficeUser);
usersRouter.post('/import', heavyLimiter, controller.importCsv);
usersRouter.put('/:id', controller.update);
usersRouter.patch('/:id/active', controller.setActive);
usersRouter.post('/:id/reset-password', controller.resetPassword);
