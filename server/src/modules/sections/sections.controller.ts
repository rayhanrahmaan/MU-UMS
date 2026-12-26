import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { idParams } from '../../utils/validation';
import * as schemas from './sections.schema';
import * as service from './sections.service';

export const list: RequestHandler = async (req, res) => {
  res.json({ data: await service.listSections(schemas.listSectionsQuery.parse(req.query)) });
};

export const listOwn: RequestHandler = async (req, res) => {
  res.json({ data: await service.listOwnSections(currentUser(req).id) });
};

export const teacherOptions: RequestHandler = async (_req, res) => {
  res.json({ data: await service.teacherOptions() });
};

export const create: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await service.createSection(schemas.createSectionSchema.parse(req.body)) });
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  res.json({ data: await service.updateSection(id, schemas.updateSectionSchema.parse(req.body)) });
};

export const setArchived: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { isArchived } = schemas.archiveSectionSchema.parse(req.body);
  res.json({ data: await service.setSectionArchived(id, isArchived) });
};
