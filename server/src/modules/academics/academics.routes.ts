import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './academics.controller';
import { resources } from './academics.service';

export const academicsRouter = Router();

academicsRouter.use(requireAuth);
academicsRouter.get('/semesters/active', controller.activeSemester);

// Everything below belongs to the admin.
academicsRouter.use(requireRole('admin'));
academicsRouter.get('/summary', controller.setupSummary);
academicsRouter.post('/semesters/:id/activate', controller.activateSemester);
academicsRouter.patch('/semesters/:id/registration', controller.setRegistrationWindow);

for (const [name, resource] of Object.entries(resources)) {
  const { list, options, create, update, setArchived } = controller.resourceController(resource);
  academicsRouter.get(`/${name}`, list);
  academicsRouter.get(`/${name}/options`, options);
  academicsRouter.post(`/${name}`, create);
  academicsRouter.put(`/${name}/:id`, update);
  academicsRouter.patch(`/${name}/:id/archive`, setArchived);
}
