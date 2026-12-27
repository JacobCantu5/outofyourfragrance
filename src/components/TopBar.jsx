import { motion } from "framer-motion";
import { REALMS, SHOWN } from "../config.js";
import { BudgetMenu } from "./Budget.jsx";
import Icon from "./Icon.jsx";

export default function TopBar({ realm, onSwitch, onHangar, onShelf, shelfCount, status, open, onResults, filtered, hidden, canFold, onMore }) {
  return (
    <header data-ui className="pointer-events-none absolute inset-x-4 top-3 z-20 grid h-[46px] grid-cols-[1fr_auto_1fr] items-center [&>*]:pointer-events-auto">
      <div className="flex gap-2 justify-self-start">
        <button type="button" onClick={onHangar} className="chip"><Icon name="back" size={16} />Return to hangar</button>
        <button type="button" onClick={onShelf} className="chip" aria-label={`My shelf, ${shelfCount} saved`}><Icon name="bottle" size={16} />My shelf{shelfCount > 0 && <span className="text-[#ffd27a]">{shelfCount}</span>}</button>
        <BudgetMenu />
      </div>
      <div className="flex rounded-full border border-[var(--line)] bg-[var(--panel)] p-1" role="group" aria-label="Realm">
        {Object.values(REALMS).map((r) => (
          <button key={r.id} type="button" aria-pressed={realm === r.id} onClick={() => r.id !== realm && onSwitch(r.id)} className={`relative rounded-full px-4 py-1.5 text-[14px] font-semibold ${realm === r.id ? "text-[var(--bg0)]" : "text-[var(--muted)] hover:text-[var(--ink)]"}`}>
            {realm === r.id && <motion.span layoutId="realm" className="absolute inset-0 rounded-full bg-[var(--accent)]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
            <span className="relative">{r.label}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2 justify-self-end">
        {(hidden > 0 || canFold) && <button type="button" onClick={onMore} className="chip" data-more>{hidden > 0 ? `Show ${Math.min(hidden, SHOWN.more)} more` : "Show fewer"}</button>}
        {status && <button type="button" onClick={onResults} aria-expanded={open} className="chip" data-results-button><span aria-live="polite">{status}</span><span className={filtered ? "text-[#ffd27a]" : ""}><Icon name="list" size={17} /></span></button>}
      </div>
    </header>
  );
}
