# SIA 101 Final Submissions

**Name:** Mariel Kimberly B. Novio  
**Course / Year & Section:** BSIT–3E  
**Subject:** System Integration and Architecture 1 (SIA 101)  
**Instructor:** Ralph Michael Parane Edralin

This repository consolidates my completed SIA 101 outputs from Activities 1–7. Individual and group work are kept separate, with editable Word files, print-ready PDFs, source code, deployment notes and testing evidence. The layout follows the same idea as the provided `SIA101-Final-Submission` reference repository: a README index, module assessments under one folder, and each lab/activity in its own folder with its documentation, evidence, and source code.

## Individual Activities

### Module Assessments (Essays)

| Module | Status | Files |
|---|---|---|
| Module 1 | Available | [Word](individual-activities/essays/module-1/SIA101-Module-1-Essay.docx) · [PDF](individual-activities/essays/module-1/SIA101-Module-1-Assessment-Novio.pdf) |
| Module 2 | Available | [Word](individual-activities/essays/module-2/SIA101-Module-2-Essay.docx) · [PDF](individual-activities/essays/module-2/SIA101-Module-2-Assessment-Novio.pdf) |
| Module 3 | Available — completed December 31, 2026 | [Word](individual-activities/essays/module-3/SIA101-Module-3-Assessment-Novio.docx) · [PDF](individual-activities/essays/module-3/SIA101-Module-3-Assessment-Novio.pdf) — five original essay responses on Request-Response and Publish-Subscribe integration patterns |
| Module 4 | Available | [Word](individual-activities/essays/module-4/SIA101-Module-4-Assessment-Novio.docx) · [PDF](individual-activities/essays/module-4/SIA101-Module-4-Assessment-Novio.pdf) |
| Module 5 | Available — completed December 31, 2026 | [Word](individual-activities/essays/module-5/SIA101-Module-5-Assessment-Novio.docx) · [PDF](individual-activities/essays/module-5/SIA101-Module-5-Assessment-Novio.pdf) — ten original essay responses on Cloud Integration and Hybrid Architectures |
| Module 6 | Available | [Word](individual-activities/essays/module-6/SIA101-Module-6-Assessment-Novio.docx) · [PDF](individual-activities/essays/module-6/SIA101-Module-6-Assessment-Novio.pdf) |
| Module 7 | Available | [Word](individual-activities/essays/module-7/SIA101-Module-7-Assessment-Novio.docx) · [PDF](individual-activities/essays/module-7/SIA101-Module-7-Assessment-Novio.pdf) |

### Laboratory Activities

| Activity | Status | Documentation | Source code |
|---|---|---|---|
| Lab 1 — Building Your First System Integration | Available | [Documentation PDF](individual-activities/lab1/documentation/SIA101-Lab-1-Novio-Documentation.pdf) | [Source](individual-activities/lab1/source) — Node.js gateway, Python worker, calculator page (from the original `nekowo33/calcu` repository) |
| Lab 2 — Hub-and-Spoke API Integration | Available | [Documentation PDF](individual-activities/lab2/documentation/SIA101-Lab-2-Novio-Documentation.pdf) | [Source](individual-activities/lab2/source) — API gateway and User, Product, and Order services (from the original `nekowo33/Lab2-hubspoke` repository) |
| Lab 3 — Role-Based Login System with REST API CRUD | Available | [Initial documentation Word](individual-activities/lab3/documentation/SIA101-Lab-3-Novio-Documentation.docx) · [PDF](individual-activities/lab3/documentation/SIA101-Lab-3-Novio-Documentation.pdf) · [Final Part 3 Word](individual-activities/lab3/documentation/SIA101-Lab-3-Part-3-Novio-Documentation.docx) · [PDF](individual-activities/lab3/documentation/SIA101-Lab-3-Part-3-Novio-Documentation.pdf) | [Initial Lab 3 source](individual-activities/lab3/source/part-1) — REST API CRUD and role-based login · [Final Part 3 source](individual-activities/lab3/source/part-3) — registration, self-service profile, and admin management. Both complete source snapshots were recovered from the hidden VS Code course workspace. |
| Lab 4 — Full-Stack Integration with Database, Pub/Sub, and Admin User Management | Available — completed December 31, 2026 | [Final 14-page report Word](individual-activities/lab4/documentation/SIA101-Lab-4-Novio-Documentation.docx) · [PDF](individual-activities/lab4/documentation/SIA101-Lab-4-Novio-Documentation.pdf) · [Technical implementation guide](individual-activities/lab4/documentation/Lab-4-Technical-Implementation-Guide.pdf) | [Complete AccessBridge project](individual-activities/lab4): Express, MySQL, bcrypt, JWT, Redis Pub/Sub, Socket.IO, admin CRUD, verified password updates, extra-credit staff middleware, 19-check test suite, Postman collection, 18 evidence images and full reflections. |

## Group Activities

| Activity | Group output | Included here |
|---|---|---|
| Activity 5 — Grand Horizon Hotel Management System | **Mariel Kimberly B. Novio, Princess Gabrielle C. Torres, Pauline Mae A. Gallamora** | [Complete Activity 5 package](group-activities/activity-5-grand-horizon/README.md): completed worksheet, eight-question reflection paper, 26 screenshots, Postman collection/API evidence, full source code, and tests |
| Activity 6 — Module 6: Enterprise Service Bus (ESB) and Integration Frameworks | **Gallamora, Novio, and Torres** — ShopSphere ESB Design Project | [Group PDF](group-activities/activity-6-shopsphere-esb/SIA101_Module6_GroupNumber_Gallamora_Novio_Torres.pdf) — written explanation, design, presentation, and roles for the three members |
| Activity 7 — ThreadSync Hybrid Cloud Apparel Retail System | Included as a joint/group Activity 7 output | [Activity 7 PDF](group-activities/activity-7-threads-sync/ThreadSync-Lab.pdf) and [authorship note](group-activities/activity-7-threads-sync/AUTHORSHIP_AND_SOURCE.md). The cover page names Pauline Mae Gallamora and links to her project repositories; that attribution is preserved. |

## Repository Notes

- **Completion status:** All individual module assessments (1–7), individual Labs 1–4, and group Activities 5–7 now have artifacts in this repository. Module 3 and Module 5 were completed on December 31, 2026; the Module 3 questions were authored around the course’s Module 3 Request-Response and Publish-Subscribe topics because no official Module 3 question sheet was available in the local files. Lab 4 was built and tested from scratch against its activity manual.
- **Attribution:** Individual files name Mariel Kimberly B. Novio where the author is identified. Activity 5 and Activity 6 name all group members. Activity 7's authorship and project links are retained exactly as shown in the supplied PDF.
- **Source and credentials:** `node_modules/`, `.env`, logs, and operating-system junk are ignored. Activity 5 and Lab 4 include blank `.env.example` files; no real database password or API secret is committed.
- **Formats:** Word files are editable copies. PDFs were included as provided or converted from the final Word files for convenient printing. Activity 5 and Lab 4 each include their own detailed guides, verification results, and source.

**Repository:** <https://github.com/nekowo33/SIA-SUBMISSIONS>
