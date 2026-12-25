import { pickExample } from "../lib/example.js";

/** Optional button on the empty map. Nothing happens until it is pressed. */
export default function TryExample({ excluded, onTry, top }) {
  const pair = pickExample(excluded); if (!pair) return null;
  return <button type="button" data-ui data-example className="chip pointer-events-auto absolute pointer-coarse:!h-11" style={{ top }} aria-label={`Try an example: ${pair.join(" and ")}`} onClick={(e) => { e.stopPropagation(); onTry(pair); }}>Try an example</button>;
}
