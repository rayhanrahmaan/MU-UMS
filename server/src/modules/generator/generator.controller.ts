import type { RequestHandler } from 'express';
import { idParams } from '../../utils/validation';
import * as service from './generator.service';

export const check: RequestHandler = async (req, res) => {
  res.json({ data: await service.getCheck(idParams.parse(req.params).id) });
};
