"use client";

import { useState } from "react";
import { categories, categoryLabel, compareTotals, money, monthlyTotal, shiftMonth, type Entry } from "./finance";

const label = (month: string) => new Date(`${month}-01T12:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const shortLabel = (month: string) => new Date(`${month}-01T12:00:00`).toLocaleDateString("en-IN", { month: "short" });
function changeLabel(current: number, baseline: number, hasCurrent: boolean, hasBaseline: boolean) {
  if (!hasCurrent || !hasBaseline) return "No data to compare";
  const { percent } = compareTotals(current, baseline);
  if (percent === null) return current === 0 ? "No change" : "New spending · no % baseline";
  return percent === 0 ? "No change · 0%" : `${percent > 0 ? "↑" : "↓"} ${Math.abs(percent).toFixed(1)}% ${percent > 0 ? "increase" : "decrease"}`;
}

export default function MonthlyReview({ entries, month, setMonth }: { entries: Entry[]; month: string; setMonth: (month: string) => void }) {
  const [selectedCategory, setSelectedCategory] = useState("All categories");
  const [expenseSearch, setExpenseSearch] = useState("");
  const filtered = entries.filter(e => (selectedCategory === "All categories" || e.category === selectedCategory) && e.description.toLowerCase().includes(expenseSearch.trim().toLowerCase()));
  const [comparison, setComparison] = useState("");
  const baselineMonth = comparison || shiftMonth(month, -1);
  const current = filtered.filter(e => e.date.startsWith(month));
  const baseline = filtered.filter(e => e.date.startsWith(baselineMonth));
  const hasCurrent = entries.some(e => e.date.startsWith(month));
  const hasBaseline = entries.some(e => e.date.startsWith(baselineMonth));
  const total = monthlyTotal(filtered, month);
  const baseTotal = monthlyTotal(filtered, baselineMonth);
  const difference = compareTotals(total, baseTotal).difference;
  const year = month.slice(0,4);
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i+1).padStart(2,"0")}`);
  const totals = months.map(m => monthlyTotal(filtered,m));
  const max = Math.max(1, ...totals);
  const changes = categories.map(category => ({category, current: monthlyTotal(current.filter(e=>e.category===category),month), baseline: monthlyTotal(baseline.filter(e=>e.category===category),baselineMonth)}));
  const driver = [...changes].sort((a,b)=>Math.abs(b.current-b.baseline)-Math.abs(a.current-a.baseline))[0];
  return <section className="dash-panel monthly-review" id="monthly-review">
    <div className="dash-panel-heading"><div><p className="dash-eyebrow">LOOK BACK. SEE WHAT CHANGED.</p><h2>Monthly review</h2><p>Your saved expenses, compared across months. Future-dated entries reflect dates you entered.</p></div><div className="review-month-nav"><button className="dash-secondary" aria-label="Previous month" disabled={month<="2000-01"} onClick={()=>setMonth(shiftMonth(month,-1))}>←</button><strong>{label(month)}</strong><button className="dash-secondary" aria-label="Next month" disabled={month>="2100-12"} onClick={()=>setMonth(shiftMonth(month,1))}>→</button></div></div>
    <div className="review-controls"><label>Expense category<select value={selectedCategory} onChange={e=>setSelectedCategory(e.target.value)}><option>All categories</option>{categories.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select></label><label>Particular expense<input type="search" placeholder="e.g. groceries or rent" value={expenseSearch} onChange={e=>setExpenseSearch(e.target.value)}/></label></div>
    <div className="review-controls"><label>Review month<input type="month" min="2000-01" max="2100-12" value={month} onChange={e=>{if(e.target.value>="2000-01"&&e.target.value<="2100-12")setMonth(e.target.value);}}/></label><span>compared with</span><label>Comparison month<input type="month" min="2000-01" max="2100-12" value={baselineMonth} onChange={e=>{if(e.target.value>="2000-01"&&e.target.value<="2100-12")setComparison(e.target.value);}}/></label><button className="dash-link" onClick={()=>setComparison("")}>Use previous month</button></div>
    <div className="review-trend"><div><p className="dash-eyebrow">SELECTED EXPENSE TREND</p><h3 className={hasCurrent && hasBaseline ? (difference>0?"review-up":"review-down") : ""}>{changeLabel(total,baseTotal,hasCurrent,hasBaseline)}</h3><p>{month===baselineMonth ? "You’re comparing the same month. Choose another month to see a change." : hasCurrent && hasBaseline ? `${money(Math.abs(difference))} ${difference>0?"more":difference<0?"less":"difference"} in recorded spending compared with ${label(baselineMonth)}.` : "A month with no entries is missing data, not a confirmed zero-spend month."}</p>{hasCurrent && hasBaseline && difference!==0 && <p>Largest category change: <strong>{driver.category}</strong> ({driver.current>=driver.baseline?"+":"−"}{money(Math.abs(driver.current-driver.baseline))}).</p>}</div><div className="review-total"><small>{label(month)}</small><strong>{hasCurrent ? money(total) : "No entries"}</strong><span>{hasBaseline ? `${money(baseTotal)} in ${label(baselineMonth)}` : `No entries in ${label(baselineMonth)}`}</span></div></div>
    <div className="review-chart-heading"><h3>{selectedCategory === "All categories" ? "Monthly expenses" : selectedCategory} / {year}</h3><span>Choose a bar to review that month</span></div>
    <div className="review-chart-scroll"><div className="review-year-chart" aria-label={`Monthly expenses for ${year}`}>{months.map((m,i)=>{const present=entries.some(e=>e.date.startsWith(m));return <button key={m} className={`review-month-bar ${m===month?"selected":""}`} aria-label={`${label(m)}: ${present?money(totals[i]):"no entries"}`} aria-pressed={m===month} onClick={()=>setMonth(m)}><span>{present ? money(totals[i]) : "—"}</span><div><i style={{height:present?`${totals[i]/max*100}%`:"0%"}}/></div><strong>{shortLabel(m)}</strong></button>;})}</div></div>
    <div className="review-chart-legend"><i/> Selected month <span>— No recorded entries</span></div>
    <details className="review-category-detail"><summary>Category-by-category comparison</summary><div className="dash-table-scroll"><table><thead><tr><th>CATEGORY</th><th>{label(month)}</th><th>{label(baselineMonth)}</th><th>CHANGE</th></tr></thead><tbody>{changes.map(c=><tr key={c.category}><td>{categoryLabel(c.category)}</td><td>{hasCurrent?money(c.current):"—"}</td><td>{hasBaseline?money(c.baseline):"—"}</td><td>{changeLabel(c.current,c.baseline,hasCurrent,hasBaseline)}</td></tr>)}</tbody></table></div></details>
    <p className="review-footnote">Percentage change = (review month − comparison month) ÷ comparison month × 100. Chart and comparisons use the category and expense search above. Zero means no matching expense in a month with other recorded entries. Incomplete months may not be comparable.</p>
  </section>;
}
