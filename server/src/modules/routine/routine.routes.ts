import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './routine.controller';

export const routineRouter = Router();

routineRouter.use(requireAuth);

routineRouter.get('/mine', requireRole('student', 'teacher'), controller.mine);

// Everything below belongs to the admin.
routineRouter.use(requireRole('admin'));
routineRouter.get('/', controller.list);
routineRouter.post('/', controller.create);
routineRouter.get('/:id', controller.board);
routineRouter.post('/:id/entries', controller.place);
routineRouter.patch('/:id/entries/:entryId', controller.move);
routineRouter.patch('/:id/entries/:entryId/lock', controller.lock);
routineRouter.delete('/:id/entries/:entryId', controller.remove);
routineRouter.post('/:id/swap', controller.swap);
routineRouter.get('/:id/publish-check', controller.publishCheck);
routineRouter.post('/:id/publish', controller.publish);
routineRouter.post('/:id/archive', controller.archive);
