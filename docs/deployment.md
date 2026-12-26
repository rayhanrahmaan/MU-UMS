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

## 5. Create the first account

There is no public sign-up, and demo accounts are off in production.

**For a public demo** set these on your computer in `server/.env`, only for this one run: the `MONGODB_URI` of the
deployed cluster and a new `DEMO_PASSWORD` that you use nowhere else. Run `npm run seed`, then restore your own values.
In Render set `ALLOW_DEMO_ACCOUNTS=true`. Everybody who knows the password is then an administrator of the demo, so never
store data of real people in it.

**For your own accounts** do the same, sign in as `admin` and create an administrator with your real email address under
**Users**. Sign in with that account and change its password. Then set `ALLOW_DEMO_ACCOUNTS` back to `false`. Every demo
account is locked out again.

## 6. Check by hand

- The address starts with https and the login works. Reload the page. You stay signed in.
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
| The first page needs a minute | The free service was asleep |

## Later

- A push to `main` starts a new deployment. Open tabs then ask for a reload.
- A changed `JWT_ACCESS_SECRET` renews all access tokens. A changed `TRANSCRIPT_SECRET` breaks every issued transcript.
- Free Atlas clusters have no automatic backups. Export the database `ums` before large changes.
