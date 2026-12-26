import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { idParams } from '../../utils/validation';
import * as schemas from './attendance.schema';
import * as service from './attendance.service';
import * as reports from './report.service';
import { scan as scanCode } from './scan.service';

export const listSessions: RequestHandler = async (req, res) => {
  res.json({ data: await service.listSessions(currentUser(req)) });
};

export const startSession: RequestHandler = async (req, res) => {
  const input = schemas.startSessionSchema.parse(req.body);
  res.status(201).json({ data: await service.startSession(currentUser(req), input) });
};

export const getSession: RequestHandler = async (req, res) => {
  res.json({ data: await service.getSession(currentUser(req), idParams.parse(req.params).id) });
};

export const closeSession: RequestHandler = async (req, res) => {
  res.json({ data: await service.closeSession(currentUser(req), idParams.parse(req.params).id) });
};

export const setStatus: RequestHandler = async (req, res) => {
  const { id, student } = schemas.recordParams.parse(req.params);
  const { status } = schemas.setStatusSchema.parse(req.body);
  res.json({ data: await service.setStatus(currentUser(req), id, student, status) });
};

export const overview: RequestHandler = async (req, res) => {
  res.json({ data: await reports.getOverview(currentUser(req)) });
};

export const sectionReport: RequestHandler = async (req, res) => {
  res.json({ data: await reports.getSectionReport(currentUser(req), idParams.parse(req.params).id) });
};

export const listOwn: RequestHandler = async (req, res) => {
  res.json({ data: await reports.getOwnAttendance(currentUser(req).id) });
};

export const scan: RequestHandler = async (req, res) => {
  res.json({ data: await scanCode(currentUser(req).id, schemas.scanSchema.parse(req.body)) });
};
