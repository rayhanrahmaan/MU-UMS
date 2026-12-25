import { Router } from 'express';
import { academicsRouter } from './modules/academics/academics.routes';
import { authRouter } from './modules/auth/auth.routes';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ data: { status: 'ok' } });
});
apiRouter.use('/auth', authRouter);
apiRouter.use('/academics', academicsRouter);
