// The optional note mix: three shares that always add up to 100.

export const evenMix = (n) => { const base = Math.floor(100 / n), out = Array(n).fill(base); for (let i = 0; i < 100 - base * n; i++) out[i]++; return out; };

/** Move one slider; the others give or take in proportion to what they had. Whole numbers, always 100 in total. */
export function setShare(mix, index, value) {
  const v = Math.max(0, Math.min(100, Math.round(value))), rest = 100 - v, others = mix.map((_, i) => i).filter((i) => i !== index);
  const had = others.reduce((s, i) => s + mix[i], 0), out = [...mix];
  out[index] = v;
  let left = rest;
  others.forEach((i, k) => { out[i] = k === others.length - 1 ? left : Math.min(left, Math.round(had ? (mix[i] / had) * rest : rest / others.length)); left -= out[i]; });
  return out;
}

/** 0..1: how close a fragrance's own balance of the chosen notes is to the mix. */
export function mixFit(weights, mix) {
  const t = weights.reduce((a, b) => a + b, 0) || 1, m = mix.reduce((a, b) => a + b, 0) || 1;
  return 1 - weights.reduce((s, w, i) => s + Math.abs(w / t - mix[i] / m), 0) / 2;
}
