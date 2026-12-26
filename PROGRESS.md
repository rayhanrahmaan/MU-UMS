# Progress

| Step | Scope | Status |
| --- | --- | --- |
| 1 | Foundation, login and academic setup | Done, features untested |
| 2 | Class routine and course registration | Done, features untested |
| 3 | Live QR attendance and results | Done, features untested |
| 4 | CGPA planner, transcript and admit card | Done, features untested |
| 5 | Auto routine, dashboards and release | Done, features untested |
| After 5 | Account activation with one-time codes | Done, features untested |

## Decisions

- npm workspaces: `shared` ships TypeScript source. Vite, tsx and esbuild compile it.
- `npm run build` type-checks all three workspaces in parallel, then bundles server and client.
- `client/src/config/university.js` is the only source of branding. `shared` re-exports it for the server.
- There is no campus photo. The login page uses solid colour bands.
- The login page shows the public notices and events from the database.
- Department short names other than CSE are working names. Only the CSE student ID code (115) is set.
- MongoDB must be a replica set because the app uses transactions. The server checks this at start.
- Passwords use scrypt from Node.js. Activation codes use the same hash, are shown once and
  never stored as text.
- Accounts: one administrator and one registrar. A unique index in the database refuses a second one, and the API has no
  route that creates one. They come from the seed and never use activation codes.
- `User.needsActivation` marks an account that is not activated. Older accounts have no such field and stay active.
- An activation code has 8 characters without 0, O, 1, I and L. The API checks it once before the page asks for a password.
- Activation gives the same error for every reason. Limits per 15 minutes: 5 failed attempts per ID from all addresses
  together, and 20 per address. Somebody can block one ID for 15 minutes this way, but cannot guess its code.
- `User.sessionVersion` is part of each access token. A new code, a new password and a deactivation raise it, so all
  logins of the account end at once.
- New passwords need 10 characters, a letter and a number, and must not contain the ID. Older shorter passwords still work.
- `AuditLog` stores created accounts, new codes, activations, deactivations and reactivations with the login ID only.
- Each request loads the account, so deactivation and role changes work at once.
- Refresh tokens work once. The client uses a browser lock so that two tabs do not reuse one token.
- Registrar staff sign in through the Admin tab.
- Every student belongs to a cohort. The program comes from the cohort.
- CSV import checks the whole file first and creates all accounts or none. The limit is 300 rows.
- `User` has an optional name for admin and staff. Old accounts without one show their login ID.
- Semester names come from the term and the year.
- `Button` has the variants `main`, `secondary`, `soft` and `danger`. `quiet` is only for the login page.
- The signed-in area has its own look inside `.app-shell`. The rules in `DESIGN.md` apply to all later steps.
- `GET /results/summary` gives a student the CGPA and credits from published results. `GET /sections/mine` gives a
  teacher the own sections. Both work only on the signed-in account.
- The admin banner reads the semester stage from records. The exam stage starts after the
  last day of the semester and ends with the first submitted results.
- Dashboards show real records only.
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
- The seed creates missing records and keeps existing ones, also accounts. `npm run seed:passwords` sets the passwords of
  the five demo logins and makes the other demo teachers and students "Not activated".
- `PUBLIC_APP_URL` in `server/.env` is the address in the QR code. Vite reads the same setting and lets this host name
  in, so one HTTPS tunnel to port 5173 carries the page, the API, the cookies and Socket.io. Set `TRUST_PROXY=1` then.
- The QR token holds the session ID and 128 bits of the HMAC-SHA256, which keeps the code easy to scan.
- A class starts for today only, on any day, in any period. Without a matching class in the live routine it is an extra
  class. A section has at most one open class at a time.
- A scan counts as late from 10 minutes after the start. An open class closes itself after 90 minutes.
- The first record of a student wins over a later scan, so a decision of the teacher stays.
- One phone marks one student per class. The phone is known by a random value in its browser, so a private window or a
  second browser counts as another phone.
