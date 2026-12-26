import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './dues.controller';

export const duesRouter = Router();

duesRouter.use(requireAuth, requireRole('admin'));
duesRouter.get('/', controller.list);
duesRouter.post('/', controller.change);
duesRouter.get('/changes', controller.listChanges);
