import { FLIGHT, REALMS } from "../config.js";

const cache = {};
/** Loads one ship's launch frames ahead of time. Returns the image list; frames that are not ready are simply skipped. */
export function launchFrames(realm) {
  return (cache[realm] ??= Array.from({ length: FLIGHT.launchFrames }, (_, i) => {
    const img = new Image();
    img.decoding = "async"; img.src = `/media/launch/${REALMS[realm].side}-${String(i).padStart(2, "0")}.webp`;
    img.decode?.().catch(() => {});
    return img;
  }));
}
