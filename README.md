# Clarity

A personal finance dashboard for expenses in INR. The dashboard includes manual entries, document and handwritten-photo review, monthly analytics, a summary, and loan estimates. Transaction data currently lives in browser memory and resets on refresh.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000/dashboard`. On Windows PowerShell, use `npm.cmd` if script execution is disabled.

## Enable AI

Create `.env.local` in the project root:

```text
OPENAI_API_KEY=your_key_here
```

Restart the development server. `OPENAI_MODEL` is optional; the default is `gpt-4.1`. Never use a `NEXT_PUBLIC_` prefix for the key. `.env.local` is ignored by Git.

The Summary section shows calculated spending insights without a key. After configuration, **Generate AI insights** sends the selected month and previous month's recorded transactions to the OpenAI Responses API. Selecting a real PDF, CSV, XLS, XLSX, JPG, PNG, or WebP file sends that file for AI extraction. Entries are returned as editable drafts and affect totals only after confirmation. The **Try a sample instead** control remains a local demo.

The app has no authentication or database. Before publishing with an API key, add access control and durable storage. Otherwise, anyone who can reach the API routes could use the key through the app, and saved expenses will disappear when the page reloads.

## Verify

```bash
npm test
npm run build
```

API implementation follows the official [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create), [image input](https://developers.openai.com/api/docs/guides/images-vision), [file input](https://developers.openai.com/api/docs/guides/file-inputs), and [structured output](https://developers.openai.com/api/docs/guides/structured-outputs) documentation.
