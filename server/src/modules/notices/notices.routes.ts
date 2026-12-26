import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { newsLimiter, noticeLimiter } from '../../middleware/rateLimit';
import { resourceController } from '../academics/academics.controller';
import { eventResource } from './events.service';
import * as controller from './notices.controller';

export const noticesRouter = Router();
const writers = requireRole('admin', 'teacher');

noticesRouter.use(requireAuth);
// The service filters by role, department and sections of the signed-in user.
noticesRouter.get('/', controller.inbox);
noticesRouter.post('/read-all', controller.readAll);
noticesRouter.post('/:id/read', controller.readOne);

// A teacher writes only to the own sections and manages only the own notices.
noticesRouter.get('/managed', writers, controller.listManaged);
noticesRouter.get('/sections', writers, controller.targetSections);
noticesRouter.post('/', writers, noticeLimiter, controller.create);
noticesRouter.put('/:id', writers, controller.update);
noticesRouter.patch('/:id/archive', writers, controller.setArchived);

export const eventsRouter = Router();
const events = resourceController(eventResource);

eventsRouter.use(requireAuth);
eventsRouter.get('/upcoming', controller.upcomingEvents);
eventsRouter.use(requireRole('admin'));
eventsRouter.get('/', events.list);
eventsRouter.post('/', events.create);
eventsRouter.put('/:id', events.update);
eventsRouter.patch('/:id/archive', events.setArchived);

/** The only notices without a sign-in: the ones for the login page. */
export const newsRouter = Router();
newsRouter.get('/', newsLimiter, controller.publicNews);
