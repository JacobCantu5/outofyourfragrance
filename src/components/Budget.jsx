import { useEffect, useRef, useState } from "react";
import { BUDGETS } from "../lib/fit.js";
import { useDiscovery } from "../state/discovery.jsx";
import Icon from "./Icon.jsx";
import { Sheet } from "./Phone.jsx";

/** Budget mode: three price ranges. Pressing the chosen one again shows every price. */
export default function BudgetPicker({ onPicked }) {
  const { filter, setFilter } = useDiscovery();
  return (
    <div data-budget>
      <p className="m-0 mb-1.5 text-[13px] text-[var(--muted)]">Estimated price of a full bottle</p>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/35 p-1" role="group" aria-label="Budget">
        {BUDGETS.map((b) => { const on = filter.budget === b.id; return <button key={b.id} type="button" data-budget-range={b.id} aria-pressed={on} onClick={() => { setFilter((f) => ({ ...f, budget: on ? null : b.id })); onPicked?.(); }} className={`h-9 pointer-coarse:h-11 rounded-lg px-2 text-[14px] font-semibold tabular-nums ${on ? "bg-[var(--accent)] text-[var(--bg0)]" : "hover:bg-white/10"}`}>{b.label}</button>; })}
      </div>
    </div>
  );
}

/** The button in the top bar. It opens the ranges below it, and shows the one in use. */
export function BudgetMenu() {
  const { filter } = useDiscovery(), [open, setOpen] = useState(false), root = useRef(null), button = useRef(null), now = BUDGETS.find((b) => b.id === filter.budget);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!root.current.contains(e.target)) setOpen(false); }, key = (e) => { if (e.key !== "Escape") return; e.stopPropagation(); setOpen(false); button.current.focus(); };
    window.addEventListener("pointerdown", away, true); window.addEventListener("keydown", key, true);
    return () => { window.removeEventListener("pointerdown", away, true); window.removeEventListener("keydown", key, true); };
  }, [open]);
  return (
    <div ref={root} className="relative">
      <button ref={button} type="button" data-budget-button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={now ? `Budget, ${now.label}` : "Budget"} className={`chip ${now ? "!border-[var(--accent)] text-[var(--accent)]" : ""}`}>{now ? now.label : <><Icon name="price" size={16} /><span className="max-[1239px]:hidden">Budget</span></>}</button>
      {open && <div className="panel absolute left-0 top-[calc(100%+8px)] z-40 w-[290px] p-3"><BudgetPicker onPicked={() => { setOpen(false); button.current.focus(); }} /></div>}
    </div>
  );
}

/** On a phone: a button beside Share, and a sheet with the same ranges. */
export function BudgetButton({ className, onOpen }) {
  const { filter } = useDiscovery(), now = BUDGETS.find((b) => b.id === filter.budget);
  return <button type="button" data-ui data-budget-button onClick={(e) => { e.stopPropagation(); onOpen(); }} aria-label={now ? `Budget, ${now.label}` : "Budget"} className={`chip absolute z-20 !h-11 min-w-11 justify-center !px-3 ${now ? "!border-[var(--accent)] text-[var(--accent)]" : ""} ${className}`}>{now ? now.label : <Icon name="price" size={19} />}</button>;
}
export function BudgetSheet({ onClose }) { return <Sheet label="Budget" name="budget" onClose={onClose}><BudgetPicker onPicked={onClose} /></Sheet>; }
