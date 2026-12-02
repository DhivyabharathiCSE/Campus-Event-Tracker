# Deploying Campus Event Tracker

This app has three pieces:

| Piece    | Technology            | Recommended host |
| -------- | --------------------- | ---------------- |
| Frontend | React + Vite (static) | **Vercel**       |
| Backend  | Node.js + Express     | **Render**       |
| Database | MySQL 8               | **Aiven** (free MySQL) |

> Render no longer offers managed MySQL for new services, so the database is
> on Aiven. Railway is a good alternative if you want backend + MySQL in one
> place (see the last section).

Everything below assumes the code is pushed to
`https://github.com/DhivyabharathiCSE/Campus-Event-Tracker`.

---

## 1. Create the MySQL database (Aiven)

1. Sign up at <https://aiven.io> and create a **MySQL** service (free plan).
2. Pick a region close to you (e.g. Google `asia-south1` / Mumbai).
3. Once running, copy these from the service **Overview → Connection information**:
   - Host
   - Port
   - User (usually `avnadmin`)
   - Password
   - Database name (usually `defaultdb`)
4. Download the **CA certificate** (`ca.pem`) — needed if you keep TLS
   verification on. The Render blueprint disables verification by default, so
   this is optional.
5. Import the schema and seed data from this machine:

   ```powershell
   $env:MYSQL_PWD = "<aiven-password>"
   mysql -h <host> -P <port> -u avnadmin --ssl-mode=REQUIRED < database/schema.sql
   mysql -h <host> -P <port> -u avnadmin --ssl-mode=REQUIRED < database/seed.sql
   ```

   If Aiven does not let you create the `campus_event_tracker` database, create
   it in the Aiven console and remove/adjust the `CREATE DATABASE` and `USE`
   lines at the top of `schema.sql` and `seed.sql`, then set `DB_NAME` to that
   database name (e.g. `defaultdb`).

   > Demo logins after seeding: `admin@campus.com` / `Admin@123` and
   > `harish@campus.com` / `Student@123`.

---

## 2. Deploy the backend (Render)

1. Sign up at <https://render.com> with GitHub.
2. **New → Blueprint**, connect the `Campus-Event-Tracker` repo. Render reads
   `render.yaml` and creates the `campus-event-tracker-api` web service.
3. Fill the environment variables marked `sync: false`:
   - `DB_HOST`, `DB_USER`, `DB_PASSWORD` — from Aiven
   - `DB_PORT` — from Aiven (usually `20726` or similar, not always 3306)
   - `FRONTEND_URL` — leave a placeholder for now, e.g. `https://example.vercel.app`
     (update it in step 4)
   - `DB_NAME` — the Aiven database that holds the tables
   - `DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=false` are already set
   - `JWT_SECRET` is generated automatically
4. Deploy. Verify:
   - `https://campus-event-tracker-api.onrender.com/api/health` returns
     `{"success":true,...}`
   - Render logs show `MySQL connected successfully.`

> Free Render services sleep after ~15 minutes of inactivity; the first request
> after that is slow (30–60 s).

---

## 3. Deploy the frontend (Vercel)

1. Sign up at <https://vercel.com> with GitHub.
2. **Add New → Project**, import the same repo.
3. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add an environment variable:
   - `VITE_API_URL` = `https://campus-event-tracker-api.onrender.com/api`
5. Deploy. Vercel gives you a URL like
   `https://campus-event-tracker.vercel.app`.

---

## 4. Connect the two

Back in **Render → campus-event-tracker-api → Environment**, set:

```
FRONTEND_URL=https://campus-event-tracker.vercel.app
```

Save and let Render redeploy. CORS now allows only your Vercel site.

Test: open the Vercel URL, log in with `admin@campus.com` / `Admin@123`.

---

## Alternative: Railway for backend + MySQL

1. Create a Railway project, add a **MySQL** database.
2. Add a service from the GitHub repo, set **Root Directory** to `backend`.
3. Railway exposes `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`,
   `MYSQLDATABASE`. Map them to `DB_HOST`, `DB_PORT`, `DB_USER`,
   `DB_PASSWORD`, `DB_NAME` (or set `DB_*` directly from the MySQL service
   values). Set `DB_SSL=false` unless Railway requires TLS.
4. Import `database/schema.sql` and `database/seed.sql` with the Railway
   connection details.
5. Keep the frontend on Vercel as in step 3.

---

## Local development (unchanged)

```powershell
# backend
cd backend
npm install
Copy-Item .env.example .env   # fill in your local MySQL password
npm start

# frontend (second terminal)
cd frontend
npm install
npm run dev
```

If you change `frontend/.env` later, restart `npm run dev`.
