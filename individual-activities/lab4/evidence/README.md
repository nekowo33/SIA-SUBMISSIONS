# Lab 4 Evidence Index

All screenshots are 1600-pixel-wide PNGs captured from the actual running AccessBridge app or rendered directly from the captured HTTP/MySQL transcript on December 31, 2026.

| Screenshot | What it proves |
|---|---|
| `01_API_Register_Admin_201.png` | `POST /api/register` → 201; role forced to `user` |
| `02_API_Login_Admin_JWT_200.png` | `POST /api/login` → 200, JWT, role admin, redirect `/admin.html` (token masked for print) |
| `03_API_No_Token_401.png` | `GET /api/users` with no token → 401 |
| `04_API_Users_With_Token_200.png` | Admin token lists 3 users without password fields |
| `05_API_Delete_User_204.png` | Admin deletes user 3 → 204 No Content |
| `06_DB_Users_Hashed_Admin.png` | Live MySQL rows: bcrypt hashes, admin role after SQL promotion |
| `07_DB_After_Delete.png` | Live MySQL after delete: Noel gone, admin/Maria remain, login logs visible |
| `08_Admin_Dashboard_Live_Login_Alert.png` | Admin dashboard with system greeting + live “Maria signed in” event |
| `09_User_Dashboard_Welcome_Maria.png` | User dashboard with headline `Welcome, Maria!` and auto system greeting |
| `10_Broadcast_Admin_User_Side_by_Side.png` | Actual Admin + User windows side by side receiving same broadcast live |
| `10a_Admin_Broadcast_Sent.png` | Full-size Admin frame: sent message appears in history |
| `10b_User_Broadcast_Received_Live.png` | Full-size User frame: received broadcast + toast, no refresh |
| `11_Admin_Edited_Maria_To_Staff.png` | Admin UI edit succeeded; KPI and role badge show one staff member |
| `12_Staff_Dashboard_Maria.png` | New login after promotion redirects to staff.html |
| `13_ExtraCredit_StaffOnly_200.png` | Staff JWT → `GET /api/staff/data` HTTP 200 |
| `14_Profile_Updated.png` | Profile saved: Maria → Maria Santos; success banner |
| `15_Self_Delete_Blocked_403_Alert.png` | Admin self-deletion blocked with exact backend message |
| `16_API_Admin_StaffOnly_403.png` | Admin JWT on staff-only route → 403 Forbidden |

`api-reports/` contains the eight source HTML pages rendered into screenshots 01–07 and 16. `api-evidence.json` is a sanitized transcript (tokens masked/expired; hashes truncated only in JSON, full in the database screenshots as proof).

The API screenshots are an API test console built from the actual HTTP responses, not a claim that the Postman desktop window was photographed. The importable Postman v2.1 collection is in `../postman/`.
