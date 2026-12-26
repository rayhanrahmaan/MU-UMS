import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { pageQuery } from '../../utils/validation';
import { changeDuesSchema, listDuesQuery } from './dues.schema';
import * as service from './dues.service';

export const list: RequestHandler = async (req, res) => {
  res.json({ data: await service.listDues(listDuesQuery.parse(req.query)) });
};

export const change: RequestHandler = async (req, res) => {
  res.json({ data: await service.changeDues(currentUser(req).id, changeDuesSchema.parse(req.body)) });
};

export const listChanges: RequestHandler = async (req, res) => {
  res.json({ data: await service.listDuesChanges(pageQuery.parse(req.query)) });
};
