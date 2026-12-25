import { useCallback, useEffect, useRef, useState } from "react";
import { REALMS } from "../config.js";
import { sentence, shareOrCopy, writeLink } from "../lib/shareLink.js";
import { prefersReducedMotion } from "./useViewport.js";

/**
 * Sharing the map. view is what is on screen, link is the shared view this visit started from (or null).
 * The address keeps the link until the visitor changes something, so a refresh shows the same view again.
 */
export function useShareView({ view, link, open, tell, showCard }) {
  const now = writeLink(view), start = useRef(link ? writeLink(link).replace(/&open=[^&]*$/, "") : null);
  useEffect(() => { if (start.current && now !== start.current) { start.current = null; window.history.replaceState(null, "", window.location.pathname); } }, [now]);

  // a shared bottle opens its card once the bottles have settled
  const [waiting, setWaiting] = useState(link?.open ?? null), show = useRef(showCard); show.current = showCard;
  useEffect(() => { if (!waiting) return; const t = setTimeout(() => { show.current(waiting); setWaiting(null); }, prefersReducedMotion() ? 300 : 1500); return () => clearTimeout(t); }, [waiting]);

  return useCallback(async (id = open) => {
    const url = window.location.origin + window.location.pathname + writeLink({ ...view, open: id }), names = view.selected;
    const result = await shareOrCopy({ url, title: "outofyourfragrance", text: names.length ? `Fragrances with ${sentence(names)}` : `${REALMS[view.realm].label} on the fragrance star map` });
    if (result === "copied") tell("Link copied");
    if (result === "failed") { window.history.replaceState(null, "", url); tell("Copying is blocked here. The link is in the address bar."); }
  }, [view, open, tell]);
}
