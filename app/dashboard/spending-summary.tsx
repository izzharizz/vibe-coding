"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { compareTotals, money, monthlyTotal, shiftMonth, type Entry, type Category } from "./finance";

type Insight = { finding: string; evidence: string };
type Suggestion = { action: string; why: string };
type AiSummary = { headline: string; comparison: string; observations: Insight[]; suggestions: Suggestion[] };
const discretionary: Category[] = ["Outside Food", "Shopping Expenses", "Travel / Movie"];
const label = (month: string) => new Date(`${month}-01T12:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

function localSummary(entries: Entry[], month: string): AiSummary {
  const previous = shiftMonth(month, -1);
  const current = entries.filter(entry => entry.date.startsWith(month));
  const prior = entries.filter(entry => entry.date.startsWith(previous));
  const total = monthlyTotal(entries, month);
  const oldTotal = monthlyTotal(entries, previous);
  const { percent, difference } = compareTotals(total, oldTotal);
  const categoryTotals = discretionary.map(category => ({ category, amount: current.filter(entry => entry.category === category).reduce((sum, entry) => sum + entry.amount, 0) })).sort((a, b) => b.amount - a.amount);
  const biggest = [...current].sort((a, b) => b.amount - a.amount)[0];
  const spend = categoryTotals[0];
  const observations: Insight[] = [];
  if (biggest) observations.push({ finding: `Largest recorded expense: ${biggest.description}`, evidence: `${money(biggest.amount)} on ${biggest.date} · ${biggest.category}` });
  if (spend?.amount) observations.push({ finding: `${spend.category} is the largest flexible category`, evidence: `${money(spend.amount)} across ${current.filter(entry => entry.category === spend.category).length} entries in ${label(month)}` });
  if (!current.length) observations.push({ finding: "No expenses recorded for this month", evidence: "Add entries before drawing a spending conclusion." });
  const suggestions: Suggestion[] = spend?.amount ? [{ action: `Review ${spend.category} entries`, why: `A 10% reduction in this category would leave about ${money(spend.amount * .1)} more this month. Check which purchases you would actually change.` }] : [];
  if (biggest && biggest.amount > total * .2) suggestions.push({ action: `Check the ${biggest.description} expense`, why: `At ${money(biggest.amount)}, it makes up ${Math.round(biggest.amount / total * 100)}% of recorded spending. Confirm it is correctly classified and not duplicated.` });
  if (!suggestions.length) suggestions.push({ action: "Add more transactions", why: "A fuller record will reveal patterns worth acting on." });
  return {
    headline: current.length ? `${money(total)} recorded in ${label(month)}` : `No entries for ${label(month)}`,
    comparison: !prior.length || !current.length ? "A month has no recorded entries, so a reliable comparison is unavailable." : percent === null ? "There is no nonzero previous-month baseline." : `${label(month)} is ${money(Math.abs(difference))} ${difference >= 0 ? "higher" : "lower"} than ${label(previous)} (${Math.abs(percent).toFixed(1)}% ${difference >= 0 ? "increase" : "decrease"}).`,
    observations, suggestions,
  };
}

export default function SpendingSummary({ entries, month }: { entries: Entry[]; month: string }) {
  const attempted = useRef("");
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generated, setGenerated] = useState<{ signature: string; data: AiSummary } | null>(null);
  const signature = JSON.stringify({ month, entries: entries.filter(entry => entry.date.startsWith(month) || entry.date.startsWith(shiftMonth(month, -1))) });
  const local = localSummary(entries, month);
  const ai = generated?.signature === signature ? generated.data : null;
  const summary = ai || local;
  useEffect(() => { fetch("/api/ai/status", { cache: "no-store" }).then(response => response.json()).then(data => setConfigured(Boolean(data.configured))).catch(() => setConfigured(false)); }, []);
  const generate = useCallback(async () => {
    attempted.current = signature;
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/ai/summary", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ month }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not generate suggestions.");
      if (typeof body.headline !== "string" || typeof body.comparison !== "string" || !Array.isArray(body.observations) || !Array.isArray(body.suggestions)) throw new Error("The AI returned an unexpected result.");
      setGenerated({ signature, data: body });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not generate suggestions."); }
    finally { setLoading(false); }
  }, [month, signature]);
  const hasEntries = entries.some(entry => entry.date.startsWith(month));
  useEffect(() => {
    if (!configured || !hasEntries || loading || attempted.current === signature) return;
    const timer = setTimeout(() => { attempted.current = signature; void generate(); }, 500);
    return () => clearTimeout(timer);
  }, [configured, hasEntries, loading, signature, generate]);
  return <section className="dash-panel spending-summary" id="summary">
    <div className="dash-panel-heading"><div><p className="dash-eyebrow">MONTHLY REVIEW / SUMMARY</p><h2>Summary & next steps</h2><p>{label(month)} · compared with {label(shiftMonth(month, -1))}</p></div><span className="dash-tag">{ai ? "AI GENERATED" : "CALCULATED FROM YOUR ENTRIES"}</span></div>
    <div className="summary-lead"><div><small>MONTH AT A GLANCE</small><h3>{summary.headline}</h3><p>{summary.comparison}</p></div><div className="summary-symbol" aria-hidden="true">↗</div></div>
    <div className="summary-columns"><div><h3>Where money went</h3><p className="summary-caption">A closer look at expenses worth checking.</p>{summary.observations.length ? summary.observations.slice(0, 4).map((item, index) => <article key={index} className="summary-item"><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{item.finding}</strong><p>{item.evidence}</p></div></article>) : <p className="summary-caption">There is not enough data to identify a pattern.</p>}</div><div><h3>What to do next</h3><p className="summary-caption">Ideas to review, based on recorded spending.</p>{summary.suggestions.slice(0, 4).map((item, index) => <article key={index} className="summary-item"><span>→</span><div><strong>{item.action}</strong><p>{item.why}</p></div></article>)}</div></div>
    <div className="summary-ai-action"><div><strong>Ask AI for a closer read</strong><p>{configured ? "AI reviews generate automatically for the selected month and refresh when its saved expenses change." : "AI availability could not be confirmed. You can retry generation; your calculated summary remains available."}</p></div><div className="summary-ai-button-row"><button className="dash-primary" onClick={generate} disabled={loading || !hasEntries}>{loading ? "Analysing…" : error ? "Retry AI review" : ai ? "Refresh AI insights" : "Generate AI insights"}</button></div></div>
    {error && <p className="dash-error" role="alert">{error}</p>}
    <p className="review-footnote">Suggestions are possibilities to review, not automatic changes. Totals use all recorded entries and update when you edit or remove an expense.</p>
  </section>;
}
