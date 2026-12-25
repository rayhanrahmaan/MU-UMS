import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { getRegistration } from './registration.service';

export const overview: RequestHandler = async (req, res) => {
  res.json({ data: await getRegistration(currentUser(req).id) });
};
