export const categoryDefinitions = [
  { code: "EC", name: "EMI / Chitfunds", description: "Personal, car and house loan payments / chitfund contributions" },
  { code: "CC", name: "Credit Card Interest", description: "Interest charged on credit card borrowing" },
  { code: "UE", name: "Unexpected Expenses", description: "Medical / service / accident" },
  { code: "DE", name: "Daily Expenses", description: "Daily needs / milk / vegetables / rent" },
  { code: "OF", name: "Outside Food", description: "Dinner / lunch / breakfast" },
  { code: "TM", name: "Travel / Movie", description: "Movie / ticket / bus / Rapido / petrol" },
  { code: "EE", name: "Education Expenses", description: "Stationery / school fees / pens / other education costs" },
  { code: "BL", name: "Bills / Recharges", description: "Mobile / electricity / data / internet" },
  { code: "SE", name: "Shopping Expenses", description: "Clothes / functions / gifts / household items" },
] as const;
export type Category = typeof categoryDefinitions[number]["name"];
export type Entry = { id: number; description: string; amount: number; date: string; category: Category; source: string };
export const categories: Category[] = categoryDefinitions.map(c => c.name);
export const categoryLabel = (name: Category) => `${categoryDefinitions.find(c => c.name === name)?.code} · ${name}`;
export const colors = ["#b4e7dc", "#cf9bb3", "#d7b186", "#7eb9c6", "#9dabc9", "#d8c094", "#8aa9a0", "#c5a5bb", "#788b9b"];
export const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);

export function shiftMonth(month: string, offset: number) {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1 + offset, 1));
  return date.toISOString().slice(0, 7);
}
export function monthlyTotal(entries: Pick<Entry, "date" | "amount">[], month: string) {
  return Math.round(entries.filter(e => e.date.startsWith(month)).reduce((sum, e) => sum + e.amount, 0) * 100) / 100;
}
export function compareTotals(current: number, baseline: number) {
  return { difference: Math.round((current - baseline) * 100) / 100, percent: baseline === 0 ? null : (current - baseline) / baseline * 100 };
}
export function installmentDate(first: string, offset: number) {
  const [year, month, day] = first.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + offset, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}
export type LoanInput = {
  principal: number; rate: number; rateUnit: "annual" | "monthly";
  months: number; method: "reducing" | "flat"; mode: "emi" | "revolving";
  payment: number; fee: number; feeTax: number; interestTax: number;
  paid: number; firstDue: string;
};
export type Installment = { number: number; due: string; principal: number; interest: number; tax: number; total: number; balance: number };
const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function calculateLoan(input: LoanInput) {
  const { principal, rate, rateUnit, months, method, mode, payment, fee, feeTax, interestTax, paid, firstDue } = input;
  if (![principal, rate, months, payment, fee, feeTax, interestTax, paid].every(Number.isFinite)) throw new Error("Enter valid numbers in every field.");
  if (principal < 1 || principal > 1000000000) throw new Error("Principal must be between ₹1 and ₹100 crore.");
  if (rate < 0 || rate > (rateUnit === "annual" ? 100 : 100/12)) throw new Error("Enter an interest rate between 0% and 100% annually (8.333% monthly).");
  if (!Number.isInteger(months) || months < 1 || months > 600) throw new Error("Tenure must be between 1 and 600 whole months.");
  if (!Number.isInteger(paid) || paid < 0 || paid > 600 || (mode === "emi" && paid > months)) throw new Error("Payments already made must be a whole number within the repayment term.");
  if (fee < 0 || fee > principal || feeTax < 0 || feeTax > 100 || interestTax < 0 || interestTax > 100) throw new Error("Check the fee and tax rates. Fees cannot exceed principal; tax rates must be 0–100%.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(firstDue) || Number.isNaN(Date.parse(firstDue)) || new Date(`${firstDue}T00:00:00Z`).toISOString().slice(0,10) !== firstDue || firstDue < "2000-01-01" || firstDue > "2100-12-31") throw new Error("Choose a valid first payment date between 2000 and 2100.");
  if (mode === "revolving" && (payment < 0.01 || payment > 1000000000)) throw new Error("Enter a monthly payment greater than zero.");
  const r = rate / (rateUnit === "annual" ? 1200 : 100);
  const basePayment = mode === "revolving" ? payment : method === "flat" ? principal/months + principal*r : r === 0 ? principal/months : principal * r / (1 - Math.pow(1 + r, -months));
  const rows: Installment[] = [];
  let balance = round(principal);
  const limit = mode === "revolving" ? 600 : months;
  for (let i = 0; i < limit && balance > 0; i++) {
    const interest = round((mode === "emi" && method === "flat" ? principal : balance) * r);
    const tax = round(interest * interestTax / 100);
    let principalPart = mode === "emi" && method === "flat" ? round(principal/months) : round(basePayment - interest - (mode === "revolving" ? tax : 0));
    if (principalPart <= 0 && !(mode === "emi" && i === limit - 1)) throw new Error("The monthly payment does not cover interest and tax. Increase it to reduce the balance.");
    if (mode === "emi" && i === limit - 1) principalPart = balance;
    principalPart = Math.min(balance, principalPart);
    balance = round(balance - principalPart);
    rows.push({ number: i+1, due: installmentDate(firstDue, i), principal: principalPart, interest, tax, total: round(principalPart + interest + tax), balance });
  }
  if (balance > 0) throw new Error("This payment would take over 600 months to repay. Increase the monthly payment.");
  if (paid > rows.length) throw new Error("Payments already made cannot exceed the calculated repayment term.");
  const upfront = round(fee * (1 + feeTax/100));
  const interest = round(rows.reduce((s,r) => s+r.interest,0));
  const taxes = round(rows.reduce((s,r) => s+r.tax,0) + upfront-fee);
  const total = round(rows.reduce((s,r) => s+r.total,0) + upfront);
  const remaining = round(rows.slice(paid).reduce((s,r) => s+r.total,0));
  return { rows, basePayment: round(basePayment), upfront, interest, taxes, total, remaining, outstanding: paid ? rows[paid-1].balance : round(principal), next: rows[paid] ?? null };
}
