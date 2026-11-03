# Clarity

A personal finance dashboard for expenses in INR, backed by Neon. Each account has its own saved expenses, loan plans and private documents. Monthly analytics and summaries use the saved transactions. New accounts start empty.

## Run locally

```bash
npm install --allow-remote=root
neon login
neon deploy --env .env.local
npm run db:migrate
npm run dev
```

Open `http://localhost:3000/auth/sign-up` to create an account, or `/auth/sign-in` to return. On Windows PowerShell, use `npm.cmd` and `neon.cmd` if script execution is disabled.

## Backend

The workspace is linked to project `still-math-42368226`, branch `production`, in `aws-ap-southeast-1`. `neon.ts` declares Neon Auth, the private `assets` bucket, and the finance Function. The original Function slug is `hello`; its deployed implementation is now `backend/index.ts`.

- **Postgres:** Drizzle with a reusable `pg` pool in Neon Functions. Expense amounts use `numeric(12,2)`. Every read and mutation is scoped to the authenticated user.
- **Auth:** Managed Neon Auth, email/password sign-up and sign-in, sign-out, session restoration, and email-code reset/verification screens. Protected pages and API routes check sessions.
- **Functions:** Next.js forwards authenticated requests to the Function with a user JWT and a server-only origin secret. The Function verifies the signature, issuer, audience and expiry before accessing data.
- **Object Storage:** Uploaded originals are saved privately, with metadata in Postgres. Downloads use short-lived signed URLs. Deleting a file does not remove expenses already reviewed and saved.
- **AI:** Direct Gemini API calls from authenticated Next.js server routes. Neon AI Gateway remains disabled at the owner's request because the organization's Free plan cannot provision it.

`neon deploy` pulls managed connection variables into the ignored `.env.local`. Keep `NEON_AUTH_COOKIE_SECRET` and `ORIGIN_SECRET` there as well; both must be random secrets of at least 32 characters. They are already generated in this workspace. Never expose these variables with a `NEXT_PUBLIC_` prefix. Deploy changes with `neon deploy --env .env.local` so the Function receives the origin secret.

Database migrations are versioned in `drizzle/`. `npm run db:migrate` uses `DATABASE_URL_UNPOOLED`; normal requests use the pooled `DATABASE_URL`. Test schema changes on a temporary Neon branch before applying them to production. Do not seed demo transactions into user accounts.

Neon hosts the backend. The Next.js frontend still needs its own deployment host for public access, the same application environment variables, and its origin registered in Neon Auth's trusted domains.

## Enable AI

### Netlify deployment configuration

In Netlify's environment-variable settings, configure `NEON_AUTH_COOKIE_SECRET` (not `AUTH_SECRET`) with a stable random secret of at least 32 characters. The existing value in your local `.env.local` can be copied securely; do not commit it. Include the **Functions** scope for runtime and **Builds** scope if scopes are selectable, and apply it to each deployment context you use. Redeploy after saving environment changes.

Also configure `NEON_AUTH_BASE_URL`, `NEON_FUNCTION_HELLO_BASE_URL`, `ORIGIN_SECRET` (matching the deployed Neon Function), and `GEMINI_API_KEY`. Register the frontend's production origin in Neon Auth's trusted domains. Local `.env.local` values are not automatically uploaded to Netlify. See [Netlify environment scopes](https://docs.netlify.com/build/environment-variables/overview/).

Auth initializes on the first request, so collecting route metadata during a build does not require the cookie secret. Missing runtime settings still cause authentication to fail; no placeholder secret or authentication bypass is used.

Upload dates such as `21/OCT`, `5/JAN`, and `21/10` use the current calendar year in `Asia/Kolkata` when no year is supplied in the document. Explicit years and years in applicable document headings take precedence. Missing days/months and impossible dates remain blank for review.

Add the following to the existing `.env.local` without replacing its Neon settings:

```text
GEMINI_API_KEY=your_key_here
```

Save the file and restart the server. `GEMINI_MODEL` is optional; the default is `gemini-3.8-flash`. `GOOGLE_API_KEY` is accepted as an alias, with `GEMINI_API_KEY` taking priority. Never use a `NEXT_PUBLIC_` prefix for the key. `.env.local` is ignored by Git. The key is sent only to Google's API in a request header, never in a URL or browser response.

The Summary section shows calculated spending insights without a key. After configuration, **Generate AI insights** reads the selected and previous month's saved transactions on the server and sends them to Gemini. Selecting a PDF, CSV, XLS, XLSX, JPG, PNG, or WebP file saves it privately, then attempts Gemini extraction. PDFs and images are sent inline; CSV and Excel files are converted to text. Excel conversion uses SheetJS 0.20.3 from its official CDN, which is why installation uses `--allow-remote=root`. Sheets are limited to 2,000 rows, 50 columns and 10 tabs, with a 200,000-character text limit. If AI is unavailable, the original remains in **Saved files**. Extracted entries become editable drafts and affect totals only after confirmation.

Run `npm run test:ai` with a saved Gemini key and the app running on port 3100 to verify live summaries, CSV/Excel extraction and image extraction using synthetic data. It creates and removes temporary accounts and transactions. Gemini quota/billing and model access are separate from Neon. Email delivery for reset and verification also requires a real inbox to verify; the account and session flows are covered by the live backend test.

Verified with the configured key: Gemini monthly comparison and saving suggestions, CSV extraction, XLSX extraction, and extraction from a synthetic notebook-style image. The extracted amounts and dates matched the fixtures, and no drafts were saved automatically. PDF and legacy XLS input conversion are covered by local tests; those two formats have not been sent in the live provider test.

## Verify

```bash
npm test
npm run build
npm run start -- --port 3100
# In a second terminal:
npm run test:backend
```

The live test creates two temporary accounts, exercises the app's HTTP routes through Neon Functions to Postgres and Object Storage, verifies ownership isolation and session behavior, then removes its records and accounts. It requires the local `.env.local`, a running app, and network access. Set `TEST_BASE_URL` to use another local port.

The initial migration was verified on an isolated branch before production. Live tests cover file upload/download/deletion, expense and loan CRUD, invalid inputs, unauthenticated access, cross-account access, sign-up, invalid passwords, sign-out, sign-in and session restoration.

Integration references: [Neon Auth for Next.js](https://neon.com/docs/auth/quick-start/nextjs-api-only), [Function authentication](https://neon.com/docs/compute/functions/authentication), [Object Storage](https://neon.com/docs/storage/overview), [Gemini structured output](https://ai.google.dev/gemini-api/docs/generate-content/structured-output), and [Gemini document input](https://ai.google.dev/gemini-api/docs/generate-content/document-processing).
