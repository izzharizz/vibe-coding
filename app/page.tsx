"use client";

import { useState } from "react";

function Arrow() { return <span aria-hidden="true">↗</span>; }
function Mark() { return <svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M7 27 18 7l11 20H7Z" stroke="currentColor" strokeWidth="2"/><path d="m12 27 6-11 6 11M18 7v9" stroke="currentColor" strokeWidth="2"/></svg>; }
const periods = {
  October: { total: "24,850", average: "802", count: 48, food: "8,450", shopping: "6,200", transport: "3,400", other: "6,800", path: "M0 120 C30 120 26 92 58 95 S100 125 130 85 S175 90 200 65 S240 90 270 50 S305 55 330 25 S370 45 410 10" },
  September: { total: "28,400", average: "947", count: 56, food: "9,200", shopping: "7,800", transport: "4,100", other: "7,300", path: "M0 125 C25 110 35 120 60 95 S105 105 130 70 S175 95 200 55 S235 50 270 65 S305 20 335 35 S375 15 410 5" },
};
type Month = keyof typeof periods;
export default function Home() {
  const [month, setMonth] = useState<Month>("October");
  const [method, setMethod] = useState(0);
  const data = periods[month];
  const methods = [
    { title: "A few details. All accounted for.", text: "A coffee, a grocery run, a ride home. Record the amount, date, and category while it’s fresh in your mind.", label: "MANUAL ENTRY", rows: [["Description", "Morning coffee"], ["Amount", "₹180.00"], ["Category", "Food & dining"], ["Date", "24 October 2026"]] },
    { title: "Your statement. A clearer picture.", text: "Bring spending together from bank exports, then review the entries before adding them. Supported formats are still being defined.", label: "PLANNED IMPORT WORKFLOW", rows: [["Source", "Bank export"], ["Step 01", "Select your file"], ["Step 02", "Review transactions"], ["Step 03", "Confirm entries"]] },
    { title: "From your notebook to your overview.", text: "The planned photo workflow turns handwritten expenses into editable drafts. Check every amount and category before anything is saved.", label: "PLANNED PHOTO WORKFLOW", rows: [["Notebook entry", "24 Oct · Groceries · 450"], ["Extracted amount", "₹450.00"], ["Suggested category", "Groceries"], ["Next step", "Review & confirm"]] },
  ];
  return (
    <main id="top">
      <a className="skip-link" href="#content">Skip to content</a>
      <section className="hero">
        <div className="landscape" aria-hidden="true" />
        <header className="header wrap">
          <a className="brand" href="#top" aria-label="Clarity home"><Mark/><span>clarity<span className="brand-caption">PERSONAL FINANCE, SIMPLIFIED</span></span></a>
          <nav aria-label="Main navigation"><a className="current" href="#top">Home</a><a href="#features">The essentials</a><a href="#how-it-works">How it works</a></nav>
          <a className="button small" href="/dashboard">Open dashboard <Arrow/></a>
        </header>
        <div className="hero-grid wrap" id="content">
          <div className="hero-copy"><div className="eyebrow"><span className="status-dot"/> A LITTLE CLARITY. EVERY DAY.</div><h1>Your money.<br/><span>A clearer<br/>picture.</span></h1><p>Know where it goes. Understand your habits.<br className="desktop-break"/> Turn everyday expenses into a little more<br className="desktop-break"/> peace of mind.</p><div className="hero-actions"><a className="button" href="/dashboard">Explore your spending <Arrow/></a><a className="text-button" href="#how-it-works"><span className="play">▷</span> See how it works</a></div><div className="hero-note">Made for life in rupees. Built around you.</div></div>
          <div className="preview-stack" id="preview">
            <div className="preview-caption"><span className="status-dot"/> A GLIMPSE OF YOUR MONTH <span>ILLUSTRATIVE DEMO</span></div>
            <div className="glass-card">
              <div className="card-top"><div><p className="card-label">Total spending</p><div className="spending" aria-live="polite">₹{data.total}<span>.00</span></div></div><label className="period"><span className="sr-only">Preview month</span><select value={month} onChange={e => setMonth(e.target.value as Month)}><option>October</option><option>September</option></select></label></div>
              <p className="comparison">{month === "October" ? "↘ 12.5% less" : "September overview"} <span>{month === "October" ? "than last month" : "Your spending, at a glance"}</span></p>
              <div className="chart"><div className="chart-grid"/><svg viewBox="0 0 410 150" role="img" aria-label={`${month} illustrative cumulative spending chart`}><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a5f4e9" stopOpacity=".35"/><stop offset="100%" stopColor="#a5f4e9" stopOpacity="0"/></linearGradient></defs><path d={`${data.path} L410 150 L0 150Z`} fill="url(#fill)"/><path d={data.path} fill="none" stroke="#b6fff0" strokeWidth="2.5"/><circle cx="410" cy={month === "October" ? 10 : 5} r="4" fill="#dbfff6"/></svg><div className="chart-labels"><span>01 {month.slice(0,3)}</span><span>07</span><span>14</span><span>21</span><span>{month === "October" ? "31" : "30"} {month.slice(0,3)}</span></div></div>
              <div className="mini-stats"><div><span>↗</span><p>Daily average</p><strong>₹{data.average}</strong></div><div><span>≋</span><p>Transactions</p><strong>{data.count} <small>entries</small></strong></div><div><span>◷</span><p>Top category</p><strong>Food & dining</strong></div></div>
              <div className="category-heading"><span>Where it went</span><span>THIS MONTH</span></div><div className="category-bar"><i/><i/><i/><i/></div><div className="category-key">{[["Food",data.food],["Shopping",data.shopping],["Transport",data.transport],["Other",data.other]].map(([name,value],i)=><div key={name}><span className={`dot dot-${i}`}/><span>{name}</span><strong>₹{value}</strong></div>)}</div>
            </div>
            <div className="review-pill"><span className="check">✓</span><div>Your numbers. Your say.<small>Review every imported entry before it’s saved.</small></div></div>
          </div>
        </div>
        <div className="hero-bottom wrap"><div className="principles"><span><b>₹</b> Made for INR</span><span><b>▤</b> Less effort. More insight.</span><span><b>✓</b> You stay in control</span></div><span className="signature">Small steps.<br/>Clearer tomorrows.</span></div>
      </section>
      <section className="essentials wrap" id="features"><div className="section-heading"><div><p className="eyebrow">JUST WHAT MATTERS</p><h2>Less noise.<br/>More understanding.</h2></div><p>You don’t need another complicated spreadsheet.<br/>Just a simple way to see your everyday spending.</p></div><div className="feature-grid">{[["01","Every expense, in its place.","Keep daily spending together with straightforward entries and useful categories.","↗"],["02","See the bigger picture.","Explore monthly totals and category breakdowns to understand where your money goes.","◷"],["03","Your records. Your way.","Start with manual entries. Bank exports and handwritten photos are the next steps.","▤"]].map(([number,title,text,icon])=><article key={number}><div className="feature-top"><span>{icon}</span><small>{number}</small></div><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section className="workflow wrap" id="how-it-works"><div className="workflow-copy"><p className="eyebrow">FROM EVERYDAY LIFE TO EVERYDAY CLARITY</p><h2>Bring your spending<br/>into focus.</h2><p>Explore three ways to capture the little things.<br/>One clear place to understand them.</p><div className="method-tabs" role="tablist" aria-label="Entry methods">{["Type it","Import it","Snap it"].map((label,i)=><button key={label} role="tab" id={`tab-${i}`} aria-selected={method===i} aria-controls="method-panel" tabIndex={method===i?0:-1} onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault(); const next=(method+(e.key==='ArrowRight'?1:2))%3; setMethod(next); document.getElementById(`tab-${next}`)?.focus();}}} onClick={()=>setMethod(i)}>{label}<span>0{i+1}</span></button>)}</div><h3>{methods[method].title}</h3><p>{methods[method].text}</p></div><div className="entry-preview" id="method-panel" role="tabpanel" aria-labelledby={`tab-${method}`}><div className="entry-title"><span className="check">{method===2?"▧":"+"}</span><span>{methods[method].label}</span><small>PREVIEW</small></div>{methods[method].rows.map(([label,value])=><div className="entry-row" key={label}><span>{label}</span><strong>{value}</strong></div>)}<div className="entry-foot"><span>✓</span> A clear record starts with the right details.</div></div></section>
      <section className="closing wrap"><p className="eyebrow">A FRESH PERSPECTIVE ON YOUR FINANCES</p><h2>Make sense of your spending.<br/><span>One day at a time.</span></h2><a className="button" href="/dashboard">Open your dashboard <Arrow/></a></section>
      <footer className="wrap"><a className="brand" href="#top"><Mark/><span>clarity</span></a><p>A little more clarity. A little less guesswork.</p><a href="#top">Back to top ↑</a></footer>
    </main>
  );
}

