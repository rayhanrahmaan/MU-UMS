# Progress

| Step | Scope | Status |
| --- | --- | --- |
| 1 | Foundation, login and academic setup | Done, features untested |
| 2 | Class routine and course registration | Done, features untested |
| 3 | Live QR attendance and results | Not started |
| 4 | CGPA planner, transcript and admit card | Not started |
| 5 | Auto routine, dashboards and release | Not started |

## Decisions

- npm workspaces: `shared` ships TypeScript source. Vite, tsx and esbuild compile it.
- `npm run build` type-checks all three workspaces in parallel, then bundles server and client.
- `client/src/config/university.js` is the only source of branding. `shared` re-exports it for the server.
- There is no campus photo. The login page uses solid colour bands.
- Sample announcements and events live in `client/src/features/auth/demoContent.ts` until Step 5.
- Department short names other than CSE are working names. Only the CSE student ID code (115) is set.
- MongoDB must be a replica set because the app uses transactions. The server checks this at start.
- Passwords use scrypt from Node.js. Temporary passwords are shown once and never stored as text.
- Each request loads the account, so deactivation and role changes work at once.
- Refresh tokens work once. The client uses a browser lock so that two tabs do not reuse one token.
- Registrar staff sign in through the Admin tab.
- Every student belongs to a cohort. The program comes from the cohort.
- CSV import checks the whole file first and creates all accounts or none. The limit is 300 rows.
- `User` has no name field, so admin and staff accounts show their login ID.
- Semester names come from the term and the year.
- `Button` has the variants `main`, `secondary`, `soft` and `danger`. `quiet` is only for the login page.
- The signed-in area has its own look inside `.app-shell`. The rules in `DESIGN.md` apply to all later steps.
- `GET /results/summary` gives a student the CGPA and credits from published results. `GET /sections/mine` gives a
  teacher the own sections. Both work only on the signed-in account.
- The admin banner reads the semester stage from records. There are no exam dates, so the exam stage starts after the
  last day of the semester and ends with the first submitted results.
- Dashboards show real records only. Attendance, results and documents join them when their steps are built.
- The app and the seed always open the database `ums`, whatever the connection string says.
- Clash rules live in `shared/src/routine.ts`. The grid shows them and the server enforces them.
- Only drafts change. To change the live routine, copy it to a new draft and publish that.
- Each edit raises the routine revision inside a transaction, so parallel edits run one after another.
- `RoutineEntry` also stores `meetingIndex`, the weekly class of the course that it fills.
- `Student` also stores `registrationRevision`. Parallel registrations of one student conflict on it.
- A dropped course keeps its enrollment record with the status `dropped`.
- A prerequisite counts as passed only with a published result above F.
- Students can take a section of another cohort. Class times come from the live routine only.
- Before registration a student sees the plan of the cohort, and after it the registered courses.
- A section with classes in a routine cannot change its teacher or cohort, or raise its capacity.
- The seed creates missing records and keeps existing ones. Demo accounts get their demo values and password again.

## Open for later steps

- Step 5: replace `demoContent.ts` with the notices and events API, add the notification bell, build the full
  role dashboards, add security headers.
