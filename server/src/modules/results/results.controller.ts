import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { getAcademicSummary } from './summary.service';

export const summary: RequestHandler = async (req, res) => {
  res.json({ data: await getAcademicSummary(currentUser(req).id) });
};
