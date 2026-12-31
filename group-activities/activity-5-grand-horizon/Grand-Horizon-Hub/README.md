# Grand Horizon Hotel Management System

SIA 101 — System Integration and Architecture 1, Activity 5 (Grand Horizon Hotel)

This is the working source code used for the activity's live test run. It connects three isolated MySQL databases — `pms_db` (PMS), `pos_db` (POS) and `mdm_db` (MDM/sync events) — through an Express API and Socket.IO dashboard.

## Requirements

- Node.js 18 LTS or newer (tested with v24.21.0)
- npm 9 or newer (tested with v11.19.0)
- MySQL 8+ or a compatible MariaDB server (tested against local XAMPP MariaDB 10.4.32)
- A modern browser

## Run locally

1. Start the MySQL server.
2. From this directory install dependencies:

   ```powershell
   npm install
   ```

3. Review `.env`. The supplied file expects `root` with an empty password on `localhost:3306` and port `3000`:

   ```dotenv
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASS=
   ```

   Change these values to match your local MySQL credentials. Do not publish real credentials.
4. Import the seed schema. This drops and recreates only `pms_db`, `pos_db` and `mdm_db`:

   ```powershell
   mysql -u root -p < sql/setup.sql
   ```

5. Start the server:

   ```powershell
   npm start
   ```

6. Open <http://localhost:3000> in a browser.

The dashboard loads Chart.js from a public CDN in `public/index.html`, so an internet connection is needed for the two dashboard charts. The API, tests and other views work without it.

## Important behavior observed during testing

- `findBestGuestMatch()` passes names directly to `string-similarity` with threshold `0.55`. In this build the comparison is case-sensitive: all-caps `ROBERT SMITH` and `MICHAEL SCOTT` score 0% against title-case PMS names. Task 11's actual responses are partial failures, not the success examples in the handout.
- The ETL uses a 0.40 threshold independently for each PMS guest. This produces two "golden" records for Bob Smith (IDs 1 and 18), each carrying the same $195 spend, and flags uppercase `JOSE GARCIA` and `SMITH` as orphans.
- `/api/reset` clears folios, non-seed POS transactions, golden records and sync events, but it does not remove test bookings/guests or restore room status. Use `sql/setup.sql` for a full seed restore.
- The Tasks 9 demo guest IDs 9 and 18 have no active reservation, so `/api/checkout/9` and `/api/checkout/18` return HTTP 404.
