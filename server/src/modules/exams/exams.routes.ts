import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import * as controller from './exams.controller';

export const examsRouter = Router();

examsRouter.use(requireAuth, requireRole('admin'));
examsRouter.get('/', controller.getSchedule);
// The ID is the one of the section, because a section has one exam.
examsRouter.put('/:id', controller.setExam);
examsRouter.delete('/:id', controller.removeExam);
