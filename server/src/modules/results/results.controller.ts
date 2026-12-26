import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { idParams, pageQuery } from '../../utils/validation';
import * as marksheets from './marksheet.service';
import { getOwnResults } from './ownResults.service';
import { actionParams, saveMarksSchema } from './results.schema';
import { getAcademicSummary } from './summary.service';

export const summary: RequestHandler = async (req, res) => {
  res.json({ data: await getAcademicSummary(currentUser(req).id) });
};

export const listOwn: RequestHandler = async (req, res) => {
  res.json({ data: await getOwnResults(currentUser(req).id) });
};

export const listSections: RequestHandler = async (req, res) => {
  res.json({ data: await marksheets.listSectionResults(currentUser(req)) });
};

export const getMarksheet: RequestHandler = async (req, res) => {
  res.json({ data: await marksheets.getMarksheet(currentUser(req), idParams.parse(req.params).id) });
};

export const saveMarks: RequestHandler = async (req, res) => {
  const { marks } = saveMarksSchema.parse(req.body);
  await marksheets.saveMarks(currentUser(req), idParams.parse(req.params).id, marks);
  res.json({ data: null });
};

export const listChanges: RequestHandler = async (req, res) => {
  const { page, pageSize } = pageQuery.parse(req.query);
  res.json({ data: await marksheets.listChanges(currentUser(req), idParams.parse(req.params).id, { page, pageSize }) });
};

export const changeStatus: RequestHandler = async (req, res) => {
  const { id, action } = actionParams.parse(req.params);
  res.json({ data: await marksheets.changeStatus(currentUser(req), id, action) });
};