- Attendance percent: late counts as attended, excused classes do not count, and the value is rounded down.
- The seed adds ten past classes for CSE-311 A and B in the weeks before today. The semester starts later, so they are
  extra classes.
- Marks save as a queue with one request at a time. A total, grade and point are stored only when every part is entered.
- Submitting needs every mark. A student who missed a test gets 0.
- Saving marks and changing a status both raise `marksRevision` of the section, so they never overlap.
- The parts of the marks of a section are fixed once any mark is entered.
- Reopening published results hides them from students until they are published again.
- `AuditLog` stores each mark and status change in the same transaction as the change itself.
- The planner API returns published results and the registered courses. It never tells whether marks exist.
- A planned grade can replace an older attempt only when it is better, because the CGPA uses the best attempt.
- `TRANSCRIPT_SECRET` in `server/.env` seals the transcripts. When it changes, every old transcript shows as broken.
- Documents use Montserrat from `@expo-google-fonts/montserrat`, because PDFKit needs complete font files.
- A student has at most one valid transcript. Issuing a new one supersedes the old one in the same transaction.
- A transcript becomes superseded when a published grade in it changes. Reopening results alone does not change it, and
  results of a new semester do not either, because the old paper is still right about its own semesters.
- Issuing with a localhost, private network or trycloudflare.com address needs an extra confirmation, also in the API.
- The PDF of a transcript is stored once and never made again, so its SHA-256 stays the same.
- The public page hides the results of a revoked transcript. The reason is only for the office.
- `Exam` has one record per section. Every change of the schedule raises `examRevision` of the semester, so two parallel
  changes cannot create a clash. Exams can be up to 90 days after the semester.
- Exam clashes are checked per room, cohort and registered student, also across cohorts. Setting an exam and registering
  write to the same section record, so the two cannot miss each other. Exams from before this rule are not moved. The exam
  page and the admin dashboard show how many students have a clash.
- The cohort and the seats of a section with an exam are fixed until the exam is removed.
- The admit card needs cleared dues, one registered course and one exam date. Its PDF is made at each download.
- `AuditLog` also stores issued, superseded and revoked transcripts and every change of dues.
- The routine generator keeps its result in the memory of the server for 30 minutes. The draft changes only when the admin
  accepts it, and only when nobody changed the draft in between. One run at a time.
- The generator can move classes of the draft that are not locked. The solver stops at 20 seconds, or earlier when the
  score stops rising.
- The large demo draft is in the semester Summer 2027, so the active semester stays as it is.
- The audience of a notice is fixed after publishing. Text and last day can change. Notices are archived, never deleted.
- A teacher writes only to own sections of the active semester. Own notices never count as unread.
- `NoticeRead` stores what each user has read, so the unread count is the same on every device.
- Demo notices and events have fixed IDs. The seed finds them again and leaves your changes alone.
- Analytics use published results only. The department filter is the department of the course.
- Demo accounts are the ones with an example.com address. In production they cannot sign in and the seed does not run,
  unless `ALLOW_DEMO_ACCOUNTS=true`. The passwords come from four `DEMO_..._PASSWORD` settings.
- In production the server does not start without an https `PUBLIC_APP_URL`.
- The content security policy allows workers from blobs and inline styles, because the QR scanner needs both. The
  permissions policy allows the camera for the own site only.
- Rate limits: per address for the whole API, the login page news and transcript checks. Per account for everything
  behind a login, and lower for PDF files, imports, the generator, scans and new notices.
- Signing out, a new password and a reused refresh token also end the live connections of the account.

## Known limits

- Nothing was tested automatically. Each step has a list of checks by hand in its report.
- Rate limits, generator results and live connections are in the memory of one server. Several servers would need a
  shared store.
- Restoring an archived section does not check its old exam for clashes. The exam page shows a student clash.
