import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { idParams } from '../../utils/validation';
import { examSchema } from './exams.schema';
import * as service from './exams.service';

export const getSchedule: RequestHandler = async (req, res) => {
  res.json({ data: await service.getSchedule(currentUser(req)) });
};

export const setExam: RequestHandler = async (req, res) => {
  await service.setExam(idParams.parse(req.params).id, examSchema.parse(req.body));
  res.json({ data: await service.getSchedule(currentUser(req)) });
};

export const removeExam: RequestHandler = async (req, res) => {
  await service.removeExam(idParams.parse(req.params).id);
  res.json({ data: await service.getSchedule(currentUser(req)) });
};
