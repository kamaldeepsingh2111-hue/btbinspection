# BTB Inspection App on Replit (Node + Express)

This repo hosts a single-page inspection app and a tiny Express server that proxies submissions to your Google Sheets Apps Script webhook.

## Quick start
1) Create a new **Node.js** repl.
2) Upload all files (`package.json`, `index.js`, folder `public/`).
3) In Replit **Secrets** add:
   - `GOOGLE_APPS_SCRIPT_WEBHOOK` = your `/exec` URL (from Apps Script deployment).
4) Click **Run**. Visit the webview URL. Submit a test. Check your **Submissions** sheet.

## Why a proxy?
- Browsers enforce CORS for cross-origin `fetch`. By posting from the server (`/api/submit`) to Apps Script, you avoid CORS issues and can read responses.
- You can also add auth, PDF generation, file uploads to Drive later here.
