import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { sendPdf } from '../../utils/pdfResponse';
import { idParams, pageQuery } from '../../utils/validation';
import { issueSchema, revokeSchema } from './transcripts.schema';
import * as service from './transcripts.service';

export const list: RequestHandler = async (req, res) => {
  const { page, pageSize } = pageQuery.parse(req.query);
  res.json({ data: await service.listTranscripts(page, pageSize) });
};

export const searchStudents: RequestHandler = async (req, res) => {
  res.json({ data: await service.searchStudents(pageQuery.parse(req.query)) });
};

export const preview: RequestHandler = async (req, res) => {
  res.json({ data: await service.getPreview(idParams.parse(req.params).id) });
};

export const issue: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await service.issueTranscript(currentUser(req).id, issueSchema.parse(req.body)) });
};

export const revoke: RequestHandler = async (req, res) => {
  const { reason } = revokeSchema.parse(req.body);
  res.json({ data: await service.revokeTranscript(currentUser(req).id, idParams.parse(req.params).id, reason) });
};

export const listOwn: RequestHandler = async (req, res) => {
  res.json({ data: await service.listOwnTranscripts(currentUser(req).id) });
};

export const download: RequestHandler = async (req, res) => {
  const { serial, pdf } = await service.getPdf(currentUser(req), idParams.parse(req.params).id);
  sendPdf(res, serial, pdf);
};
