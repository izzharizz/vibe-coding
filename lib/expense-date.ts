/** Normalize explicit dates; numeric dates use the app's Indian day-first convention. */
export function expenseDate(value: unknown, defaultYear?: number): string {
  if (typeof value !== "string") return "";
  const text = value.trim();
  let year: number, month: number, day: number;
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text);
  const local = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/.exec(text);
  const named = /^(\d{1,2})[\s/.-]+([a-z]+)(?:[\s,/.-]+(\d{4}|\d{2}))?$/i.exec(text);
  const partial = /^(\d{1,2})[-/.](\d{1,2})$/.exec(text);
  if (iso) [, year, month, day] = iso.map(Number);
  else if (local) {
    day = Number(local[1]); month = Number(local[2]); year = Number(local[3]);
    if (local[3].length === 2) year += 2000;
  } else if (named) {
    day = Number(named[1]); year = named[3] ? Number(named[3]) : defaultYear ?? NaN;
    if (named[3]?.length === 2) year += 2000;
    const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
    month = months.findIndex(name => name === named[2].toLowerCase() || name.slice(0, 3) === named[2].toLowerCase()) + 1;
  } else if (partial && defaultYear !== undefined) {
    day = Number(partial[1]); month = Number(partial[2]); year = defaultYear;
  } else return "";
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Use the app's Indian calendar year, independent of the hosting server's timezone. */
export function uploadYear(now = new Date()): number {
  return Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric" }).format(now));
}

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
