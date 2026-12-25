import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './registration.controller';

export const registrationRouter = Router();

// Every route works on the signed-in student. There is no student ID to change in the request.
registrationRouter.use(requireAuth, requireRole('student'));
registrationRouter.get('/', controller.overview);
registrationRouter.put('/sections/:sectionId', controller.add);
registrationRouter.delete('/sections/:sectionId', controller.remove);
