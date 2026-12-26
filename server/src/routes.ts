import { Router } from 'express';
import { academicsRouter } from './modules/academics/academics.routes';
import { admitCardsRouter } from './modules/admitCards/admitCards.routes';
import { attendanceRouter } from './modules/attendance/attendance.routes';
import { authRouter } from './modules/auth/auth.routes';
import { duesRouter } from './modules/dues/dues.routes';
import { examsRouter } from './modules/exams/exams.routes';
import { generatorRouter } from './modules/generator/generator.routes';
import { plannerRouter } from './modules/planner/planner.routes';
import { registrationRouter } from './modules/registration/registration.routes';
import { resultsRouter } from './modules/results/results.routes';
import { routineRouter } from './modules/routine/routine.routes';
import { sectionsRouter } from './modules/sections/sections.routes';
import { transcriptsRouter } from './modules/transcripts/transcripts.routes';
import { verifyRouter } from './modules/transcripts/verify.routes';
import { usersRouter } from './modules/users/users.routes';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ data: { status: 'ok' } });
});
apiRouter.use('/auth', authRouter);
apiRouter.use('/academics', academicsRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/sections', sectionsRouter);
apiRouter.use('/routines', routineRouter);
apiRouter.use('/generator', generatorRouter);
apiRouter.use('/registration', registrationRouter);
apiRouter.use('/attendance', attendanceRouter);
apiRouter.use('/results', resultsRouter);
apiRouter.use('/planner', plannerRouter);
apiRouter.use('/transcripts', transcriptsRouter);
apiRouter.use('/verify', verifyRouter);
apiRouter.use('/exams', examsRouter);
apiRouter.use('/dues', duesRouter);
apiRouter.use('/admit-cards', admitCardsRouter);
