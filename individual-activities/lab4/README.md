# AccessBridge — SIA 101 Laboratory Activity 4

**Full-Stack Integration with Database, Pub/Sub, and Admin User Management**  
Name: **Mariel Kimberly B. Novio** · Course/Year & Section: **BSIT – 3E**  
Subject: **SIA 101 – System Integration and Architecture 1**

AccessBridge is a complete, database-backed role-based access control (RBAC) application built from scratch for Laboratory Activity 4. It combines a responsive browser frontend with Express, MySQL, bcrypt, JWT, Redis Pub/Sub, and Socket.IO.

## What works

- Public self-registration with a salted **bcrypt** password hash and a role **forced to `user`** on the server.
- Login with a signed **JWT** and server-selected redirect: `/admin.html`, `/staff.html`, or `/user.html`.
- `authenticateToken` (identity), `isAdmin` (administrative authorization), and the extra-credit `isStaff` middleware.
- Admin user management: list, read, create, edit name/email/role, and delete.
- Self-delete protection: an administrator cannot delete their own account (403).
- Self-service profile: update own name/email; changing a password requires a correct `currentPassword` checked against the stored hash.
- **Redis Publish/Subscribe**:
  - `user_login_events` → Socket.IO `user_logged_in` → live Admin login tracking.
  - `admin_broadcast` → Socket.IO `new_announcement` → instant Admin, Staff, and User updates.
- Automatic personalized/system greetings rendered from `localStorage` without another API request.
- **Extra Credit — Option C:** `GET /api/staff/data` allows only the `staff` role; admin and user tokens get 403.
- Automated 19-check regression suite covering API, MySQL, JWT roles, bcrypt, profile password verification, deletion rules, and Pub/Sub delivery.

## Screenshots and documentation

- **Final 14-page report:** [`documentation/SIA101-Lab-4-Novio-Documentation.pdf`](documentation/SIA101-Lab-4-Novio-Documentation.pdf) · [editable Word](documentation/SIA101-Lab-4-Novio-Documentation.docx)
- **18 evidence images:** [`evidence/screenshots/`](evidence/screenshots) — API responses, MySQL hash/deletion evidence, live Admin/User dashboards, role edit, staff-only access, profile update, and blocked self-deletion.
- **Postman Collection v2.1 (23 requests, 5 folders, 8 saved observed responses):** [`postman/SIA101_Lab4_AccessBridge.postman_collection.json`](postman/SIA101_Lab4_AccessBridge.postman_collection.json)
- **Actual captured transcript (sanitized):** [`evidence/api-evidence.json`](evidence/api-evidence.json)
- **Rendered API/MySQL report pages:** [`evidence/api-reports/`](evidence/api-reports)

## Project structure

```text
lab4-rbac-hub/
├── .env.example
├── package.json
├── package-lock.json
├── server.js
├── public/
│   ├── app.js
│   ├── style.css
│   ├── login.html
│   ├── admin.html
│   ├── staff.html
│   ├── user.html
│   └── profile.html
├── sql/schema.sql
├── tools/redis-broker.js
├── tests/api-smoke-test.js
├── postman/SIA101_Lab4_AccessBridge.postman_collection.json
├── documentation/SIA101-Lab-4-Novio-Documentation.docx / .pdf
└── evidence/
    ├── screenshots/ (18 PNG files)
    ├── api-reports/ (8 captured HTML reports)
    └── api-evidence.json
```

`node_modules/` and `.env` are intentionally ignored by Git. `.env.example` contains placeholders only.

## Requirements

- Node.js 18+ (built and tested on Node v24.21.0)
- MySQL 8+ or compatible MariaDB (tested on local MySQL at `127.0.0.1:3306`)
- Redis or Memurai Developer on port 6379 for production-style Pub/Sub

### About the local Redis verification

The server uses the official `node-redis` client. On the school laptop used for the activity, Windows Application Control blocked an unsigned downloaded Redis executable, and the Memurai MSI could not install its Windows service without administrator elevation. The project therefore includes `tools/redis-broker.js`, a small **development-only RESP2 broker** that implements the Pub/Sub subset required by the lab (`SUBSCRIBE`, `PUBLISH`, acknowledgements, `PING`, connection handshake).

The verification run used that broker on `127.0.0.1:6379`; the application still connected with `redis.createClient()` and published/received real channel messages. No application code needs to change when Memurai/Redis is available. The fallback does not persist data and is not intended for production. This limitation is disclosed in the report.

## Setup

