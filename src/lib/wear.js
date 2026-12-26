// "What should I wear today?": ranks the bottles a visitor owns for a season and a time of day, by the community votes.
import { fitsSky, SEASONS, skyScore } from "./fit.js";
import { hash } from "./matching.js";

const SOUTH = /^(Australia|Antarctica)\/|Auckland|Fiji|Argentina|Buenos_Aires|Sao_Paulo|Bahia|Fortaleza|Santiago|Montevideo|Asuncion|La_Paz|Lima|Johannesburg|Harare|Maputo|Windhoek|Gaborone|Lusaka|Antananarivo|Mauritius|Jakarta/;
const zoneHere = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; } catch { return ""; } };

/** The season where the visitor probably is, by the calendar month and time zone. They can change it with one tap. */
export function seasonOf(date, zone = zoneHere()) {
  const at = Math.floor(((date.getMonth() + 10) % 12) / 3); // March starts spring in the north
  return SEASONS[(at + (SOUTH.test(zone) ? 2 : 0)) % 4];
}
export const timeOf = (date) => (date.getHours() >= 6 && date.getHours() < 18 ? "day" : "night");

const CLOSE = 0.12; // bottles this near the best one take turns, so the pick changes from day to day
/** Every owned bottle, today's pick first. The same day always gives the same order. */
export function rankToday(owned, perf, sky, date) {
  const day = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`, list = owned.map((id) => ({ id, score: skyScore(perf[id], sky), fits: fitsSky(perf[id], sky) })).sort((a, b) => b.fits - a.fits || b.score - a.score || a.id.localeCompare(b.id));
  if (!list.length) return [];
  const best = list[0], near = list.filter((x) => x.fits === best.fits && best.score - x.score <= CLOSE), turn = (x) => hash(day + x.id);
  return [...near.sort((a, b) => turn(a) - turn(b)), ...list.filter((x) => !near.includes(x))];
}

const WHEN = { day: "in the daytime", night: "at night" };
/** Why this bottle, in one sentence, from the votes alone. */
export function wearReason(p, sky, fits) {
  if (fits) return p.seasons[sky.season] === 1 ? `${sky.season[0].toUpperCase()}${sky.season.slice(1)} is its best season, and people wear it ${WHEN[sky.time]}.` : `People wear it in ${sky.season} and ${WHEN[sky.time]}.`;
  const best = SEASONS.find((s) => p.seasons[s] === 1);
  return `Not a natural fit: people mostly wear it in ${best}, ${p.day === 1 && p.night === 1 ? "day or night" : p.day === 1 ? WHEN.day : WHEN.night}.`;
}
