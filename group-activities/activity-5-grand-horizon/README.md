# SIA 101 — Activity 5 Submission Package

**Student:** Mariel Kimberly B. Novio (group worksheet also lists Princess Gabrielle C. Torres and Pauline Mae A. Gallamora)  
**Course / Section:** BSIT-3E — SIA 101, System Integration and Architecture 1  
**Instructor:** Ralph Michael Parane Edralin  
**Date:** December 31, 2026

This package completes the required Activity 5 deliverables. Read the “Verified findings that differ from the handout” section before submitting so the observed outputs are not mistaken for errors.

## What is included

| Deliverable | File(s) |
|---|---|
| 1. Complete source code (URL/Zip) | `Grand-Horizon-Hub/` working source; `Grand-Horizon-Hub-Source.zip` clean source archive (no `node_modules`) |
| 2. Required screenshots | `Screenshots/` — 26 PNGs covering all 15 requested screenshot categories |
| 3. Laboratory worksheet, all tasks completed | `Laboratory Worksheet/Novio_Mariel_Kimberly_SIA101_Activity5_Laboratory_Worksheet.docx` and `.pdf` (100 pages, including the provided manual/code) |
| 4. Reflection paper, 8 questions answered | `Reflection Paper/Novio_Mariel_Kimberly_SIA101_Activity5_Reflection_Paper.docx` and `.pdf` (7 pages, about 3,400 words) |
| Task 11 API evidence | `API Tester/SIA101_Activity5_Task11.postman_collection.json` (Collection v2.1, five requests, saved real responses), three HTML report pages, observed JSON |
| Reproducibility | `Test Evidence/Verified_Test_Run_Results.json`, `Test Evidence/screenshots_manifest.json` |

**Not attempted:** Task 12 (+15 bonus). The five required deliverables above are complete without it.

## Recommended final ZIP name

`Novio_Mariel_Kimberly_SIA101_Activity5.zip`

The ZIP at the workspace root uses this name and contains this entire `submission` folder.

## Verified findings that differ from the handout’s illustrative values

The worksheet, reflection paper and API examples record the **actual outputs** of the running application. Several differ from the values suggested in the instructions:

1. **Fuzzy matching is case-sensitive.** In Task 11, `ROBERT SMITH` and `MICHAEL SCOTT` scored **0%** against title-case PMS names and failed the 0.55 threshold. They returned HTTP 200 with `success: "partial"`: $80 and $120 stayed in POS. `Micheal Scott` matched Michael Scott at **73%**, not 92%, and added $95. Bob’s folio stayed $0 and Michael’s became $95, rather than $80 and $215.
2. **ETL flagged 8 orphans, not 5.** The five intended seed orphans still total $275; the extra three are uppercase `JOSE GARCIA` ($15), uppercase `SMITH` ($25), and the new Task 3 Jim Halpert charge ($35). Total flagged value: **$350**.
3. **The ETL created two golden records for Bob Smith (PMS IDs 1 and 18), each showing $195 spend at 44% confidence.** This is direct evidence of duplicate identity and over-permissive matching, and is analyzed in the reflection.
4. **Task 9 guest IDs 9 and 18 have no active reservation.** `/api/checkout/9` and `/api/checkout/18` returned HTTP 404, so no room rate or receipt total exists for them. Guest 1 Bob Smith returned a valid receipt with grand total **$540**; Sarah Connor returned **$605** (room $480 + live folio $125); MDM POS spend for Sarah was $160, so the two figures were not equal.
5. **Task 8 unsafe race ended at $50, not $75.** Expected +$125, actual +$50; the $75 write was overwritten. The safe atomic run correctly ended at **$125**.
6. **Reset is only a partial reset.** After the Task 4 booking exists, reset preserves the 20 seed guests, 15 seed reservations and 25 seed POS rows, but also retains test guest ID 21 and reservation ID 16, and room 105 remains Occupied. Observed verification: **21 guests, 16 reservations, 25 seed POS rows, 0 golden records**. This is reported in Task 11.1 as observed, not as the handout’s expected 20/15/25/0.

These are genuine behaviors of the provided build, not transcription errors. The worksheet includes a correct answer for the misplaced Yes/No answer in the partially completed Task 3 section and expands Task 6 from five to eight orphan rows.

## Screenshot index

| File(s) | Required evidence |
|---|---|
| `01_Dashboard_KPIs_and_Charts.png` | Dashboard with KPI cards and both charts |
| `02_Bookings_15_Seeded_Reservations.png` | Bookings with 15 seeded reservations |
| `03_Rooms_Color_Coded_Statuses.png` | Rooms grid, color-coded statuses |
| `04_...`, `05_...` | Task 2 Sarah Connor POS success and green sync events |
| `06_...`, `07_...` | Task 3 Jim Halpert $35 failure and red SYNC_FAILED |
| `08_...` | Task 4 new booking toast ($360, 3 nights) |
| `09_...`, `10_...` | Task 4 check-in success and POS list including Maria Test |
| `11a`–`11f` | Task 5 A–F fuzzy results, one screenshot each |
| `12_...` | Task 6 ETL completion toast: 21 processed, 8 orphans |
| `13_...` | Task 6 MDM golden records table |
| `14_...`, `15_...` | Task 7 completed 15-row data-quality table (two pages of worksheet PDF) |
| `16_...`, `17_...` | Task 8 unsafe lost update and safe atomic race |
| `18_...` | Task 9 checkout receipt JSON, fully expanded |
| `19_...`, `20_...`, `21_...` | Task 11 actual external-charge results, sync-log verification, PMS folio verification |

### Capture notes

- Screenshots were captured from the running localhost app in an isolated headless Edge session. The app source is unchanged.
- Because the public Chart.js CDN was unreachable from the isolated browser, the baseline dashboard screenshot uses a local offline chart-compatible renderer for its two canvases. The KPI values and both chart datasets came from the live application APIs. This affects only the chart drawing in the screenshot session; it does not change any task result or source code.
- Task 11 screenshots are from an equivalent local API test report, not the Postman desktop UI. The exported Collection v2.1 JSON contains all five requested requests and saved actual responses and can be imported into Postman.
- Task 7 evidence is the rendered completed table from the worksheet PDF (pages 75–76), including the repeated header and all 15 findings.

## How to open and print

- For printing, use the PDF versions: worksheet is 100 pages; reflection paper is 7 pages. The worksheet PDF retains the provided source-code manual plus the completed tasks and reflection section.
- Submit the clean `Grand-Horizon-Hub-Source.zip` if the LMS asks for a source ZIP; `node_modules` is intentionally excluded. To run: Node.js 18+, MySQL 8, import `sql/setup.sql` with the MySQL client, check `.env`, run `npm install`, then `npm start` and open `http://localhost:3000`.
- The app was tested against a local XAMPP MariaDB 10.4 instance compatible with the activity schema. The project still uses the original source code and original package.json.
