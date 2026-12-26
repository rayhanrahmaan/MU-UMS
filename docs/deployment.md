# Deployment guide

This guide puts the app on [Render](https://render.com) with a free MongoDB Atlas cluster. Express serves the API and the
built client from one address, so one web service is enough. Other hosts work too when they run Node.js and allow
WebSockets.

The free plan suits a demo. The service sleeps after 15 minutes without traffic and needs about a minute to wake up.
Limits and page names can change, so compare with the [Render documentation](https://render.com/docs/free).

## 1. Prepare MongoDB Atlas

1. Create a free cluster in the [Atlas](https://www.mongodb.com/atlas) dashboard, near the region of your host.
2. Under **Database Access**, add a user for this app only. Give it `readWrite` on the database `ums` and nothing else.
   Use a long generated password.
3. Copy the connection string and put the user and password into it. Characters such as `@` or `/` in the password must
   be URL-encoded.

Use a separate cluster for the deployed app when your cluster also holds other projects.

## 2. Create the web service

1. In Render choose **New**, then **Web Service**, and connect the GitHub repository.
2. Fill in the form:

   | Field | Value |
   | --- | --- |
   | Language | Node |
   | Branch | `main` |
   | Region | Singapore is the nearest one to Bangladesh |
   | Build Command | `npm ci --include=dev && npm run build` |
   | Start Command | `npm start` |
   | Plan | Free |
   | Health check path, under Advanced | `/api/v1/health` |

3. Add the environment variables:

   | Name | Value |
   | --- | --- |
   | `NODE_VERSION` | `24` |
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | Your connection string |
   | `JWT_ACCESS_SECRET` | A new random value |
   | `TRANSCRIPT_SECRET` | Another new random value. Keep a copy in a safe place |
   | `PUBLIC_APP_URL` | The address of the service, such as `https://your-name.onrender.com` |
   | `TRUST_PROXY` | `1` for now. Step 4 checks it |

   Render sets `PORT` itself. Never reuse the secrets of your computer.

## 3. Let the host reach the database

Open the service in Render, then **Connect** and **Outbound**. Copy the address ranges into **Network Access** in Atlas.
Other customers of the same region share these ranges, so the strong database password still matters. Do not use
`0.0.0.0/0`, which opens the cluster to the whole internet.

Deploy again. The log shows `Server ready on port ..., production mode`. When it says that a setting is wrong, it names
the setting and never its value.

## 4. Check the number of proxies

The rate limits need the real address of each visitor.

1. Open the app and sign in once with a wrong password.
2. Find `Sign-in failed` in the log and compare its `ip` with your public address.
3. When they differ, raise `TRUST_PROXY` by one and try again. Stop at the first number that shows your address. A higher
   number lets visitors invent their address.

## 5. Create the administrator and the registrar

There is no public sign-up. The app has exactly one administrator and one registrar, and only the seed creates them. Demo
accounts are off in production.

First add the data to the deployed database. Set these on your computer in `server/.env`, only for this one run: the
`MONGODB_URI` of the deployed cluster, and four new values for `DEMO_ADMIN_PASSWORD`, `DEMO_REGISTRAR_PASSWORD`,
`DEMO_TEACHER_PASSWORD` and `DEMO_STUDENT_PASSWORD` that you use nowhere else. Run `npm run seed`, then restore your own
values. In Render set `ALLOW_DEMO_ACCOUNTS=true`.

**For a public demo** this is all. Everybody who knows the admin password is an administrator of the demo, so never store
data of real people in it. To set the demo passwords again, do the same run with `npm run seed:passwords`.

**For your own accounts** go on:

1. Sign in as `admin`. Open **Users**, then **Admin and staff**, and give both accounts a real name and a real email
   address. An account with an example.com address counts as a demo account.
2. Change the password of `admin`. Sign in as `registrar` and change that password too.
3. Set `ALLOW_DEMO_ACCOUNTS` back to `false`. Every account that still has an example.com address is locked out. Both office
   accounts keep working.
4. Add your teachers and students under **Users**, one by one or with a CSV file, and give each of them the activation
   code. Codes are shown only once. The CSV import offers them as a file. Delete this file after you have handed them out.

When a student or teacher forgets the password, create a new code under **Users**. The administrator and the registrar do
not use codes. When one of them forgets the password, do the run from above with `npm run seed:passwords`. It sets the
passwords of both accounts, whatever email address they have.

## 6. Check by hand

- The address starts with https and the login works. Reload the page. You stay signed in.
- Activate one account with its code on the login page. The code does not work a second time.
- Start live attendance as a teacher. A new code appears every 10 seconds.
- Open the scan page on a phone and allow the camera. The code is read.
- Download an admit card, issue a transcript and open its QR code.
- Generate a routine. The free plan has a slow processor, so it can leave more classes open than your computer does.

## When something fails

| What you see | Reason |
| --- | --- |
| `Could not connect to MongoDB` in the log | The address ranges, the user or the password in Atlas |
| The build cannot find `tsc` or `vite` | The build command has no `--include=dev` |
| You are signed out after each reload | The address does not start with https |
| The camera does not start | No https, or the camera is blocked for this site in the browser |
| The QR code opens a wrong address | `PUBLIC_APP_URL` |
| Many people are blocked at the same time | `TRUST_PROXY` is too low, so all of them count as one visitor |
| A new student cannot activate the account | The code is older than 14 days, was replaced or is used already. Create a new one |
| The first page needs a minute | The free service was asleep |

## Later

- A push to `main` starts a new deployment. Open tabs then ask for a reload.
- A changed `JWT_ACCESS_SECRET` renews all access tokens. A changed `TRANSCRIPT_SECRET` breaks every issued transcript.
- Free Atlas clusters have no automatic backups. Export the database `ums` before large changes.
