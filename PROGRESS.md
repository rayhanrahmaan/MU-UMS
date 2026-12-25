# Progress

| Step | Scope | Status |
| --- | --- | --- |
| 1 | Foundation, login and academic setup | Done, features untested |
| 2 | Class routine and course registration | Not started |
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
- `MainButton` (navy and crimson) completes forms. `Button` primary (blue) is for actions outside forms.

## Open for later steps

- Step 2: use the routine on the student and teacher dashboards.
- Step 5: replace `demoContent.ts` with the notices and events API, add the notification bell, build the full
  role dashboards, add security headers.
