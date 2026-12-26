import { Router } from 'express';
import { z } from 'zod';
import { verifyLimiter } from '../../middleware/rateLimit';
import { verifyTranscript } from './verify.service';

/** The only data in the app that opens without a login. */
export const verifyRouter = Router();

const params = z.object({ token: z.string().max(100) });

verifyRouter.get('/:token', verifyLimiter, async (req, res) => {
  res.json({ data: await verifyTranscript(params.parse(req.params).token) });
});
