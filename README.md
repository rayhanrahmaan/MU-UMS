# MU-UMS

A University Management System for course registration, class routine, live QR attendance, results and documents.

**Live demo:** https://mu-ums.onrender.com

The free server sleeps when nobody visits. The first visit can take a minute or two and can show an error page. Reload the
page then.

> **This is a student project. It is not an official Metropolitan University service.** All people, notices and
> results in the demo data are invented. Admit cards and transcripts from this app carry a SPECIMEN mark and are not
> valid papers.

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [How the main features work](#how-the-main-features-work)
- [Architecture](#architecture)
- [Security](#security)
- [Built with](#built-with)
- [Setup](#setup)
- [Commands](#commands)
- [Environment variables](#environment-variables)
- [Demo accounts](#demo-accounts)
- [Scanning with a phone](#scanning-with-a-phone)
- [Known limits](#known-limits)
- [Future plans](#future-plans)
- [Author](#author)
- [More](#more)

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
- **Safe registration.** Seats, credits, class times and exam times are checked inside a database transaction.
- **Notices.** For everyone, a role, a department or a section, with a live bell and an unread count.

## Screenshots

All people in the pictures are invented.

| | |
| --- | --- |
| ![Login page with a sign-in card and tabs for student, teacher and admin](docs/screenshots/00-login.png)<br>Sign in for students, teachers and admins | ![Student dashboard with ID, CGPA, the next classes, attendance and documents](docs/screenshots/30-student-dashboard.png)<br>Student dashboard |
| ![Teacher dashboard with the next class, two sections, the attendance trend and open marks](docs/screenshots/40-teacher-dashboard.png)<br>Teacher dashboard | ![Admin dashboard with the stage of the semester, routine status, attendance and seats](docs/screenshots/10-admin-dashboard.png)<br>Admin dashboard |
| ![Finished plan of the routine generator with 60 of 60 classes placed in 5.6 seconds](docs/screenshots/13-admin-routine-generator.png)<br>Routine generator with a finished plan | ![Public page that shows a valid transcript with its serial number and results](docs/screenshots/03-transcript-check.png)<br>Public transcript check |

<details>
<summary>Student pages (7)</summary>

| | |
| --- | --- |
| ![Course registration with sections, free seats, credits and a small week](docs/screenshots/31-student-registration.png)<br>Course registration | ![Classes of one day in the routine of a student](docs/screenshots/32-student-routine.png)<br>My routine |
| ![Attendance of a student in each course, with a button to scan the class code](docs/screenshots/33-student-attendance.png)<br>Attendance | ![Published results of two semesters with marks, grades, GPA and CGPA](docs/screenshots/34-student-results.png)<br>Results |
| ![CGPA planner with grade sliders, a target CGPA and the marks needed in the final](docs/screenshots/35-student-cgpa-planner.png)<br>CGPA planner | ![Exam dates of the admit card and the list of transcripts, with download buttons](docs/screenshots/36-student-documents.png)<br>Admit card and transcript |
| ![Unread notices and the next events on campus](docs/screenshots/37-student-notices.png)<br>Notices and events | |

</details>

<details>
<summary>Teacher pages (7)</summary>

| | |
| --- | --- |
| ![Form to start live attendance, next to a list of recent classes](docs/screenshots/41-teacher-live-attendance.png)<br>Start a class | ![Full-screen QR code with the number of present students and the time to the next code](docs/screenshots/47-qr-projector.png)<br>Live QR code on the projector |
| ![Students of one class with buttons for present, late, absent and excused](docs/screenshots/42-teacher-class-attendance.png)<br>Attendance list of one class | ![Weekly grid of a teacher from Sunday to Thursday](docs/screenshots/43-teacher-routine.png)<br>Weekly routine |
| ![Two sections with the number of marks entered for each part](docs/screenshots/44-teacher-marks.png)<br>Marks of all sections | ![Marksheet with fields for each part, and a total and grade for each student](docs/screenshots/45-teacher-marksheet.png)<br>Marksheet with automatic grades |
| ![Attendance by week, the average, and students below 75 percent](docs/screenshots/46-teacher-reports.png)<br>Attendance report | |

</details>

<details>
<summary>Admin pages (10)</summary>

| | |
| --- | --- |
| ![Analytics with the spread of grades, pass rates and filled seats](docs/screenshots/11-admin-analytics.png)<br>Analytics | ![Weekly routine of one Batch-Section in the drag-and-drop editor](docs/screenshots/12-admin-class-routine.png)<br>Class routine |
| ![Registration window and the list of sections with teachers and seats](docs/screenshots/14-admin-sections.png)<br>Sections | ![Results of all sections with filters for draft, submitted, approved and published](docs/screenshots/15-admin-results.png)<br>Results approval |
| ![Exam schedule with the date, time and room of each section](docs/screenshots/16-admin-exam-schedule.png)<br>Exam schedule | ![Students with the status of their dues, cleared or not cleared](docs/screenshots/17-admin-dues.png)<br>Dues |
| ![Newest transcripts, one valid and one revoked](docs/screenshots/18-admin-transcripts.png)<br>Transcripts | ![Student accounts with their status and actions](docs/screenshots/19-admin-users.png)<br>Users |
| ![Academic setup with the list of courses, their credits and prerequisites](docs/screenshots/20-admin-academic-setup.png)<br>Academic setup | ![All notices with their audience, author and last day](docs/screenshots/21-admin-notices.png)<br>Notices |

</details>

<details>
<summary>Public pages (2)</summary>

| | |
| --- | --- |
| ![Full home page with sign-in, university facts, announcements, events and footer](docs/screenshots/01-login-full-page.png)<br>The full home page | ![First step of the activation, with fields for the ID and the code](docs/screenshots/02-activate-account.png)<br>Account activation |

</details>

<details>
<summary>Phone view (3)</summary>

| | |
| --- | --- |
| <img src="docs/screenshots/50-phone-login.png" alt="Login page on a phone" width="280"><br>Sign in | <img src="docs/screenshots/51-phone-student-dashboard.png" alt="Student dashboard on a phone with a menu bar at the bottom" width="280"><br>Student dashboard |
| <img src="docs/screenshots/52-phone-scan.png" alt="Phone screen after a scan with the message: You are present" width="280"><br>After scanning the code | |

</details>

## How the main features work

### Live QR attendance

- Each class has its own secret. It stays on the server.
- The server makes a new code every 10 seconds and signs it with HMAC-SHA256.
- It accepts only the current code and the one before it.
- One phone can mark one student per class.
- Limit: somebody who passes on a live code within about 20 seconds could still succeed. The teacher can correct the list.

### Routine generator

- It checks for impossible inputs first, such as a teacher with too many classes.
- It places the hardest class first and goes back when it is stuck (backtracking).
- Then it improves the plan with simulated annealing: fewer gaps and more even days.
- It takes at most 20 seconds and runs in a worker thread, so the app stays usable.
- Nothing is saved until the admin accepts the plan. Locked classes never move, and every class without a place has a reason.

### Transcript check

- Issuing a transcript stores a frozen snapshot of the published results.
- An HMAC-SHA256 seal shows whether the stored record was changed.
- The server also stores the SHA-256 of the PDF. The browser compares a file with it, so nothing is uploaded.
- Limit: a PDF that was opened and saved again can also count as changed, even when it looks the same.

### CGPA planner

- It uses the same grading code as the real results. This code is in `shared/`.
- It calculates in the browser, so the projected CGPA changes at once.
- It finds the average that a student needs for a target CGPA.
- It never shows unpublished marks.

## Architecture

```mermaid
flowchart LR
  browser["Browser: React app"]
  server["Server: Node.js and Express"]
  worker["Worker thread: routine generator"]
  database[("MongoDB Atlas")]
  browser <-->|REST API| server
  browser <-->|Socket.io, live updates| server
  server <--> worker
  server <-->|Mongoose| database
```

In production one Express server sends the React app and answers the API, so everything has one address. The routine
generator runs in its own thread, and only the main server reads and writes the database.

## Security

- Passwords and activation codes are stored only as scrypt hashes.
- The access token lasts 15 minutes and stays in the memory of the page. The refresh token changes at every use and is in an
  httpOnly cookie.
- The server checks the role and the ownership of each record.
- Rate limits protect the login, the activation, the public pages and the API.
- An audit log keeps changes of marks, results, dues, transcripts and accounts.

## Built with

MongoDB (Mongoose), Express, React (Vite), Node.js, TypeScript, Tailwind CSS, Socket.io, Zod and PDFKit.

```
client/   React app, one folder per feature
server/   Express API, one folder per module, and the demo seed
shared/   grading, clash rules, constants and types for both sides
docs/     deployment guide, demo script and screenshots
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

## Commands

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

## Known limits

- There are no automated tests yet.
- There is no online payment. Dues are only cleared or not cleared.
- There is no email or SMS. The administrator hands over activation codes.
- It is built for one server. Rate limits, generator results and live connections stay in its memory.
- Attendance marks are not filled in from the QR attendance. The teacher enters them.

## Future plans

- Automated tests
- Email for activation codes and notices
- Online fee payment
- Daily backups

## Author

Rayhan Rahman, CSE, Batch 59, Metropolitan University, Sylhet.
GitHub: [rayhanrahmaan](https://github.com/rayhanrahmaan)

## More

- [Deployment guide](docs/deployment.md)
- [Demo script, 3 minutes](docs/demo-script.md)
- [Design guide](DESIGN.md)
- [Progress and decisions](PROGRESS.md)
