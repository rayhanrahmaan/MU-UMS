import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { idParams } from '../../utils/validation';
import { importUsers } from './import.service';
import * as schemas from './users.schema';
import * as service from './users.service';

export const list: RequestHandler = async (req, res) => {
  res.json({ data: await service.listUsers(schemas.listUsersQuery.parse(req.query)) });
};

export const createStudent: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await service.createStudent(schemas.createStudentSchema.parse(req.body)) });
};

export const createTeacher: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await service.createTeacher(schemas.createTeacherSchema.parse(req.body)) });
};

export const createOfficeUser: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await service.createOfficeUser(schemas.createOfficeUserSchema.parse(req.body)) });
};

/** The fields depend on the role of the account, so the service picks the schema. */
export const update: RequestHandler = async (req, res) => {
  res.json({ data: await service.updateUser(idParams.parse(req.params).id, req.body) });
};

export const setActive: RequestHandler = async (req, res) => {
  const { id } = idParams.parse(req.params);
  const { isActive } = schemas.setActiveSchema.parse(req.body);
  res.json({ data: await service.setUserActive(currentUser(req).id, id, isActive) });
};

export const resetPassword: RequestHandler = async (req, res) => {
  res.json({ data: await service.resetPassword(currentUser(req).id, idParams.parse(req.params).id) });
};

export const importCsv: RequestHandler = async (req, res) => {
  res.json({ data: await importUsers(schemas.importSchema.parse(req.body)) });
};
