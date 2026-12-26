import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { getPlanner } from './planner.service';

export const get: RequestHandler = async (req, res) => {
  res.json({ data: await getPlanner(currentUser(req).id) });
};
