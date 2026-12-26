import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { heavyLimiter } from '../../middleware/rateLimit';
import * as controller from './users.controller';

export const usersRouter = Router();

usersRouter.use(requireAuth, requireRole('admin'));
usersRouter.get('/', controller.list);
// There is no route for admin and registrar accounts. The seed creates the only two.
usersRouter.post('/students', controller.createStudent);
usersRouter.post('/teachers', controller.createTeacher);
usersRouter.post('/import', heavyLimiter, controller.importCsv);
usersRouter.put('/:id', controller.update);
usersRouter.patch('/:id/active', controller.setActive);
usersRouter.post('/:id/activation-code', controller.createNewCode);
