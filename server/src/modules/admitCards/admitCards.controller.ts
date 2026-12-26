import type { RequestHandler } from 'express';
import { currentUser } from '../../middleware/auth';
import { sendPdf } from '../../utils/pdfResponse';
import * as service from './admitCards.service';

export const getOwn: RequestHandler = async (req, res) => {
  res.json({ data: await service.getAdmitCard(currentUser(req).id) });
};

export const downloadOwn: RequestHandler = async (req, res) => {
  const { name, pdf } = await service.getAdmitCardPdf(currentUser(req).id);
  sendPdf(res, name, pdf);
};
