import type { RequestHandler } from 'express';
import { z } from 'zod';
import { currentUser } from '../../middleware/auth';
import { objectId } from '../../utils/validation';
import { drop, register } from './enroll.service';
import { getRegistration } from './registration.service';

export const overview: RequestHandler = async (req, res) => {
  res.json({ data: await getRegistration(currentUser(req).id) });
};

const sectionParams = z.object({ sectionId: objectId });

/** Both changes answer with the whole page, because one course can block or free others. */
export const add: RequestHandler = async (req, res) => {
  const { id } = currentUser(req);
  await register(id, sectionParams.parse(req.params).sectionId);
  res.json({ data: await getRegistration(id) });
};

export const remove: RequestHandler = async (req, res) => {
  const { id } = currentUser(req);
  await drop(id, sectionParams.parse(req.params).sectionId);
  res.json({ data: await getRegistration(id) });
};
