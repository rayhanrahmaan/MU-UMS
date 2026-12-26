import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './admitCards.controller';

export const admitCardsRouter = Router();

admitCardsRouter.use(requireAuth, requireRole('student'));
admitCardsRouter.get('/mine', controller.getOwn);
admitCardsRouter.get('/mine/pdf', controller.downloadOwn);
