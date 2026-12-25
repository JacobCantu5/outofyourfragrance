import { pickExample } from "../lib/example.js";

/** Optional button on the empty map. Nothing happens until it is pressed. */
export default function TryExample({ excluded, onTry }) {
  const pair = pickExample(excluded); if (!pair) return null;
  return <button type="button" data-ui data-example className="chip pointer-events-auto pointer-coarse:!h-11" aria-label={`Try an example: ${pair.join(" and ")}`} onClick={(e) => { e.stopPropagation(); onTry(pair); }}>Try an example</button>;
}
