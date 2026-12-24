# Project rules
School registration and transfer platform. Specs are in docs/. Follow them exactly.
- Stack, do not replace: Laravel API, PostgreSQL, React + Vite + React Router, Leaflet. Never use Node/Express for the backend.
- One Laravel app: React lives in resources/js and is served by Laravel from the same origin and port.
- The only app is the Laravel app in artifacts/school-registration. All backend and frontend code goes there. Do not create another app, API server or package.
- Auth: Laravel Sanctum bearer tokens, stored in sessionStorage.
- All status changes go through app/Services/ApplicationWorkflow.php inside DB::transaction.
- UI: Arabic, RTL, IBM Plex Sans Arabic, primary #0F6E56. Match design/ when it exists.
- Fake data only. No government logos.
- Do only the current step. No extra features, packages or refactors.
- Never delete or overwrite docs/, design/ or replit.md.
- Do not publish or deploy. Do not run long browser test sessions.
- If the same error remains after two attempts, stop and report the exact error.
- Finish with: files changed, checks passed, checks failed.
