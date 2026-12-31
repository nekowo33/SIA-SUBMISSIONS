# Lab 3 Source Code — Role-Based Login System

These are the two completed Lab 3 source snapshots recovered from the `1st Sem 3rd Year` VS Code workspace. Dependency folders (`node_modules`) were intentionally excluded from Git.

## Part 1 — REST API CRUD and Role-Based Login

Folder: [`part-1/`](part-1)

- Express server with an in-memory `users` array.
- Password hashing and role-based login (`admin`, `staff`, `user`).
- Server-controlled `redirectTo` destination after login.
- CRUD endpoints for users: list, create, view, update, and delete.
- Browser pages for login plus separate admin, staff, and user dashboards.
- Dependencies recorded in `package.json`: `express`, `bcrypt`, and `bcryptjs`.

This corresponds to the initial Lab 3 documentation in `../../documentation/SIA101-Lab-3-Novio-Documentation.pdf`.

## Part 3 — Complete Role-Based Login System (final)

Folder: [`part-3/`](part-3)

- Final Express server with in-memory users and the original role-based login/CRUD flow.
- Public self-registration endpoint and page (`POST /api/register`, `register.html`).
- Self-service profile page and update endpoint (`PUT /api/profile/:id`, `profile.html`).
- Admin, staff, and user dashboards retained and updated for the final activity.
- Dependency recorded in `package.json`: `express`.

This corresponds to the final documentation in `../../documentation/SIA101-Lab-3-Part-3-Novio-Documentation.pdf`.

## Run either snapshot

From the chosen folder (`part-1` or `part-3`):

```powershell
npm install
npm start
```

Open the local URL printed by the server. Because the users are stored in memory, restarting the server clears accounts created during the session. These snapshots use local hashed/in-memory lab data only; they do not include any real credentials.
