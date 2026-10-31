"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon, { type IconName } from "./ui-icon";
const sections: { id: string; title: string; icon: IconName; nested?: boolean }[] = [
  { id: "overview", title: "Overview", icon: "overview" },
  { id: "add-expenses", title: "Add expenses", icon: "plus" },
  { id: "loans", title: "Loans & EMIs", icon: "loan", nested: true },
  { id: "transactions", title: "Transactions", icon: "transactions" },
  { id: "monthly-review", title: "Monthly review", icon: "chart" },
  { id: "summary", title: "Summary", icon: "document" },
];
export default function Sidebar() {
  const [active, setActive] = useState("overview");
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = "overview";
      for (const section of sections) {
        const element = document.getElementById(section.id);
        if (element && element.getBoundingClientRect().top <= Math.min(window.innerHeight * .35, 220)) current = section.id;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 10) current = "summary";
      setActive(current);
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => { window.removeEventListener("scroll", queue); window.removeEventListener("resize", queue); cancelAnimationFrame(frame); };
  }, []);
  return <aside className="dash-sidebar">
    <Link href="/" className="dash-brand"><span className="dash-brand-mark">c</span> clarity<span className="dash-brand-period">.</span></Link>
    <span className="dash-workspace">YOUR PERSONAL SPACE</span>
    <nav aria-label="Dashboard navigation">{sections.map(section => <a key={section.id} href={`#${section.id}`} className={`${active === section.id ? "dash-nav-active" : ""} ${section.nested ? "dash-nav-child" : ""} ${active === "loans" && section.id === "add-expenses" ? "dash-nav-parent" : ""}`} aria-current={active === section.id ? "location" : undefined} onClick={() => setActive(section.id)}><Icon name={section.icon} size={18}/><span>{section.title}</span>{section.id==="add-expenses" && <span className="dash-nav-count">4</span>}</a>)}</nav>
    <div className="dash-sidebar-note"><div className="workspace-status"><i/> Demo workspace</div><p>Explore freely.<br/>Changes reset on refresh.</p></div>
    <div className="dash-profile"><span>H</span><div>Personal workspace<small>Indian rupee · INR</small></div></div>
    <Link className="dash-back" href="/">← Back to home</Link>
  </aside>;
}

