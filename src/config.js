// Everything worth tweaking lives here.

// How dominant a note is in a fragrance: tier weight x place in the list x accord bonus, scaled so that 1 is the strongest.
export const SCORE = {
  tier: { top: 1.0, heart: 1.4, base: 1.6 },
  synergy: 0.15, // for each extra layer that lists the note again
  accord: 0.2, // when the note is part of the fragrance's main character
  full: 1.6 * 1.2, // the raw score that counts as 1: first in the base, with the bonus
  close: [0.15, 0.25], // pull toward a sun when only similar notes are there
  quality: { coverage: 0.6, score: 0.3, tie: 0.1 }, // chosen notes present, how dominant they are, then rating and votes
};
// How many bottles the map shows at first, how many "Show more" adds, and the most it will ever hold.
export const SHOWN = { first: 38, more: 40, most: 118 };
export const SHOWN_PHONE = { first: 16, more: 8, most: 32 };

export const MAX_NOTES = 3;

export const REALMS = {
  men: { id: "men", label: "Men's Realm", gender: "male", side: "left", streaks: ["#0b6fd6", "#35c8f2", "#d9f8ff"] },
  women: { id: "women", label: "Women's Realm", gender: "female", side: "right", streaks: ["#c4584a", "#f0a35e", "#ffe9c9"] },
  shared: { id: "shared", label: "Shared Realm", gender: "unisex", side: "center", streaks: ["#5b3df0", "#a78bff", "#eee6ff"] },
};

// The place for "Start from a perfume I love". Not a realm: it holds every fragrance, arranged around one of them.
export const SIMILAR = { id: "similar", label: "Similar Scents", side: "center", streaks: ["#0f8f74", "#5fe0b4", "#e2fff3"] };
export const SHOWN_SIMILAR = { first: 24, more: 24, most: 48 };
export const SHOWN_SIMILAR_PHONE = { first: 12, more: 12, most: 24 };

// Flight timing in milliseconds. A realm switch skips the launch and stays in hyperspace a little longer.
export const FLIGHT = { launch: 800, warp: 1100, arrive: 600, switchWarp: 1700, launchFrames: 24 };

// Bottle heights in pixels. The layout picks the largest size that fits, up to a share of the stage height.
export const BOTTLE = { max: 128, min: 22, phoneMin: 18, crowded: 40, share: 0.125, partialTwo: 0.8, partialOne: 0.66, hoverScale: 1.4 };

export const ORBIT_SPEED = 0.045; // radians per second on the innermost ring
export const COPIED_MS = 1500;

// How community votes become what you see. Longevity runs 1 to 5, projection 1 to 4.
export const PERFORMANCE = { longevity: [2.5, 4.5], sillage: [1.6, 3.2], long: 3.6, strong: 2.5 };
// A bottle fits a season (or day/night) when it gets at least this share of the votes its best season got.
export const FIT = 0.6;
export const LAYER_PAIRS = 5; // how many layering suggestions to draw
export const ZOOM = { min: 0.7, max: 3.2, fly: 2.1, phoneMax: 5, phoneFly: 2.6 };

// Boarding pads in the hangar image, as fractions of its width and height (printed by render/hangar.py).
export const PADS = {
  men: { x: 0.2576, y: 0.8324, rx: 0.1163, ry: 0.0851 },
  women: { x: 0.7424, y: 0.8324, rx: 0.1163, ry: 0.0851 },
  shared: { x: 0.5, y: 0.7188, rx: 0.0776, ry: 0.035 },
};
export const SHELF_DOOR = { x: 0.6552, y: 0.5488, rx: 0.0269, ry: 0.0953 };
