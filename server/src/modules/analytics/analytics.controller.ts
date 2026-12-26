import type { RequestHandler } from 'express';
import { analyticsQuery } from './analytics.schema';
import * as service from './analytics.service';

export const overview: RequestHandler = async (req, res) => {
  res.json({ data: await service.getAnalytics(analyticsQuery.parse(req.query)) });
};