1. Start MySQL and Redis/Memurai. If neither Redis nor Memurai is available, start the included fallback in a separate terminal:

   ```powershell
   npm run broker
   ```

2. Install dependencies:

   ```powershell
   npm install
   ```

3. Create a local environment file and set your own values:

   ```powershell
   Copy-Item .env.example .env
   ```

   ```dotenv
   PORT=3000
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=role_login_db
   JWT_SECRET=replace-with-your-own-long-random-secret
   REDIS_URL=redis://127.0.0.1:6379
   BCRYPT_ROUNDS=10
   ```

4. Create the database and tables:

   ```powershell
   mysql -h 127.0.0.1 -u root -p < sql/schema.sql
   ```

5. Start the application:

   ```powershell
   npm start
   ```

6. Open <http://localhost:3000>.

A healthy startup prints:

```text
MySQL pool ready for database role_login_db
Redis Pub/Sub connected at redis://127.0.0.1:6379
AccessBridge Lab 4 server running at http://localhost:3000
```

## Lab accounts used in the evidence run

These are local lab-only credentials, not real user secrets:

| Account | Password | Role in final browser evidence |
|---|---|---|
| `admin@lab.com` | `admin123` | Administrator |
| `maria@lab.com` | `user123` | Started User, edited to Staff, then promoted through Admin UI |

Registration always creates `user`. To create the first admin, register `admin@lab.com` through `POST /api/register`, then run:

```sql
UPDATE role_login_db.users SET role = 'admin' WHERE email = 'admin@lab.com';
```

During the browser run the Admin changed Maria to staff, Maria renamed herself to **Maria Santos**, and the self-delete test was blocked. `sql/schema.sql` resets all tables if you want a clean starting state.

## API summary

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Server, MySQL, Redis readiness |
| POST | `/api/register` | Public | Create `user`; ignores any injected role |
| POST | `/api/login` | Public | bcrypt check → JWT + redirect + login log + Redis event |
| GET | `/api/profile` | Any valid JWT | Current account from verified token |
| PUT | `/api/profile` | Any valid JWT | Own name/email; optional password change requires current password |
| GET | `/api/users` | Admin | List users (never passwords/hashes) |
| GET | `/api/users/:id` | Admin | Read one user |
| POST | `/api/users` | Admin | Create a user with a specified role |
| PUT | `/api/users/:id` | Admin | Update name/email/role |
| DELETE | `/api/users/:id` | Admin | Delete user; deleting own admin account is 403 |
| GET | `/api/announcements` | Any valid JWT | Durable announcement history |
| POST | `/api/broadcast` | Admin | Store + publish announcement via Redis |
| GET | `/api/login-logs` | Admin | Recent login history |
| GET | `/api/staff/data` | Staff only | Extra Credit C protected payload |

Status codes used deliberately: 200 success, 201 creation, 204 deleted, 400 validation, 401 authentication/wrong current password, 403 valid identity but insufficient role, 404 missing resource, 409 duplicate email.

## Testing

With the server running (and Redis/fallback broker active):

```powershell
npm test
```

The test creates temporary accounts, promotes a temporary admin directly in MySQL, verifies hashed storage, logs in each role, exercises the full CRUD path, checks the staff-only middleware with staff/admin/user tokens, tests wrong vs correct current password, verifies a Redis broadcast message is received, tests self-delete protection, then removes its test data. Observed result on December 31, 2026: **19 checks passed**.

The report also records the manual API evidence run: register admin 201, login JWT 200, no token 401, users with token 200, delete 204, MySQL before/after deletion, live login alert, live side-by-side broadcast, role edit to staff, staff-only 200, admin-on-staff 403, profile success, and self-delete 403.

## Security design notes

- Passwords are hashed with bcrypt cost 10 and never serialized.
- Public registration cannot choose a role.
- SQL values are passed through `pool.execute` placeholders; `DB_NAME` is checked against a safe identifier pattern.
- JWT expires after one hour. No token → 401; invalid/expired/signed-wrong token → 403.
- Admin routes require `authenticateToken` then `isAdmin`; staff route additionally requires `isStaff`.
- Profile and password updates use the JWT's user id, not a client-supplied id.
- Critical UI alerts are shown for backend blocks; UI hiding/redirecting is never the authorization boundary.
- For production: prefer HttpOnly/Secure cookie sessions or a refresh-token rotation design, add rate limiting, MFA for admins, audit trails, HTTPS, and current-role database checks on every request. These are discussed in the report.
