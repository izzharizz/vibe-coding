"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { expenseDate, localDate } from "@/lib/expense-date";
import Sidebar from "./sidebar";
import Icon, { type IconName } from "./ui-icon";
import "./dashboard.css";
import { categories, categoryDefinitions, categoryLabel, colors, money, type Category, type Entry } from "./finance";
import MonthlyReview from "./monthly-review";
import LoanSection from "./loan-section";
import SpendingSummary from "./spending-summary";
import { api } from "@/lib/client-api";
import UploadHistory from "./upload-history";

type Draft = Omit<Entry, "id" | "amount"> & { amount: string; key: number };
const blank = (): Draft => ({ key: 1, description: "", amount: "", date: localDate(), category: "Daily Expenses", source: "Typed" });
const valid = (d: Draft) => d.description.trim().length > 0 && Number.isFinite(Number(d.amount)) && Number(d.amount) >= 0.01 && Number(d.amount) <= 999999999 && /^\d+(\.\d{1,2})?$/.test(d.amount) && expenseDate(d.date) === d.date && !!d.date;

export default function Dashboard() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [month, setMonth] = useState(() => localDate().slice(0,7));
  const [method, setMethod] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [manual, setManual] = useState<Draft>(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [source, setSource] = useState("All sources");
  const [sort, setSort] = useState("newest");
  const [deleted, setDeleted] = useState<Entry | null>(null);
  const [dragging, setDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [draftOrigin, setDraftOrigin] = useState<"sample" | "ai">("sample");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadVersion, setUploadVersion] = useState(0);
  useEffect(() => {
    let active = true;
    api<{ entries: Entry[] }>("expenses").then(body => { if (active) setEntries(body.entries); }).catch(cause => { if (active) setLoadError(cause.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const fileInput = useRef<HTMLInputElement>(null);
  const monthEntries = entries.filter(e => e.date.startsWith(month));
  const total = monthEntries.reduce((sum,e) => sum + e.amount, 0);
  const breakdown = categories.map((name,i) => ({ name, color: colors[i], value: monthEntries.filter(e => e.category === name).reduce((s,e) => s+e.amount,0) })).filter(c => c.value > 0).sort((a,b) => b.value-a.value);
  const visible = monthEntries.filter(e => e.description.toLowerCase().includes(query.toLowerCase()) && (category === "All categories" || e.category === category) && (source === "All sources" || e.source === source)).sort((a,b) => sort === "largest" ? b.amount-a.amount : b.date.localeCompare(a.date) || b.id-a.id);
  const days = new Date(Number(month.slice(0,4)), Number(month.slice(5)), 0).getDate();
  const weeks = Array.from({length:5},(_,i) => monthEntries.filter(e => Math.min(4,Math.floor((Number(e.date.slice(8))-1)/7))===i).reduce((s,e)=>s+e.amount,0));
  const maxWeek = Math.max(1,...weeks);
  const monthLabel = new Date(`${month}-01T12:00:00`).toLocaleDateString("en-IN",{month:"long",year:"numeric"});
  function switchMethod(index: number) { setMethod(index); setError(""); setDragging(false); }
  async function simulate(file?: File) {
    setError("");
    if (file) {
      const extension = file.name.split(".").pop()?.toLowerCase() || "";
      const allowed = method === 0 ? ["pdf","csv","xlsx","xls"] : ["jpg","jpeg","png","webp"];
      if (!allowed.includes(extension)) { setError("Choose a supported file type shown below."); return; }
      if (file.size > 10*1024*1024) { setError("This file is too large. Choose a file under 10 MB."); return; }
      if (file.size === 0) { setError("This file is empty. Choose another file."); return; }
      setExtracting(true);
      setDrafts([]);
      setFileName(file.name);
      try {
        const upload = new FormData(); upload.append("file", file);
        await api("uploads", { method: "POST", body: upload });
        setUploadVersion(value => value + 1);
        setNotice(`${file.name} saved privately. You can download it from Saved files.`);
        const form = new FormData();
        form.append("file", file);
        form.append("kind", method === 1 ? "handwritten" : "document");
        const response = await fetch("/api/ai/extract", { method: "POST", body: form });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Could not read the file.");
        if (!Array.isArray(body.entries)) throw new Error("The AI returned invalid entries.");
        const extracted: Draft[] = body.entries.map((item: { description: string; amount: number; date: string; category: Category }, index: number) => ({ key: index, description: item.description, amount: String(item.amount), date: item.date, category: item.category, source: method === 1 ? "Handwritten" : "Document" }));
        if (!extracted.length) { setError("No clear expenses were found. Try another file or enter the expense manually."); return; }
        setDrafts(extracted);
        setDraftOrigin("ai");
        setNotice(`${extracted.length} entries extracted from ${file.name}. Check dates, amounts and categories before saving.`);
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not analyse the file."); }
      finally { setExtracting(false); }
      return;
    }
  }
  async function saveDrafts() {
    if (saving) return;
    if (!drafts.length || !drafts.every(valid)) { setError("Every entry needs a description, valid date, and amount greater than zero."); return; }
    if (drafts.some(d => entries.some(e => e.date === d.date && e.description.trim().toLowerCase() === d.description.trim().toLowerCase() && e.amount === Number(d.amount)))) { setError("A draft matches an existing expense. Remove or correct the duplicate before saving."); return; }
    setSaving(true); setError("");
    try {
      const body = await api<{ entries: Entry[] }>("expenses", { method: "POST", body: JSON.stringify({ entries: drafts.map(d => ({ description:d.description.trim(), amount:Number(d.amount), date:d.date, category:d.category, source:d.source })) }) });
      setEntries(old=>[...body.entries,...old]); setMonth(body.entries[0].date.slice(0,7)); setNotice(body.entries.length + " reviewed entries saved."); setDrafts([]); setFileName("");
    } catch(cause) { setError(cause instanceof Error ? cause.message : "Could not save expenses."); }
    finally { setSaving(false); }
  }
  async function saveManual(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!valid(manual)) { setError("Enter a description, valid date, and amount greater than zero."); return; }
    const entry = { description:manual.description.trim(),amount:Number(manual.amount),date:manual.date,category:manual.category,source:manual.source };
    setSaving(true); setError("");
    try {
      if (editing === null) {
        const body = await api<{ entries: Entry[] }>("expenses", { method:"POST", body: JSON.stringify({ entries:[entry] }) });
        setEntries(old=>[...body.entries,...old]);
      } else {
        const body = await api<{ entry: Entry }>("expenses/"+editing, { method:"PUT", body:JSON.stringify(entry) });
        setEntries(old=>old.map(e=>e.id===editing?body.entry:e));
      }
      setMonth(entry.date.slice(0,7)); setNotice(editing === null ? "Expense saved." : "Expense updated."); setEditing(null); setManual(blank());
    } catch(cause) { setError(cause instanceof Error ? cause.message : "Could not save expense."); }
    finally { setSaving(false); }
  }
  async function removeExpense(entry: Entry) {
    if(saving) return;
    setSaving(true);
    try { await api("expenses/"+entry.id,{method:"DELETE"}); setEntries(old=>old.filter(e=>e.id!==entry.id)); setDeleted(entry); setNotice("Expense deleted."); }
    catch(cause) { setNotice(cause instanceof Error ? cause.message : "Could not delete expense."); }
    finally { setSaving(false); }
  }
  async function undoDelete() {
    if(!deleted || saving) return;
    setSaving(true);
    try { const body=await api<{entries:Entry[]}>("expenses",{method:"POST",body:JSON.stringify({entries:[deleted]})});setEntries(old=>[...body.entries,...old]);setDeleted(null);setNotice("Expense restored."); }
    catch(cause) { setNotice(cause instanceof Error ? cause.message : "Could not restore expense."); }
    finally { setSaving(false); }
  }
  function edit(entry: Entry) { setManual({...entry,key:entry.id,amount:String(entry.amount)});setEditing(entry.id);setMethod(2);setError("");document.getElementById("add-expenses")?.scrollIntoView({behavior:"smooth"}); }
  function exportCsv() {
    const quote = (value: string) => `"${(/^[=+@\-\t\r]/.test(value) ? "'"+value : value).replaceAll('"','""')}"`;
    const csv = ["Date,Description,Category,Amount INR,Source",...visible.map(e=>[e.date,e.description,e.category,String(e.amount),e.source].map(quote).join(","))].join("\r\n");
    const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download=`clarity-${month}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setNotice(`Exported ${visible.length} visible entries.`);
  }
  function updateDraft(key: number, field: keyof Draft, value: string) {setDrafts(old=>old.map(d=>d.key===key?{...d,[field]:value}:d));}
  const fields = (d: Draft, update: (field: keyof Draft,value: string)=>void) => <><label>Description<input required maxLength={120} value={d.description} placeholder="e.g. Groceries for the week" onChange={e=>update("description",e.target.value)}/></label><label>Amount (₹)<input required type="number" min="0.01" max="999999999" step="0.01" value={d.amount} placeholder="0.00" onChange={e=>update("amount",e.target.value)}/></label><label>Date{!d.date && <small role="status">Date not found - enter it below</small>}<input required type="date" value={d.date} onChange={e=>update("date",e.target.value)}/></label><label>Category<select value={d.category} onChange={e=>update("category",e.target.value)}>{categories.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select></label></>;
  if (loading || loadError) return <div className="dash"><Sidebar/><main className="dash-main"><h1>Your personal space</h1><p role="status">{loadError || "Loading your saved expenses…"}</p>{loadError && <button className="dash-primary" onClick={()=>window.location.reload()}>Retry</button>}</main></div>;
  return <div className="dash" aria-busy={saving}>
    <a className="skip-link" href="#dashboard-main">Skip to dashboard</a>
    <Sidebar/>
    <main className="dash-main" id="dashboard-main" inert={saving}><div className="dash-topbar"><span>Workspace <b>/</b> Overview</span><span className="dash-demo"><i/> PRIVATE WORKSPACE</span></div>
      <div className="dash-heading" id="overview"><div><p className="dash-eyebrow">PERSONAL FINANCE</p><h1>Overview</h1><p>Your expenses, organised by month.</p></div><label className="dash-month">Viewing month<input aria-label="Viewing month" type="month" min="2000-01" max="2100-12" value={month} onChange={e=>{if(/^\d{4}-\d{2}$/.test(e.target.value))setMonth(e.target.value);}}/></label></div>
      <div className="dash-demo-note"><span>ⓘ</span> Expenses and loans are saved to your account. Uploaded files are stored privately; AI extraction requires a configured AI service.</div>
      <div className="dash-notice" role="status" aria-live="polite">{notice}{deleted && <button onClick={undoDelete}>Undo delete</button>}</div>
      <section className="dash-stats" aria-label="Monthly summary"><article><span>Total spending <b>↗</b></span><strong>{money(total)}</strong><small>{monthLabel} · {monthEntries.length} expenses</small></article><article><span>Daily average <b>◷</b></span><strong>{money(total/days)}</strong><small>Across {days} days in this month</small></article><article><span>Most spent on <b>◈</b></span><strong className="dash-category-stat">{breakdown[0]?.name || "No expenses yet"}</strong><small>{breakdown[0] ? `${money(breakdown[0].value)} · ${Math.round(breakdown[0].value/total*100)}% of spending` : "Add an entry to see your breakdown"}</small></article></section>
      <div className="dash-charts"><section className="dash-panel"><div className="dash-panel-heading"><div><h2>Weekly spending</h2><p>A week-by-week view of your month</p></div><span className="dash-tag">{monthLabel}</span></div><div className="dash-bars" role="img" aria-label={weeks.map((v,i)=>`Week ${i+1}: ${money(v)}`).join(", ")}>{weeks.map((value,i)=><div className="dash-bar-column" key={i}><span>{money(value)}</span><div className="dash-bar-track"><i style={{height:`${value/maxWeek*100}%`}}/></div><small>{i*7+1}–{Math.min((i+1)*7,days)}</small></div>)}</div></section><section className="dash-panel"><div className="dash-panel-heading"><div><h2>Where it went</h2><p>Spending by category</p></div><span>◷</span></div><div className="dash-breakdown">{breakdown.length ? breakdown.map(c=><div key={c.name}><div><span><i style={{background:c.color}}/>{c.name}</span><strong>{money(c.value)} <small>{Math.round(c.value/total*100)}%</small></strong></div><div className="dash-progress"><i style={{width:`${c.value/total*100}%`,background:c.color}}/></div></div>):<p className="dash-empty">No spending in this month yet.</p>}</div></section></div>

      <section className="dash-panel dash-capture" id="add-expenses"><div className="dash-panel-heading"><div><p className="dash-eyebrow">CAPTURE & ORGANISE</p><h2>{editing!==null ? "Edit your expense" : "Add expenses"}</h2><p>Upload a document, share a notebook photo, or type it in.</p></div><span className="dash-tag">REVIEW BEFORE SAVING</span></div><details className="review-category-guide"><summary>Your category guide · 9 categories</summary><div>{categoryDefinitions.map(c=><p key={c.code}><strong>{c.code} · {c.name}</strong><span>{c.description}</span></p>)}</div></details><div className="dash-methods" role="tablist" aria-label="Expense input method">{[["document","Documents","Statements & spreadsheets"],["photo","Handwritten","Photos of your notes"],["edit","Type it in","A quick manual entry"]].map(([icon,title,description],i)=><button key={title} role="tab" id={`input-tab-${i}`} aria-controls={`input-panel-${method}`} aria-selected={method===i} tabIndex={method===i?0:-1} onClick={()=>switchMethod(i)} onKeyDown={e=>{if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();const n=(i+(e.key==="ArrowRight"?1:2))%3;switchMethod(n);document.getElementById(`input-tab-${n}`)?.focus();}}}><span><Icon name={icon as IconName} size={23}/></span><div><strong>{title}</strong><small>{description}</small></div><b><Icon name="arrow" size={16}/></b></button>)}</div>
        <div className="entry-method-panel" key={method} role="tabpanel" id={`input-panel-${method}`} aria-labelledby={`input-tab-${method}`}>
          {method<2 ? <><div className={`dash-dropzone ${dragging?"dash-dragging":""}`} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if(e.dataTransfer.files.length>1){setError("Choose one file at a time.");return;}if(e.dataTransfer.files[0])simulate(e.dataTransfer.files[0]);}}><span className="dash-upload-symbol"><Icon name={method===0?"document":"photo"} size={30}/></span><h3>{method===0?"Drop your document here":"Drop a photo of your handwritten notes"}</h3><p>or choose a file from your device</p><input key={method} ref={fileInput} type="file" aria-label={method===0?"Choose a document":"Choose a handwritten photo"} accept={method===0?".pdf,.csv,.xls,.xlsx":".jpg,.jpeg,.png,.webp"} className="dash-file-input" onChange={(e:ChangeEvent<HTMLInputElement>)=>{if(e.target.files?.[0])simulate(e.target.files[0]);e.target.value="";}}/><button className="dash-primary" disabled={extracting} onClick={()=>fileInput.current?.click()}>{extracting ? "Analysing…" : "Choose"} {method===0?"document":"photo"} <span>↑</span></button><small>{method===0?"PDF, CSV, XLS or XLSX":"JPG, PNG or WebP"} · Up to 10 MB · One file at a time</small></div><div className="dash-upload-foot"><span>Files are saved privately. When AI is available, extraction creates drafts for your review.</span></div></> : <form className="dash-manual" onSubmit={saveManual}><div className="dash-fields">{fields(manual,(field,value)=>setManual(old=>({...old,[field]:value})))}</div>{(manual.category === "Credit Card Interest" || manual.category === "EMI / Chitfunds") && <p className="loan-entry-hint">For a loan or card EMI, <a href="#loans">enter principal, rate and repayment terms in Loans & EMIs →</a>. Record only actual payments here. CC is for interest; EC is for loan instalments or chitfund contributions.</p>}<div className="dash-form-foot"><span>{editing!==null?"Update the details, then save your changes.":"The little things count. Add them while you remember."}</span><div>{editing!==null && <button type="button" className="dash-secondary" onClick={()=>{setEditing(null);setManual(blank());setError("");}}>Cancel edit</button>}<button className="dash-primary" type="submit">{editing!==null?"Save changes":"Add expense"} +</button></div></div></form>}
          {error && <p className="dash-error" role="alert">{error}</p>}
        </div>
        {drafts.length>0 && <div className="dash-review"><div className="dash-panel-heading"><div><h3>Review before adding</h3><p>{fileName} · {drafts.length} {draftOrigin === "ai" ? "AI-extracted drafts" : "sample drafts"}</p></div><button className="dash-link" onClick={()=>{setDrafts([]);setFileName("");setError("");setNotice("Import discarded. No entries were saved.");}}>Discard import</button></div><p className="dash-review-note">{draftOrigin === "ai" ? "AI can misread dates, amounts and categories. Correct each draft before saving." : "These are sample values, not extracted from a file. Edit or remove entries before confirming."}</p>{drafts.map(d=><div className="dash-review-row" key={d.key}><div className="dash-fields">{fields(d,(field,value)=>updateDraft(d.key,field,value))}</div><button className="dash-remove" aria-label={`Remove ${d.description || "draft"}`} onClick={()=>setDrafts(old=>old.filter(row=>row.key!==d.key))}>×</button></div>)}<div className="dash-form-foot"><span>Review total: <strong>{money(drafts.reduce((s,d)=>s+(Number.isFinite(Number(d.amount))?Number(d.amount):0),0))}</strong></span><button className="dash-primary" onClick={saveDrafts} disabled={!drafts.every(valid)}>Confirm {drafts.length} entries ✓</button></div></div>}
      <UploadHistory version={uploadVersion}/><LoanSection/></section>
      <section className="dash-panel dash-transactions" id="transactions"><div className="dash-panel-heading"><div><h2>Your transactions</h2><p>The details behind your {monthLabel.toLowerCase()}.</p></div><button className="dash-secondary" onClick={exportCsv} disabled={!visible.length}>↓ Export CSV</button></div><div className="dash-filters"><label className="dash-search"><span className="sr-only">Search transactions</span><input placeholder="Search transactions…" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="Filter by category" value={category} onChange={e=>setCategory(e.target.value)}><option>All categories</option>{categories.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select><select aria-label="Filter by source" value={source} onChange={e=>setSource(e.target.value)}>{["All sources","Typed","Document","Handwritten"].map(s=><option key={s}>{s}</option>)}</select><select aria-label="Sort transactions" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="largest">Largest first</option></select></div><div className="dash-table-scroll"><table><thead><tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th>SOURCE</th><th className="dash-amount">AMOUNT</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visible.map(e=><tr key={e.id}><td><span className="dash-transaction-icon" style={{color:colors[categories.indexOf(e.category)]}}>{e.description[0].toUpperCase()}</span><strong>{e.description}</strong></td><td><span className="dash-category-chip">{categoryLabel(e.category)}</span></td><td>{new Date(`${e.date}T12:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</td><td><span className="dash-source">{e.source}</span></td><td className="dash-amount">{money(e.amount)}</td><td><div className="dash-row-actions"><button aria-label={`Edit ${e.description}`} onClick={()=>edit(e)}>Edit</button><button aria-label={`Delete ${e.description}`} onClick={()=>removeExpense(e)}>×</button></div></td></tr>)}</tbody></table></div>{!visible.length && <div className="dash-empty"><h3>No transactions to show</h3><p>{monthEntries.length?"Try another search or clear your filters.":"Add an expense or choose another month to get started."}</p>{monthEntries.length>0 && <button className="dash-secondary" onClick={()=>{setQuery("");setCategory("All categories");setSource("All sources");}}>Clear filters</button>}</div>}<div className="dash-table-foot"><span>{visible.length} of {monthEntries.length} expenses</span><span>Filtered total <strong>{money(visible.reduce((s,e)=>s+e.amount,0))}</strong></span></div></section>
      <MonthlyReview entries={entries} month={month} setMonth={setMonth}/>
      <SpendingSummary entries={entries} month={month}/>
      <div className="dash-footer"><span>Clarity starts with the everyday.</span><span>INR · Private workspace · No bank connections</span></div>
    </main>
  </div>;
}





