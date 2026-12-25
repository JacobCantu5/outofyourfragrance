// The part of the window bottles may use at normal zoom: right of the note rail, below the top rows, clear of the star dial.
export const DIAL = { size: 224, margin: 14 };
/** Phones and small tablets get the touch layout. */
export const isCompact = (width, height) => width < 1100 || height < 560;
/** A phone on its side: one row on top and the bar down the right edge. */
export const isShort = (width, height) => height < 560 && width > height;
export function stageFor({ width, height }) {
  if (isShort(width, height)) return { x0: 6, y0: 56, x1: width - 78, y1: height - 6, solids: [], compact: true };
  // touch layout: two rows of buttons on top, one bar at the bottom, and the whole width for the map
  if (isCompact(width, height)) return { x0: 6, y0: 106, x1: width - 6, y1: height - 78, solids: [], compact: true };
  const r = DIAL.size / 2;
  return { x0: 206, y0: 116, x1: width - 20, y1: height - 16, solids: [{ x: width - DIAL.margin - r, y: height - DIAL.margin - r, r: r + 4 }] };
}
