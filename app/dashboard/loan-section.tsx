"use client";
import { useEffect, useRef } from "react";
import Icon from "./ui-icon";
import LoanPlanner from "./loan-planner";
export default function LoanSection() {
  const disclosure = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    let frame = 0;
    function reveal() {
      if (disclosure.current) disclosure.current.open = true;
      frame = requestAnimationFrame(() => {
        disclosure.current?.querySelector("summary")?.focus({ preventScroll: true });
        disclosure.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
      });
    }
    function onClick(event: MouseEvent) {
      const anchor = event.target instanceof Element ? event.target.closest('a[href="#loans"]') : null;
      if (!anchor) return;
      event.preventDefault();
      history.pushState(null,"","#loans");
      reveal();
    }
    function onHash() { if (location.hash === "#loans") reveal(); }
    document.addEventListener("click",onClick);
    window.addEventListener("hashchange",onHash);
    onHash();
    return () => {document.removeEventListener("click",onClick);window.removeEventListener("hashchange",onHash);cancelAnimationFrame(frame);};
  }, []);
  return <details className="loan-disclosure" id="loans" ref={disclosure}>
    <summary><span className="loan-disclosure-icon"><Icon name="loan" size={24}/></span><span><strong>Loans & EMIs</strong><small>Plan repayments or correct an existing loan.</small></span><span className="loan-special-label">SPECIAL ENTRY</span><span className="loan-disclosure-arrow"><Icon name="chevron" size={18}/></span></summary>
    <LoanPlanner/>
  </details>;
}

