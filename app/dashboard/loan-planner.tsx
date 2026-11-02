"use client";

import { useEffect, useState, type FormEvent } from "react";
import { calculateLoan, money, type LoanInput } from "./finance";

import { api } from "@/lib/client-api";
import type { LoanForm } from "@/lib/validation";
const example: LoanForm = { name: "Laptop EMI", lender: "Example card issuer", kind: "Credit card", principal: "60000", rate: "15", rateUnit: "annual", months: "12", method: "reducing", mode: "emi", payment: "6000", fee: "499", feeTax: "0", interestTax: "0", paid: "2", firstDue: "2026-09-05" };
function estimate(form: LoanForm) {
  const requiredNumbers = ["principal", "rate", "fee", "feeTax", "interestTax", "paid", form.mode === "emi" ? "months" : "payment"] as const;
  if (requiredNumbers.some(key=>!form[key].trim())) throw new Error("Complete all amount, rate, tenure/payment and tax fields. Use 0 where no fee or tax applies.");
  if ([form.principal, form.fee, ...(form.mode === "revolving" ? [form.payment] : [])].some(value=>!/^\d+(\.\d{1,2})?$/.test(value))) throw new Error("Use positive rupee amounts with no more than two decimal places.");
  return calculateLoan({ principal: Number(form.principal), rate: Number(form.rate), rateUnit: form.rateUnit, months: form.mode === "emi" ? Number(form.months) : 600, method: form.method, mode: form.mode, payment: Number(form.payment), fee: Number(form.fee), feeTax: Number(form.feeTax), interestTax: Number(form.interestTax), paid: Number(form.paid), firstDue: form.firstDue });
}

