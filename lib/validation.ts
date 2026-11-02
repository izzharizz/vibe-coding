import { calculateLoan, categories, type Entry, type LoanInput } from "../app/dashboard/finance";

export type LoanForm = {
  name: string; lender: string; kind: string; principal: string; rate: string;
  rateUnit: LoanInput["rateUnit"]; months: string; method: LoanInput["method"];
  mode: LoanInput["mode"]; payment: string; fee: string; feeTax: string;
  interestTax: string; paid: string; firstDue: string;
};
export function validateExpense(value: unknown): Omit<Entry, "id"> {
  if (!value || typeof value !== "object") throw new Error("Invalid expense.");
  const row = value as Record<string, unknown>;
  if (typeof row.description !== "string" || !row.description.trim() || row.description.trim().length > 120) throw new Error("Description must contain 1–120 characters.");
  if (typeof row.amount !== "number" || !Number.isFinite(row.amount) || row.amount < 0.01 || row.amount > 999999999 || Math.abs(row.amount * 100 - Math.round(row.amount * 100)) > 0.0001) throw new Error("Enter an amount with at most two decimal places.");
  if (typeof row.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !Number.isFinite(Date.parse(row.date)) || new Date(`${row.date}T00:00:00Z`).toISOString().slice(0,10) !== row.date || row.date < "2000-01-01" || row.date > "2100-12-31") throw new Error("Choose a valid date between 2000 and 2100.");
  if (!categories.includes(row.category as Entry["category"]) || !["Typed", "Document", "Handwritten"].includes(String(row.source))) throw new Error("Invalid category or input source.");
  return { description: row.description.trim(), amount: row.amount, date: row.date, category: row.category as Entry["category"], source: String(row.source) };
}
export function validateLoan(value: unknown): LoanForm {
  if (!value || typeof value !== "object") throw new Error("Invalid loan.");
  const form = value as LoanForm;
  const keys: (keyof LoanForm)[] = ["name","lender","kind","principal","rate","rateUnit","months","method","mode","payment","fee","feeTax","interestTax","paid","firstDue"];
  if (keys.some(key => typeof form[key] !== "string" || form[key].length > 80)) throw new Error("Invalid loan fields.");
  if (!form.name.trim() || !["Credit card","Personal loan","Car loan","Home loan","Education loan","Other loan"].includes(form.kind) || !["annual","monthly"].includes(form.rateUnit) || !["flat","reducing"].includes(form.method) || !["emi","revolving"].includes(form.mode)) throw new Error("Check the loan name and repayment options.");
  if (form.mode === "revolving" && (form.kind !== "Credit card" || form.method !== "reducing")) throw new Error("Non-EMI payments require a reducing-balance credit card plan.");
  if ([form.principal,form.fee,...(form.mode === "revolving" ? [form.payment] : [])].some(value => !/^\d+(\.\d{1,2})?$/.test(value))) throw new Error("Use rupee amounts with at most two decimal places.");
  if ([form.rate,form.feeTax,form.interestTax,form.paid,form.mode === "emi" ? form.months : form.payment].some(value => !value.trim())) throw new Error("Complete all repayment fields.");
  calculateLoan({ principal: Number(form.principal), rate: Number(form.rate), rateUnit: form.rateUnit, months: form.mode === "emi" ? Number(form.months) : 600, method: form.method, mode: form.mode, payment: Number(form.payment), fee: Number(form.fee), feeTax: Number(form.feeTax), interestTax: Number(form.interestTax), paid: Number(form.paid), firstDue: form.firstDue });
  return Object.fromEntries(keys.map(key => [key, form[key].trim()])) as LoanForm;
}
