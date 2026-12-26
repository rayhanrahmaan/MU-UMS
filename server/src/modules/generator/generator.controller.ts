import type { RequestHandler } from 'express';
import { z } from 'zod';
import { currentUser } from '../../middleware/auth';
import { idParams } from '../../utils/validation';
import * as service from './generator.service';

const startSchema = z.object({ acceptProblems: z.boolean().default(false) });

export const check: RequestHandler = async (req, res) => {
  res.json({ data: await service.getCheck(idParams.parse(req.params).id) });
};

export const status: RequestHandler = (req, res) => {
  res.json({ data: service.getJob(idParams.parse(req.params).id) });
};

export const start: RequestHandler = async (req, res) => {
  const { acceptProblems } = startSchema.parse(req.body ?? {});
  const { id } = idParams.parse(req.params);
  res.status(202).json({ data: await service.startJob(currentUser(req).id, id, acceptProblems) });
};

export const drop: RequestHandler = (req, res) => {
  service.dropJob(idParams.parse(req.params).id);
  res.json({ data: null });
};

export const accept: RequestHandler = async (req, res) => {
  res.json({ data: await service.acceptJob(idParams.parse(req.params).id) });
};
