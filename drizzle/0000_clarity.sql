CREATE TABLE IF NOT EXISTS "clarity_expenses" (
  "id" serial PRIMARY KEY,
  "user_id" text NOT NULL,
  "description" text NOT NULL CHECK (length(description) BETWEEN 1 AND 120),
  "amount" numeric(12,2) NOT NULL CHECK (amount > 0 AND amount <= 999999999),
  "expense_date" date NOT NULL,
  "category" text NOT NULL CHECK (category IN ('EMI / Chitfunds','Credit Card Interest','Unexpected Expenses','Daily Expenses','Outside Food','Travel / Movie','Education Expenses','Bills / Recharges','Shopping Expenses')),
  "source" text NOT NULL CHECK (source IN ('Typed','Document','Handwritten')),
  "created_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS clarity_expenses_user_date_idx ON clarity_expenses(user_id, expense_date);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "clarity_loans" (
  "id" serial PRIMARY KEY,
  "user_id" text NOT NULL,
  "form" jsonb NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS clarity_loans_user_idx ON clarity_loans(user_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "clarity_uploads" (
  "id" uuid PRIMARY KEY,
  "user_id" text NOT NULL,
  "object_key" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "content_type" text NOT NULL,
  "size" integer NOT NULL CHECK (size > 0 AND size <= 10485760),
  "created_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS clarity_uploads_user_idx ON clarity_uploads(user_id);
