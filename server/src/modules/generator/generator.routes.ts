import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { heavyLimiter } from '../../middleware/rateLimit';
import * as controller from './generator.controller';

export const generatorRouter = Router();

generatorRouter.use(requireAuth, requireRole('admin'));
// The ID is the one of the draft.
generatorRouter.get('/:id/check', controller.check);
generatorRouter.get('/:id', controller.status);
generatorRouter.post('/:id', heavyLimiter, controller.start);
generatorRouter.delete('/:id', controller.drop);
generatorRouter.post('/:id/accept', controller.accept);
