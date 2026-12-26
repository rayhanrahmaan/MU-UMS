import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './generator.controller';

export const generatorRouter = Router();

generatorRouter.use(requireAuth, requireRole('admin'));
// The ID is the one of the draft.
generatorRouter.get('/:id/check', controller.check);
