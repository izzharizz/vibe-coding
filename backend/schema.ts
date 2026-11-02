import { index, integer, jsonb, numeric, pgTable, serial, text, timestamp, date, uuid } from "drizzle-orm/pg-core";

export const expenses = pgTable("clarity_expenses", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  date: date("expense_date").notNull(),
  category: text("category").notNull(),
  source: text("source").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [index("clarity_expenses_user_date_idx").on(table.userId, table.date)]);

export const loans = pgTable("clarity_loans", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  form: jsonb("form").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [index("clarity_loans_user_idx").on(table.userId)]);

export const uploads = pgTable("clarity_uploads", {
  id: uuid("id").primaryKey(),
  userId: text("user_id").notNull(),
  key: text("object_key").notNull().unique(),
  name: text("name").notNull(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [index("clarity_uploads_user_idx").on(table.userId)]);
