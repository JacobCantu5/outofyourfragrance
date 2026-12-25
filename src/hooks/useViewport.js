import { useEffect, useState } from "react";
import { isCompact, isShort } from "../lib/stage.js";

const read = () => { const { clientWidth: width, clientHeight: height } = document.documentElement; // not innerWidth: on phones that grows when anything overflows the page
  return { width, height, compact: isCompact(width, height), short: isShort(width, height) }; };

/** compact: phones and small tablets, which get the touch layout. */
export function useViewport() {
  const [size, set] = useState(read);
  useEffect(() => {
    let t;
    const on = () => { clearTimeout(t); t = setTimeout(() => set((s) => { const n = read(); return n.width === s.width && n.height === s.height ? s : n; }), 80); };
    window.addEventListener("resize", on);
    return () => { clearTimeout(t); window.removeEventListener("resize", on); };
  }, []);
  return size;
}

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
