# MU-UMS

A University Management System for course registration, class routine, live QR attendance, results and documents.

> **This is a student project. It is not an official Metropolitan University service.** All people, notices and
> results in the demo data are invented. Admit cards and transcripts from this app carry a SPECIMEN mark and are not
> valid papers.

## Features

| Role | What they can do |
| --- | --- |
| Student | Register courses, see the own routine, scan the attendance QR code, see attendance and published results, plan the CGPA, download the admit card and transcript |
| Teacher | Run live QR attendance, correct it by hand, see reports, enter and submit marks, write notices to own sections |
| Admin | Manage accounts, academic setup, sections, routine, exams, dues, results, transcripts, notices, events and analytics |
| Registrar staff | Issue and revoke transcripts |
| Everybody | Check a transcript with its QR code, without a login. New students and teachers activate their account |

Some details:

- **Accounts.** The administrator adds students and teachers without a password. Each one gets an activation code that works
  once and for 14 days, and chooses an own password on the login page. There is exactly one administrator and one registrar.
- **Routine generator.** One click plans a whole semester in at most 20 seconds, in a worker thread. It never moves locked
  classes, never touches the live routine and explains every class without a place.
- **QR attendance.** The code changes every 10 seconds and is signed with HMAC-SHA256. One phone marks one student.
- **Safe registration.** Seats, credits, class times and exam times are checked inside a database transaction.
- **Transcripts.** A frozen record with a seal, a QR code and the SHA-256 of the PDF. The public page checks a file in
  the browser without uploading it.
- **Notices.** For everyone, a role, a department or a section, with a live bell and an unread count.

## Built with

MongoDB (Mongoose), Express, React (Vite), Node.js, TypeScript, Tailwind CSS, Socket.io, Zod and PDFKit.

```
client/   React app, one folder per feature
server/   Express API, one folder per module, and the demo seed
shared/   grading, clash rules, constants and types for both sides
docs/     deployment guide and demo script
```

## Setup

You need Node.js 22.18 or newer and a MongoDB replica set. A free MongoDB Atlas cluster is enough.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and fill in the values below.
3. Add the demo data. You can run this again at any time. It keeps the records that you added or changed, and it never
   changes the password or the activation of an account that exists:

   ```bash
   npm run seed
   ```

4. Start the app and open http://localhost:5173:

   ```bash
   npm run dev
   ```

The app always uses the database `ums`, whatever name the connection string has.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the client for development |
| `npm run build` | Checks the types and builds the server and the client |
| `npm start` | Runs the build. Express serves the client and the API from one address |
| `npm run seed` | Adds the demo data that is missing |
| `npm run seed:passwords` | Sets the demo passwords again, makes all other demo teachers and students "Not activated" and signs them all out |

## Environment variables

All of them belong in `server/.env`, which is never committed. Create each secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

| Name | Needed | Meaning |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Connection string of the MongoDB cluster |
| `JWT_ACCESS_SECRET` | Yes | Signs the access tokens. 32 or more random characters |
| `TRANSCRIPT_SECRET` | Yes | Seals the transcripts. 32 or more random characters, different from the one above. Never change it later |
| `PUBLIC_APP_URL` | In production | The https address of the app. QR codes use it |
| `NODE_ENV` | In production | `production` turns on secure cookies and turns off demo accounts |
| `DEMO_ADMIN_PASSWORD`, `DEMO_REGISTRAR_PASSWORD`, `DEMO_TEACHER_PASSWORD`, `DEMO_STUDENT_PASSWORD` | For the seed | Four different passwords of the demo logins, each with 10 or more characters, a letter and a number |
| `ALLOW_DEMO_ACCOUNTS` | No | `true` allows the seed and demo accounts in production. The default is `false` |
| `TRUST_PROXY` | No | Number of proxies in front of the app. The default is 0 |
| `PORT` | No | Port of the server. The default is 5000 |
| `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS` | No | Length of a login. The defaults are 15 minutes and 7 days |
| `CLIENT_DIST`, `LOG_LEVEL` | No | Folder of the built client, and how much the server logs |

## Demo accounts

They exist after `npm run seed`. Only these five have a password. It is in your own `server/.env`:

| Tab | Login | Password |
| --- | --- | --- |
| Admin | `admin` | `DEMO_ADMIN_PASSWORD` |
| Admin | `registrar` | `DEMO_REGISTRAR_PASSWORD` |
| Teacher | `t-1001` | `DEMO_TEACHER_PASSWORD` |
| Student | `232-115-001`, `232-115-003` | `DEMO_STUDENT_PASSWORD` |

All other demo teachers and students are "Not activated". To use one, sign in as `admin`, open **Users**, choose
**New code** and open **Activate your account** on the login page.

After a change of these settings, or when the database is older than them, run `npm run seed:passwords`. It also takes the
password away from every other demo teacher and student, even if you activated one. People with another email address than
the demo one stay as they are.

## Scanning with a phone

A phone cannot open `localhost`, and the camera needs https. Start an HTTPS tunnel to port 5173, write its address into
`PUBLIC_APP_URL`, set `TRUST_PROXY=1` and restart the app.

## Screenshots

Save them in `docs/screenshots/` with these names:

| File | Page |
| --- | --- |
| `01-login.png` | Login page with announcements and events |
| `02-student-dashboard.png` | Student dashboard |
| `03-registration.png` | Course registration with the small week |
| `04-qr-projector.png` | Live QR attendance on the projector |
| `05-phone-scan.png` | A successful scan on a phone |
| `06-routine-generator.png` | The generator while it places classes |
| `07-routine-grid.png` | Drag and drop in the routine |
| `08-marks-entry.png` | Marks entry |
| `09-cgpa-planner.png` | CGPA planner |
| `10-transcript-check.png` | Public transcript check |
| `11-analytics.png` | Analytics |

## More

- [Deployment guide](docs/deployment.md)
- [Demo script, 3 minutes](docs/demo-script.md)
- [Design guide](DESIGN.md)
- [Progress and decisions](PROGRESS.md)
