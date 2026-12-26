import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/layout/AppLayout';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { FullPageLoading } from './components/ui/States';
import { ActivatePage } from './features/auth/ActivatePage';
import { ChangePasswordPage } from './features/auth/ChangePasswordPage';
import { RequireUser } from './features/auth/guards';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';

const AcademicsPage = lazy(() =>
  import('./features/academics/AcademicsPage').then((module) => ({ default: module.AcademicsPage })),
);
const AnalyticsPage = lazy(() =>
  import('./features/analytics/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })),
);
const AttendancePage = lazy(() =>
  import('./features/attendance/AttendancePage').then((module) => ({ default: module.AttendancePage })),
);
const AttendPage = lazy(() =>
  import('./features/attendance/AttendPage').then((module) => ({ default: module.AttendPage })),
);
const DocumentsPage = lazy(() =>
  import('./features/documents/DocumentsPage').then((module) => ({ default: module.DocumentsPage })),
);
const DuesPage = lazy(() => import('./features/dues/DuesPage').then((module) => ({ default: module.DuesPage })));
const ExamSchedulePage = lazy(() =>
  import('./features/exams/ExamSchedulePage').then((module) => ({ default: module.ExamSchedulePage })),
);
const MarksheetPage = lazy(() =>
  import('./features/results/MarksheetPage').then((module) => ({ default: module.MarksheetPage })),
);
const MarksListPage = lazy(() =>
  import('./features/results/MarksListPage').then((module) => ({ default: module.MarksListPage })),
);
const NoticesPage = lazy(() =>
  import('./features/notices/NoticesPage').then((module) => ({ default: module.NoticesPage })),
);
const PlannerPage = lazy(() =>
  import('./features/planner/PlannerPage').then((module) => ({ default: module.PlannerPage })),
);
const ProjectorPage = lazy(() =>
  import('./features/attendance/ProjectorPage').then((module) => ({ default: module.ProjectorPage })),
);
const RegistrationPage = lazy(() =>
  import('./features/registration/RegistrationPage').then((module) => ({ default: module.RegistrationPage })),
);
const ReportsPage = lazy(() =>
  import('./features/attendance/ReportsPage').then((module) => ({ default: module.ReportsPage })),
);
const ResultsPage = lazy(() =>
  import('./features/results/ResultsPage').then((module) => ({ default: module.ResultsPage })),
);
const RoutinePage = lazy(() =>
  import('./features/routine/RoutinePage').then((module) => ({ default: module.RoutinePage })),
);
const SectionsPage = lazy(() =>
  import('./features/sections/SectionsPage').then((module) => ({ default: module.SectionsPage })),
);
const SessionPage = lazy(() =>
  import('./features/attendance/SessionPage').then((module) => ({ default: module.SessionPage })),
);
const StudentTranscriptPage = lazy(() =>
  import('./features/transcripts/StudentTranscriptPage').then((module) => ({ default: module.StudentTranscriptPage })),
);
const TranscriptsPage = lazy(() =>
  import('./features/transcripts/TranscriptsPage').then((module) => ({ default: module.TranscriptsPage })),
);
const VerifyPage = lazy(() =>
  import('./features/transcripts/VerifyPage').then((module) => ({ default: module.VerifyPage })),
);
const UsersPage = lazy(() => import('./features/users/UsersPage').then((module) => ({ default: module.UsersPage })));

export function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<FullPageLoading />}>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/activate" element={<ActivatePage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          {/* The address inside the QR code. The page itself sends guests to the login. */}
          <Route path="/attend" element={<AttendPage />} />
          {/* The address inside the QR code of a transcript. Everybody can open it. */}
          <Route path="/verify/:token?" element={<VerifyPage />} />
          {/* Outside the app layout, because it fills the whole screen. */}
          <Route
            path="/attendance/:id/live"
            element={
              <RequireUser roles={['teacher']}>
                <ProjectorPage />
              </RequireUser>
            }
          />
          <Route
            path="/app"
            element={
              <RequireUser>
                <AppLayout />
              </RequireUser>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="notices/:tab?" element={<NoticesPage />} />
            <Route element={<RequireUser roles={['admin', 'teacher', 'student']} />}>
              <Route path="routine" element={<RoutinePage />} />
            </Route>
            <Route element={<RequireUser roles={['teacher', 'student']} />}>
              <Route path="attendance" element={<AttendancePage />} />
            </Route>
            <Route element={<RequireUser roles={['admin', 'student']} />}>
              <Route path="results" element={<ResultsPage />} />
            </Route>
            <Route element={<RequireUser roles={['student']} />}>
              <Route path="documents" element={<DocumentsPage />} />
              <Route path="planner" element={<PlannerPage />} />
              <Route path="registration" element={<RegistrationPage />} />
            </Route>
            <Route element={<RequireUser roles={['teacher']} />}>
              <Route path="attendance/:id" element={<SessionPage />} />
              <Route path="reports/:section?" element={<ReportsPage />} />
              <Route path="marks" element={<MarksListPage />} />
              <Route path="marks/:id" element={<MarksheetPage />} />
            </Route>
            <Route element={<RequireUser roles={['admin', 'staff']} />}>
              <Route path="transcripts" element={<TranscriptsPage />} />
              <Route path="transcripts/:student" element={<StudentTranscriptPage />} />
            </Route>
            <Route element={<RequireUser roles={['admin']} />}>
              <Route path="results/:id" element={<MarksheetPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="exams" element={<ExamSchedulePage />} />
              <Route path="dues" element={<DuesPage />} />
              <Route path="sections" element={<SectionsPage />} />
              <Route path="academics/:resource?" element={<AcademicsPage />} />
              <Route path="users/:group?" element={<UsersPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