export default function LoanPlanner() {
  const [form, setForm] = useState<LoanForm>({...example,name:"",lender:"",principal:"",rate:"",months:"",paid:"0",fee:"0",firstDue:new Date().toLocaleDateString("en-CA")});
  const [saved, setSaved] = useState<{ id: number; form: LoanForm }[]>([]);
  const [editorMode, setEditorMode] = useState<"new" | "modify">("modify");
  const [editing, setEditing] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [page, setPage] = useState(0);
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  useEffect(()=>{let active=true;api<{loans:{id:number;form:LoanForm}[]}>("loans").then(body=>{if(active)setSaved(body.loans);}).catch(cause=>{if(active)setMessage(cause.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
  const showForm = editorMode === "new" || editing !== null;
  const original = saved.find(loan => loan.id === editing);
  let result: ReturnType<typeof calculateLoan> | null = null;
  let error = "";
  try { result = estimate(form); } catch (e) { error = e instanceof Error ? e.message : "Check your loan details."; }
  const schedulePage = result ? Math.min(page,Math.floor((result.rows.length-1)/12)) : 0;
  const currentRows = result?.rows.slice(schedulePage*12,(schedulePage+1)*12) ?? [];
  const totalOutstanding = saved.reduce((s,loan)=>s+estimate(loan.form).outstanding,0);
  function update(key: keyof LoanForm, value: string) { setForm(old=>({...old,[key]:value})); setPage(0); setMessage(""); }
  async function submit(event: FormEvent) {
    event.preventDefault(); setAttempted(true);
    if (busy || !form.name.trim() || !result) return;
    setBusy(true);
    try {
      const body=await api<{loan:{id:number;form:LoanForm}}>(editing===null?"loans":"loans/"+editing,{method:editing===null?"POST":"PUT",body:JSON.stringify(form)});
      setSaved(old=>editing===null?[body.loan,...old]:old.map(loan=>loan.id===editing?body.loan:loan));
      setMessage(editing===null?"Loan saved. Record actual payments separately as expenses.":"Loan updated.");setEditing(null);setAttempted(false);setEditorMode("modify");
    } catch(cause) {setMessage(cause instanceof Error?cause.message:"Could not save loan.");}
    finally {setBusy(false);}
  }
  async function removeLoan(id:number) {
    if(busy)return;setBusy(true);
    try {await api("loans/"+id,{method:"DELETE"});setSaved(old=>old.filter(item=>item.id!==id));if(editing===id)setEditing(null);setMessage("Loan removed.");}
    catch(cause) {setMessage(cause instanceof Error?cause.message:"Could not remove loan.");}
    finally {setBusy(false);}
  }
  function numberField(key: keyof LoanForm, title: string, min=0, max=1000000000, step="0.01") {
    return <label>{title}<input required type="number" min={min} max={max} step={step} value={form[key]} onChange={e=>update(key,e.target.value)}/></label>;
  }
  return <section className="dash-panel loan-planner" id="loan-planner" aria-busy={busy} inert={busy}>
    <div className="dash-panel-heading"><div><p className="dash-eyebrow">ADD EXPENSES / LOANS</p><h2>Loans & EMIs</h2><p>Add a repayment plan or update the details of an existing loan.</p></div><span className="dash-tag">ESTIMATES · NO PAYMENTS MADE</span></div>
    <p className="loan-intro">Enter your loan terms. Loans are separate from expenses: a saved plan does not create transactions. Chitfund contributions belong under EC; they are not calculated as loans.</p>
    <div className="loan-mode-switch" role="group" aria-label="Loan workspace">
      <button type="button" aria-pressed={editorMode === "new"} onClick={()=>{setEditorMode("new");setEditing(null);setForm({...example,name:"",lender:"",principal:"",rate:"",months:"",paid:"0",fee:"0",firstDue:new Date().toLocaleDateString("en-CA")});setAttempted(false);setMessage("");setPage(0);}}>+ New loan</button>
      <button type="button" aria-pressed={editorMode === "modify"} onClick={()=>{setEditorMode("modify");setEditing(null);setAttempted(false);setMessage("");}}>Modify existing <span>{saved.length}</span></button>
    </div>
    {editorMode === "modify" && <div className="loan-manage-panel">    <div className="saved-loans"><div className="dash-panel-heading"><div><h3>Modify an existing loan</h3><p>{saved.length} loans · {money(totalOutstanding)} outstanding principal · saved to your account</p></div></div>{!saved.length?<p className="dash-empty">{loading?"Loading your loans…":"No loans to modify yet. Choose New loan to add one."}</p>:<div className="saved-loan-grid">{saved.map(loan=>{const estimate=calculateSaved(loan.form);return <article key={loan.id}><div className="saved-loan-title"><span>{loan.form.kind}</span><strong>{loan.form.name}</strong><small>{loan.form.lender || "No lender specified"}</small></div><dl><div><dt>Outstanding</dt><dd>{money(estimate.outstanding)}</dd></div><div><dt>Next payment</dt><dd>{money(estimate.next?.total??0)}</dd></div><div><dt>Next due date</dt><dd>{estimate.next?.due??"Fully paid"}</dd></div></dl><div className="saved-loan-actions"><button className="dash-link" onClick={()=>{setForm(loan.form);setEditing(loan.id);setPage(0);setAttempted(false);setMessage(`Editing ${loan.form.name}.`);requestAnimationFrame(()=>{const input=document.querySelector<HTMLInputElement>(".loan-form input");input?.focus({preventScroll:true});document.getElementById("loan-edit-heading")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});});}}>Modify details</button><button className="dash-link" onClick={()=>removeLoan(loan.id)}>Remove</button></div></article>;})}</div>}</div>
</div>}
    {showForm && <form className="loan-form" onSubmit={submit}>
      <div id="loan-edit-heading" className={`loan-edit-heading ${editing!==null?"is-editing":""}`}>
        <div><span>{editing!==null ? "EDITING SAVED LOAN" : "NEW REPAYMENT PLAN"}</span><h3>{original?.form.name || "Enter your loan details"}</h3><p>{editing!==null ? "Your changes are a draft until you save. The existing plan stays unchanged." : "Enter the amounts, dates and rates quoted by your lender."}</p></div>
        {original && <button type="button" className="dash-secondary" onClick={()=>{setForm({...original.form});setPage(0);setMessage("Changes reset to the saved values.");}}>Reset changes</button>}
      </div>
      <div className="loan-form-heading"><span>01</span><h3>The borrowing details</h3></div>
      <div className="loan-fields"><label>Loan name<input required maxLength={80} value={form.name} onChange={e=>update("name",e.target.value)} placeholder="e.g. Car loan"/></label><label>Lender / card issuer (optional)<input maxLength={80} value={form.lender} onChange={e=>update("lender",e.target.value)} placeholder="Name only — no account numbers"/></label><label>Loan type<select value={form.kind} onChange={e=>{const kind=e.target.value;setForm(old=>({...old,kind,mode:kind==="Credit card"?old.mode:"emi"}));setPage(0);setMessage("");}}>{["Credit card","Personal loan","Car loan","Home loan","Education loan","Other loan"].map(kind=><option key={kind}>{kind}</option>)}</select></label><label>Repayment option<select value={form.mode} onChange={e=>{setForm(old=>({...old,mode:e.target.value as LoanInput["mode"],method:"reducing",paid:"0"}));setPage(0);setMessage("");}}><option value="emi">EMI / fixed-term instalments</option>{form.kind==="Credit card" && <option value="revolving">Not on EMI · fixed monthly payment</option>}</select></label></div>
      <div className="loan-form-heading"><span>02</span><h3>Interest & repayment</h3></div>
      <div className="loan-fields">{numberField("principal",form.mode==="emi"?"Original principal (₹)":"Card balance at plan start (₹)",1)}{numberField("rate",`Interest rate (% ${form.rateUnit === "annual" ? "per year" : "per month"})`,0,form.rateUnit==="annual"?100:8.333333,"any")}<label>Rate quoted by lender<select value={form.rateUnit} onChange={e=>update("rateUnit",e.target.value)}><option value="annual">Annual rate</option><option value="monthly">Monthly rate</option></select></label>{form.mode==="emi"?<label>Interest calculation<select value={form.method} onChange={e=>update("method",e.target.value)}><option value="reducing">Reducing balance</option><option value="flat">Flat rate on original principal</option></select></label>:<div className="loan-field-note">Non-EMI estimate uses monthly interest on the remaining balance.</div>}{form.mode==="emi"?numberField("months","Tenure (months)",1,600,"1"):numberField("payment","Monthly payment incl. interest tax (₹)",0.01)}{numberField("paid","Instalments already paid",0,form.mode==="emi"?Number(form.months)||600:600,"1")}<label>First instalment due date<input required type="date" min="2000-01-01" max="2100-12-31" value={form.firstDue} onChange={e=>update("firstDue",e.target.value)}/></label></div>
      <div className="loan-form-heading"><span>03</span><h3>Fees & taxes from your loan terms</h3></div>
      <div className="loan-fields">{numberField("fee","One-time processing fee (₹)")}{numberField("feeTax","Tax / GST on fee (%)",0,100)}{numberField("interestTax","Tax / GST on interest (%)",0,100)}<div className="loan-field-note">Enter applicable tax rates from your lender. The default is 0%; replace it with the applicable rate.</div></div>
      {error && <p className="dash-error" role={attempted?"alert":undefined}>{error}</p>}
      {result && <div className="loan-result" aria-live="polite"><div className="loan-result-title"><div><p className="dash-eyebrow">YOUR REPAYMENT ESTIMATE</p><h3>{result.next ? "What’s left to pay" : "Repayment complete"}</h3></div><span>{form.mode==="emi"?`${form.months}-month term`:`${result.rows.length} months to repay`}</span></div><div className="loan-result-grid"><div><small>Next scheduled payment</small><strong>{money(result.next?.total ?? 0)}</strong><span>{result.next?`Due ${result.next.due} · incl. interest tax`:"All scheduled instalments marked paid"}</span></div><div><small>Outstanding principal</small><strong>{money(result.outstanding)}</strong><span>After {form.paid} scheduled payments</span></div><div><small>Remaining repayments</small><strong>{money(result.remaining)}</strong><span>{result.rows.length-Number(form.paid)} instalments · includes future interest & tax</span></div></div><dl className="loan-result-details"><div><dt>{form.mode==="emi"?"Base EMI (excl. tax)":"Monthly payment (incl. interest tax)"}</dt><dd>{money(result.basePayment)}</dd></div><div><dt>Total interest · full term</dt><dd>{money(result.interest)}</dd></div><div><dt>Total tax · full term</dt><dd>{money(result.taxes)}</dd></div><div><dt>Upfront fee incl. tax</dt><dd>{money(result.upfront)}</dd></div><div><dt>Total payable · full term incl. fee & tax</dt><dd>{money(result.total)}</dd></div><div><dt>Scheduled final payment</dt><dd>{result.rows.at(-1)?.due}</dd></div></dl></div>}
      <p className="loan-assumptions">Assumes a constant rate, on-time monthly payments, and fees paid upfront. “Already paid” means the first N scheduled instalments were paid in full. Remaining repayments exclude upfront fees. No new card purchases, late fees, prepayments or rate changes are modelled. Actual card interest can be calculated daily; this monthly estimate is not your statement balance.</p>
      <div className="dash-form-foot"><span>Figures update as you change the inputs.</span><div>{editing!==null && <button type="button" className="dash-secondary" onClick={()=>{setEditing(null);setForm(example);setMessage("Edit cancelled. Saved loan unchanged.");}}>Cancel edit</button>}<button type="submit" className="dash-primary" disabled={!result}>{editing===null?"Add loan":"Save changes"} +</button></div></div>
    </form>}
    <p className="loan-status" role="status">{message}</p>
    {showForm && result && <details className="loan-schedule"><summary>Repayment schedule · principal, interest & remaining balance</summary><p>“Paid” is based on the instalment count you entered, not a bank payment confirmation.</p><div className="dash-table-scroll"><table><thead><tr><th># / STATUS</th><th>DUE DATE</th><th>PRINCIPAL</th><th>INTEREST</th><th>INTEREST TAX</th><th>PAYMENT</th><th>BALANCE</th></tr></thead><tbody>{currentRows.map(row=><tr key={row.number}><td>{row.number} · {row.number<=Number(form.paid)?"Paid (entered)":"Scheduled"}</td><td>{row.due}</td><td>{money(row.principal)}</td><td>{money(row.interest)}</td><td>{money(row.tax)}</td><td>{money(row.total)}</td><td>{money(row.balance)}</td></tr>)}</tbody></table></div><div className="loan-pagination"><button className="dash-secondary" disabled={schedulePage===0} onClick={()=>setPage(schedulePage-1)}>← Previous</button><span>{schedulePage*12+1}–{Math.min((schedulePage+1)*12,result.rows.length)} of {result.rows.length} instalments</span><button className="dash-secondary" disabled={(schedulePage+1)*12>=result.rows.length} onClick={()=>setPage(schedulePage+1)}>Next →</button></div></details>}
    <p className="loan-sources">Calculation references: <a href="https://www.icici.bank.in/personal-banking/loans/personal-loan/emi-calculator/emi-calculator-faqs" target="_blank" rel="noreferrer">ICICI Bank EMI guidance</a> · <a href="https://www.hdfc.bank.in/credit-cards/emi-calculator" target="_blank" rel="noreferrer">HDFC Bank card EMI guidance</a>. Use your lender’s quoted terms.</p>
  </section>;
}
function calculateSaved(form: LoanForm) { return estimate(form); }


