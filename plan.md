# Personal finance tracker — interview draft

Updated: 2026-11-02

Status: Implementation is now authorized and underway. The original interview notes below are retained as history; later requests and the backend decisions here supersede them.

## Implemented backend decisions

- Keep Next.js 16 and React; use Neon as the backend on the supplied project's production branch.
- Persist each user's expenses and loan plans in Postgres. New accounts start empty; demo transactions are no longer loaded into the dashboard.
- Use Neon Auth for email/password accounts and sessions. Scope every backend read, update and delete to the authenticated user.
- Store uploaded documents and handwritten images in private Neon Object Storage. Preserve originals when AI is unavailable; downloads require ownership and a short-lived signed URL.
- Run the finance API on Neon Functions using Drizzle and a reusable node-postgres pool. Verify the server origin secret and the user's signed JWT before database or storage access.
- AI Gateway was blocked by Neon's Free plan. The owner explicitly chose to continue without it, then selected a direct Gemini API key. Gemini powers summaries and reviewable extraction drafts; calculated summaries still work without a key.
- Keep server credentials in ignored `.env.local`. Database migrations are versioned and tested on a temporary branch before production.
- Acceptance: production build, account/session flows, expense and loan persistence, file upload/download/deletion, and cross-account access checks. Direct Gemini summaries and CSV/XLSX/image extraction are now verified with synthetic data. Email delivery requires separate verification.

## Goal and confirmed decisions

- Build a personal finance tracker inspired by Copilot Money, prioritizing core features over extras.
- Audience: the owner personally first.
- Market and currency: India, INR.
- Primary outcome: understand spending through categories and monthly summaries.
- Record transactions without account tracking or account balances.
- First version uses summaries only; budgets and spending limits are excluded.
- Support manual entry, bank-export imports, and photos of handwritten records.
- Handwritten records generally contain one expense per line.
- AI converts handwritten photos into editable transaction drafts. The user reviews and confirms every import before entries are saved and affect totals.
- Bank-export formats and institutions are unknown; support details remain unresolved.

## Working core-feature shortlist

These are the current candidates, not a finalized specification:

1. Manual transaction entry and correction.
2. Expense categorization.
3. Monthly spending summaries and category breakdowns.
4. Photo upload, AI extraction of handwritten entries, and mandatory review before saving.
5. Bank-export import, with supported formats to be decided from actual exports.
6. Income recording and income-versus-expenses summaries, pending confirmation.

Budgets and account tracking are explicitly excluded from the first version. Investments, net worth, savings goals, recurring-bill management, household sharing, conversational AI, and specialized integrations have not been selected for the core scope.

## Data accuracy considerations

- Transfers between the user's own accounts and credit-card repayments must not be counted again as expenses. The workflow for identifying or excluding them remains to be decided.
- Photo extraction can misread amounts, dates, or descriptions; editable review is required before saving.
- Duplicate entries across manual input, bank exports, and photos are a known risk. Duplicate handling remains to be discussed.
- ASSUMPTION: Bank imports remain intended, but supported formats stay undecided until the user checks an actual export.

## Pending interview questions

### Current batch: daily workflow

1. Categories: editable defaults such as Food, Groceries, Transport, Shopping, Bills, Health, and Other, or categories created entirely by the user? Recommendation: editable defaults.
2. Categorization: app-suggested categories for imported entries with manual correction, or manual category assignment for every entry? Recommendation: suggestions with manual correction.
3. Income: record income and show income, expenses, and the difference, or track expenses alone? Recommendation: include income without requiring account balances.
4. Primary device: phone, computer, or both equally? This determines entry, photo-upload, and review priorities.

### Additional unresolved topics

- Actual bank/card institutions and export formats, including whether statements are password-protected.
- Handling missing dates, ambiguous handwriting, extraction failures, and duplicates.
- Minimum transaction fields and editing/deletion behavior.
- Desired summary views and comparisons.
- Hosting, authentication, storage, privacy, and use of an external AI service for financial images.
- Technology stack, delivery constraints, and acceptance criteria. No stack has been selected or changed during this interview.

## Reference research

Reviewed Copilot's public homepage, feature FAQ, help-center index, and opened its update page. This is an initial review, not an exhaustive audit of every public page or the authenticated application.

- Product overview: https://www.copilot.money/
- Feature FAQ: https://www.copilot.money/faq
- Help center: https://help.copilot.money/en/
- Updates: https://www.copilot.money/dispatch

The public pages describe connected accounts, categorized transactions, budgets, recurring charges, cash-flow reports, savings goals, investments, net worth, transaction splitting, alerts, AI assistance, and specialized integrations. Household sharing was marked coming soon on the reviewed homepage. Copilot's FAQ states that it supports US-based financial accounts; its integration approach cannot be assumed to fit India.

## Interview process

- Continue interviewing in small, topic-based batches of 3–6 questions.
- Reflect back confirmed understanding after each batch.
- Prioritize decisions that could cause costly rework.
- Track open questions and clearly label assumptions and recommendations.
- Do not write application code, scaffold the project, or turn this draft into a final implementation plan until requested.
