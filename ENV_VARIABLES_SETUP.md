# Bhumi-Go Security, Hash Credentials & Email Service Setup

Zero passwords, API keys, or webhook secrets are stored in `index.html`, `js/`, or compiled frontend assets. Set these variables in your server environment (AI Studio Secrets / Hosting Dashboard).

## Step 1: Ready-to-Copy Environment Variables

| Variable Name | Value / Format | Purpose |
|---|---|---|
| `ADMIN_USERNAME` | `SAANVI-BABY` | Master Admin username (matches Admin Gate) |
| `ADMIN_PASSWORD_HASH` | `$2b$12$PCCFWn8NaquZr.3gX8d8POkVoc8cr708oY7twM1omVsUFenhX/lfO` | Salted bcrypt (cost 12) hash of `@SAANVI-27` |
| `ADMIN_ALERT_EMAIL` | `ritikraj3405328@gmail.com` | Admin security alerts & Google login match |
| `EMAIL_WEBHOOK_SECRET` | `BHUMIGO-SAANVI-9661-27` *(or your own random 32-char token)* | Shared server-to-Apps-Script authentication secret |
| `EMAIL_WEBHOOK_URL` | `https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec` | Deployed Google Apps Script `/exec` Web App URL |
| `FIREBASE_WEB_CONFIG` | `{"apiKey":"...","authDomain":"...","projectId":"..."}` | Public Firebase Web SDK config JSON |
| `SESSION_SIGNING_SECRET` | *(32+ char random string)* | HMAC-SHA256 signing key for admin sessions |

> Note: `$2b$12$PCCFWn8NaquZr.3gX8d8POkVoc8cr708oY7twM1omVsUFenhX/lfO` is the salted bcrypt hash of your password `@SAANVI-27`. Never put the plain password in source files.

## Step 2: Deploy `Code.gs` in Google Apps Script (Inbox Delivery, Not Spam)

1. Open [Google Apps Script](https://script.google.com) signed in as `ritikraj3405328@gmail.com`.
2. Paste the contents of `Code.gs` from this repository and click **Save**.
3. Open **Project Settings -> Script Properties -> Add script property**:
   - **Property**: `WEBHOOK_SECRET`
   - **Value**: exact same value as `EMAIL_WEBHOOK_SECRET` in your server environment.
4. Click **Deploy -> Manage deployments -> Edit (pencil icon) -> Version: New version**.
5. Set **Execute as**: `Me (ritikraj3405328@gmail.com)` and **Who has access**: `Anyone`.
6. Click **Deploy** and copy the `/exec` URL into `EMAIL_WEBHOOK_URL`.

## Why Emails Land in Inbox (Anti-Spam Design)

- Sent from your authenticated Gmail account via `MailApp.sendEmail` with proper `replyTo` and clean sender name (`Bhumi-Go`).
- Includes both responsive HTML and clean plain-text `body` fallback.
- Avoids spam trigger words, URL shorteners, and all-caps subjects.
- Server-side `/api/send-email` validates email syntax, strips header injection characters, and never exposes `EMAIL_WEBHOOK_URL` or `EMAIL_WEBHOOK_SECRET` to the browser.
