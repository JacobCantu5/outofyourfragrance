import { useEffect } from "react";
import { motion } from "framer-motion";
import { AUTHOR } from "../lib/author.js";
import Icon from "./Icon.jsx";

export default function About({ onClose }) {
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <motion.div className="absolute inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={(e) => e.target === e.currentTarget && onClose()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <section role="dialog" aria-modal="true" aria-label="About outofyourfragrance" className="panel scroll-thin relative max-h-full w-[min(480px,100%)] overflow-y-auto p-6 text-[15px] leading-relaxed">
        <button type="button" autoFocus onClick={onClose} aria-label="Close" className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-xl hover:bg-white/10"><Icon name="close" size={19} /></button>
        <h2 className="m-0 mb-2 pr-10 text-[20px] font-semibold">About outofyourfragrance</h2>
        <p className="m-0 mb-3">Pick up to three scent notes and see which of 100 fragrances orbit them. The closer a bottle sits to your notes, the better it matches.</p>
        <p data-author className="m-0 mb-3">Built by {AUTHOR.url ? <a href={AUTHOR.url} rel="me" className="text-[var(--accent)] underline underline-offset-2">{AUTHOR.name}</a> : AUTHOR.name}.</p>
        <p className="m-0 mb-3">This is an independent project. It sells nothing and is not connected to any brand or shop shown here. Brand names and product photos belong to their owners.</p>
        <p className="m-0 mb-3">Ratings, notes and season votes come from the Fragrantica community, by way of a public dataset. Prices are estimates.</p>
        <p className="m-0 mb-3"><a href="/fragrances" className="text-[var(--accent)] underline underline-offset-2">See all 100 fragrances as a list</a></p>
        <p className="m-0 mb-3">Questions, or a photo you own that should come down? Email <a href="mailto:jacobcantu06@gmail.com" className="text-[var(--accent)] underline underline-offset-2 [overflow-wrap:anywhere]">jacobcantu06@gmail.com</a>.</p>
        <p className="m-0">Your shelf and settings stay in this browser and are not sent anywhere.</p>
      </section>
    </motion.div>
  );
}
