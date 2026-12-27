import { FIT, PERFORMANCE } from "../config.js";

export const SEASONS = ["spring", "summer", "autumn", "winter"];
const share = (v, [lo, hi]) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));

/** 0..1 scores used for the performance ring: how long it lasts and how far it projects. */
export const ringOf = (p) => ({ lasts: share(p.longevity, PERFORMANCE.longevity), projects: share(p.sillage, PERFORMANCE.sillage) });

/** Does a fragrance suit the dial? sky = { season, time }, each may be null. */
export const fitsSky = (p, { season, time }) => (!season || p.seasons[season] >= FIT) && (!time || p[time] >= FIT);

/** How well it suits the dial, 0..1, for ranking. */
export const skyScore = (p, { season, time }) => ((season ? p.seasons[season] : 1) + (time ? p[time] : 1)) / 2;

export const lastingWord = (v) => (v >= 4 ? "Very long lasting" : v >= PERFORMANCE.long ? "Long lasting" : v >= 3 ? "Moderate" : "Fades early");
export const projectionWord = (v) => (v >= 2.9 ? "Fills a room" : v >= PERFORMANCE.strong ? "Strong" : v >= 2 ? "Moderate" : "Close to the skin");

/** Budget mode. Prices are whole dollars, so the three ranges leave no gap. */
export const BUDGETS = [{ id: "low", label: "$0–100", min: 0, max: 100 }, { id: "mid", label: "$101–299", min: 101, max: 299 }, { id: "high", label: "$300+", min: 300, max: Infinity }];
export const inBudget = (f, id) => { const b = BUDGETS.find((x) => x.id === id); return !b || (f.price >= b.min && f.price <= b.max); };

/** filter = { budget, lasting, shelf }. onShelf(id) says whether a bottle is saved. */
export const passesFilter = (f, p, filter, onShelf) => inBudget(f, filter.budget) && (!filter.lasting || p.longevity >= PERFORMANCE.long) && (!filter.shelf || onShelf(f.id));
export const filterOn = (f) => !!(f.budget || f.lasting || f.shelf);

export const SORTS = {
  match: { label: "Best match" },
  rating: { label: "Highest rated", by: (m, p) => -p.rating },
  lasting: { label: "Longest lasting", by: (m, p) => -p.longevity },
  price: { label: "Lowest price", by: (m) => m.fragrance.price },
};
export const sortMatches = (matches, perf, key) => { const by = SORTS[key]?.by; return by ? [...matches].sort((a, b) => by(a, perf[a.id]) - by(b, perf[b.id])) : matches; };
