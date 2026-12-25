import type { RequestHandler } from 'express';
import { idParams } from '../../utils/validation';
import { currentUser } from '../../middleware/auth';
import { getPersonalRoutine } from './personal.service';
import * as schemas from './routine.schema';
import * as service from './routine.service';

export const mine: RequestHandler = async (req, res) => {
  res.json({ data: await getPersonalRoutine(currentUser(req)) });
};

export const list: RequestHandler = async (req, res) => {
  res.json({ data: await service.listRoutines(schemas.listRoutinesQuery.parse(req.query).semester) });
};

export const create: RequestHandler = async (req, res) => {
  const { semester, copyFrom } = schemas.createRoutineSchema.parse(req.body);
  res.status(201).json({ data: await service.createDraft(semester, copyFrom) });
};

export const board: RequestHandler = async (req, res) => {
  res.json({ data: await service.getBoard(idParams.parse(req.params).id) });
};

export const place: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  res.status(201).json({ data: await service.placeClass(id, schemas.placeSchema.parse(req.body)) });
};

export const move: RequestHandler = async (req, res) => {
  const { id, entryId } = schemas.entryParams.parse(req.params);
  res.json({ data: await service.moveClass(id, entryId, schemas.moveSchema.parse(req.body)) });
};

export const lock: RequestHandler = async (req, res) => {
  const { id, entryId } = schemas.entryParams.parse(req.params);
  res.json({ data: await service.setClassLocked(id, entryId, schemas.lockSchema.parse(req.body).isLocked) });
};

export const remove: RequestHandler = async (req, res) => {
  const { id, entryId } = schemas.entryParams.parse(req.params);
  res.json({ data: await service.removeClass(id, entryId) });
};

export const swap: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { first, second } = schemas.swapSchema.parse(req.body);
  res.json({ data: await service.swapClasses(id, first, second) });
};

export const publishCheck: RequestHandler = async (req, res) => {
  res.json({ data: await service.getPublishCheck(idParams.parse(req.params).id) });
};

export const publish: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  res.json({ data: await service.publishRoutine(id, schemas.publishSchema.parse(req.body ?? {}).acceptUnplaced) });
};

export const archive: RequestHandler = async (req, res) => {
  res.json({ data: await service.archiveDraft(idParams.parse(req.params).id) });
};
