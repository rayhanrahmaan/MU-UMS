import type { RequestHandler } from 'express';
import { z } from 'zod';
import { currentUser } from '../../middleware/auth';
import { idParams, pageQuery } from '../../utils/validation';
import { listQuery } from '../academics/academics.schema';
import * as eventsService from './events.service';
import { createNoticeSchema, updateNoticeSchema } from './notices.schema';
import * as service from './notices.service';

const archiveBody = z.object({ isArchived: z.boolean() });

export const publicNews: RequestHandler = async (_req, res) => {
  res.json({ data: await service.getPublicNews() });
};

export const inbox: RequestHandler = async (req, res) => {
  res.json({ data: await service.getInbox(currentUser(req), pageQuery.parse(req.query)) });
};

export const readOne: RequestHandler = async (req, res) => {
  await service.readOne(currentUser(req), idParams.parse(req.params).id);
  res.json({ data: null });
};

export const readAll: RequestHandler = async (req, res) => {
  await service.readAll(currentUser(req));
  res.json({ data: null });
};

export const listManaged: RequestHandler = async (req, res) => {
  res.json({ data: await service.listManaged(currentUser(req), listQuery.parse(req.query)) });
};

export const targetSections: RequestHandler = async (req, res) => {
  res.json({ data: await service.listTargetSections(currentUser(req)) });
};

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await service.createNotice(currentUser(req), createNoticeSchema.parse(req.body)) });
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  res.json({ data: await service.updateNotice(currentUser(req), id, updateNoticeSchema.parse(req.body)) });
};

export const setArchived: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  res.json({ data: await service.setArchived(currentUser(req), id, archiveBody.parse(req.body).isArchived) });
};

export const upcomingEvents: RequestHandler = async (_req, res) => {
  res.json({ data: await eventsService.listUpcoming() });
};
