import { Router } from 'express';
import { requireAuthForPasswordChange } from '../../middleware/auth';
import { loginLimiters, passwordLimiter, refreshLimiter } from '../../middleware/rateLimit';
import * as controller from './auth.controller';

export const authRouter = Router();

authRouter.post('/login', ...loginLimiters, controller.login);
authRouter.post('/refresh', refreshLimiter, controller.refresh);
authRouter.post('/logout', controller.logout);
authRouter.get('/me', requireAuthForPasswordChange, controller.me);
authRouter.post('/change-password', requireAuthForPasswordChange, passwordLimiter, controller.changePassword);
