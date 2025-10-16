
# Lesson Feedback (Next.js, Pages Router)

> Small internal web app for tutors to send lesson feedback to parents. Uses Google Sheets (published as CSV) for contacts and curriculum.

## What changed vs your prototype

- **Deterministic startup data load**: contacts + curriculum are fetched on *first page load* from `NEXT_PUBLIC_*` envs. If those are not defined at build-time, the client falls back to **`/api/public-env`** to read real envs at runtime (works with static optimization).
- **No sample data**: UI renders a loading state until CSVs arrive. No demo rows or placeholder templates once sheets load.
- **Cache-busted fetching**: every CSV request appends `?cb=TIMESTAMP` to avoid stale caches on Vercel/CDN.
- **Robust CSV parser**: handles CRLF/CR/LF, quoted cells with commas, case-insensitive headers, and extra whitespace. Only required columns are consumed; extras are ignored.
- **Strand normalization**: removes a leading `"The "` so `"The Art of Reading and Writing"` matches dropdown value `"Art of Reading and Writing"`.
- **Auto-refresh (optional)**: set `NEXT_PUBLIC_SHEET_REFRESH_MS` to re-fetch both sheets on an interval and live-update the UI.
- **Contacts admin**: Merge/Replace from a provided CSV URL; optional “Remember contacts link on this device” saved to `localStorage`.
- **Auth gate**: `/login` page and `middleware.js` redirect unauthenticated users. `/api/login` and `/api/logout` set/clear an HttpOnly cookie.
- **Email sending**: `/api/send-feedback` via Nodemailer (Gmail). Subject and greeting follow your spec.

## File tree

```
.
├─ .env.example
├─ README.md
├─ middleware.js
├─ next.config.js
├─ package.json
├─ styles.css
├─ public/
│  └─ logo.svg
├─ lib/
│  ├─ csv.js
│  ├─ data-context.js
│  └─ env.js
└─ pages/
   ├─ _app.js
   ├─ index.js
   ├─ login.js
   └─ api/
      ├─ login.js
      ├─ logout.js
      ├─ public-env.js
      └─ send-feedback.js
```

> **Note**: Route paths match your original project (`pages` router).

## Environment variables

| Name | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_CONTACTS_CSV_URL` | ✅ | Published CSV for **Contacts** (`id, firstName, lastName, parentName, parentEmail, years`). |
| `NEXT_PUBLIC_CURRICULUM_CSV_URL` | ✅ | Published CSV for **Curriculum** (`year, subject, strand, lesson, topic, template1, template2, template3`). |
| `NEXT_PUBLIC_SHEET_REFRESH_MS` | ⭕ | Milliseconds; when `> 0` the app periodically re-fetches both CSVs (with cache-buster) and hot-updates. |
| `TUTOR_PASSWORD` | ✅ | Password for `/login`. |
| `MAIL_USER` | ✅ | Gmail address (use an **App Password**). |
| `MAIL_PASS` | ✅ | Gmail App Password. |
| `REPLY_TO` | ⭕ | Optional reply-to address. |

### CSV expectations

- **Contacts** headers are case-insensitive: `id, firstName, lastName, parentName, parentEmail, years`. Extra columns are ignored.
- `years` may be delimited by `|` or `,` (e.g., `Year 3|Year 4` or `Year 3, Year 4`).
- **Curriculum** headers are case-insensitive: `year, subject, strand, lesson, topic, template1, template2, template3`.
- Leading `"The "` is stripped from `strand` to normalize values (e.g., `"The Art of Reading and Writing"` → `"Art of Reading and Writing"`).

## Acceptance test checklist

- With only env vars set (no manual inputs), load `/`:
  - Top banner shows “Using Google Sheets (read at …)” with both sheet URLs.
  - Contacts dropdown is populated from your contacts sheet.
  - Selecting Year → Subject → Strand → Lesson shows topic and **3 templates** from the curriculum sheet.
- Change a template in the sheet, set `NEXT_PUBLIC_SHEET_REFRESH_MS=30000`, and wait; the page updates without redeploy.
- “Use this” fills preview with `{name}` and `{topic}` substituted.
- `/api/send-feedback` sends a real email (use test addresses).
- `/login` rejects wrong password, accepts correct, sets auth cookie; middleware redirects unauthenticated users to `/login`.

## Deploying to Vercel

1. Create a new Vercel project from this repo ZIP.
2. Add the **Environment Variables** above in Vercel → Project Settings → Environment Variables (for *Production*, and optionally *Preview*/*Development*).
3. Deploy. The first page load will fetch env via `process.env` (build-time) or fall back to **`/api/public-env`** (runtime), then load both CSVs automatically.

### Local dev

```bash
cp .env.example .env.local
# fill in your envs
npm install
npm run dev
```

Open http://localhost:3000 and log in with `TUTOR_PASSWORD`.

## Notes

- If either public env is absent on the client (due to static optimization), `/api/public-env` is called to recover real values.
- CSV requests always include a `?cb=TIMESTAMP` cache-buster to avoid stale edge caches.
- The contacts “Remember link” only affects **contacts** and is stored in `localStorage` as `contacts_csv_url`.
- Security: This is an internal tool. Auth cookie uses a simple hash of `TUTOR_PASSWORD` for verification by `middleware.js`.
