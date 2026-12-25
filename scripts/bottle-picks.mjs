// Which candidate photo each bottle uses. s: folder, i: candidate, x: horizontal crop, poly: outline when the box overlaps.
// Coordinates are fractions of the photo fitted into a square.
const a = (i, x) => ({ s: "raw", i, x }), b = (i, x) => ({ s: "raw2", i, x });
export const picks = {
  "dior-sauvage": a(0, [0, 0.39]), "creed-aventus": a(1), "armani-acqua-di-gio": a(0, [0.5, 1]), "armani-acqua-di-gio-profumo": a(2), "versace-eros": a(0, [0.51, 1]),
  "ysl-la-nuit-de-lhomme": b(7), "ysl-y-edp": a(0), "hermes-terre-dhermes": b(2), "viktor-rolf-spicebomb": a(0), "viktor-rolf-spicebomb-extreme": a(0), "rabanne-1-million": a(0, [0.53, 1]),
  "jpg-le-male": b(0), "jpg-le-male-le-parfum": a(0, [0, 0.475]), "dior-homme-intense": a(1), "dior-fahrenheit": a(0, [0, 0.4]), "prada-lhomme": a(0), "prada-luna-rossa-carbon": a(0),
  "mugler-amen": b(4, [0, 0.455]), "guerlain-lhomme-ideal-edp": a(2), "azzaro-wanted-by-night": a(2), "givenchy-gentleman-edp": a(0, [0.545, 1]), "valentino-uomo-born-in-roma-intense": b(1),
  "burberry-london-men": a(1), "tom-ford-noir-extreme": a(1), "tom-ford-grey-vetiver": a(0, [0, 0.465]), "creed-green-irish-tweed": a(2), "pdm-layton": a(1), "pdm-herod": a(3),
  "armani-code": { s: "raw2", i: 0, poly: [[0.55, 0.07], [0.557, 0.2], [0.565, 0.345], [0.567, 0.93], [0.9, 0.95], [0.9, 0.07]] },
  "versace-dylan-blue": a(1, [0, 0.435]), "dolce-gabbana-the-one-men": { s: "raw", id: "dolce-gabbana-the-one-women", i: 1, x: [0, 0.44] }, "bvlgari-man-in-black": a(0, [0, 0.43]), "ralph-lauren-polo": a(1),
  "davidoff-cool-water": { s: "raw", i: 1, poly: [[0.1, 0.08], [0.42, 0.08], [0.42, 0.29], [0.47, 0.305], [0.508, 0.33], [0.508, 0.99], [0.1, 0.99]] },
  "issey-miyake-leau-dissey-homme": b(0, [0.463, 0.86]), "ysl-black-opium": a(0, [0, 0.46]), "ysl-libre": a(1), "ysl-mon-paris": a(1, [0, 0.42]), "lancome-la-vie-est-belle": a(1, [0, 0.435]),
  "carolina-herrera-good-girl": a(0, [0.55, 1]), "dior-miss-dior": a(2), "dior-jadore": a(1),
  "dior-hypnotic-poison": { s: "raw2", i: 0, poly: [[0.66, 0.27], [0.625, 0.33], [0.625, 0.39], [0.655, 0.445], [0.655, 0.465], [0.585, 0.487], [0.53, 0.53], [0.502, 0.585], [0.505, 0.65], [0.525, 0.72], [0.57, 0.81], [0.63, 0.885], [1, 0.95], [1, 0.27]] },
  "viktor-rolf-flowerbomb": a(3), "dolce-gabbana-light-blue": a(3), "dolce-gabbana-the-one-women": a(0, [0.26, 1]), "pdm-delina": a(1), "mugler-alien": a(1), "mugler-angel": a(2), "gucci-flora-gorgeous-gardenia": a(2),
  "gucci-guilty-pour-femme": b(4, [0.51, 1]), "marc-jacobs-daisy": b(1, [0, 0.405]),
  "burberry-her": { s: "raw2", i: 1, poly: [[0, 0.1], [0.418, 0.1], [0.418, 0.35], [0.443, 0.36], [0.443, 0.98], [0, 0.98]] },
  "chloe-eau-de-parfum": a(0), "narciso-rodriguez-for-her": a(1), "prada-paradoxe": b(4), "prada-candy": a(0, [0, 0.395]), "valentino-donna-born-in-roma": a(1), "armani-si": a(2), "armani-my-way": a(1),
  "givenchy-linterdit": b(3, [0.57, 1]),
  "lancome-idole": { s: "raw2", i: 0, poly: [[0.1, 0.1], [0.44, 0.1], [0.44, 0.265], [0.492, 0.285], [0.492, 0.98], [0.1, 0.98]] },
  "lancome-tresor": b(4, [0, 0.435]), "guerlain-shalimar": b(4, [0.525, 1]), "guerlain-mon-guerlain": b(4, [0, 0.44]),
  "ariana-grande-cloud": { s: "raw2", i: 0, poly: [[0.567, 0.2], [0.567, 0.59], [0.578, 0.605], [0.555, 0.607], [0.535, 0.622], [0.525, 0.648], [0.518, 0.668], [0.498, 0.682], [0.482, 0.71], [0.482, 0.75], [0.5, 0.775], [1, 0.8], [1, 0.2]] },
  "versace-bright-crystal": a(1), "kayali-vanilla-28": b(0, [0.51, 1]), "mfk-baccarat-rouge-540": a(2), "le-labo-santal-33": a(2), "le-labo-another-13": a(2), "le-labo-rose-31": a(0),
  "tom-ford-tobacco-vanille": a(2), "tom-ford-oud-wood": a(0, [0, 0.445]), "tom-ford-black-orchid": a(1), "tom-ford-lost-cherry": a(1), "tom-ford-neroli-portofino": a(3), "tom-ford-ombre-leather": a(2), "tom-ford-tuscan-leather": a(0, [0.532, 1]),
  "byredo-gypsy-water": a(0), "byredo-bal-dafrique": a(1), "byredo-mojave-ghost": a(1), "calvin-klein-ck-one": a(0, [0, 0.445]), "diptyque-tam-dao": a(2), "diptyque-orpheon": a(0), "margiela-jazz-club": a(1), "margiela-lazy-sunday-morning": a(0, [0.56, 1]),
  "mfk-grand-soir": a(1), "mfk-oud-satin-mood": a(1), "initio-oud-for-greatness": a(1), "nishane-hacivat": b(6), "nishane-ani": a(0), "montale-arabians-tonka": a(1), "kilian-angels-share": a(2), "xerjoff-naxos": b(0), "jo-malone-velvet-rose-oud": b(3),
};
// Per-photo tuning. t: how white a pixel must be to count as backdrop (higher protects pale glass). y: vertical crop for floor reflections.
const pale = ["ariana-grande-cloud", "lancome-tresor", "le-labo-another-13", "le-labo-rose-31", "byredo-gypsy-water", "byredo-bal-dafrique", "burberry-her", "mugler-angel", "kayali-vanilla-28", "margiela-jazz-club", "margiela-lazy-sunday-morning", "dolce-gabbana-light-blue", "ysl-libre", "ysl-mon-paris", "lancome-la-vie-est-belle", "chloe-eau-de-parfum", "prada-paradoxe", "diptyque-tam-dao", "diptyque-orpheon", "dolce-gabbana-the-one-men", "guerlain-mon-guerlain", "calvin-klein-ck-one", "guerlain-shalimar", "marc-jacobs-daisy", "carolina-herrera-good-girl", "dolce-gabbana-the-one-women"];
for (const id of pale) picks[id].t = 251;
picks["versace-eros"].y = [0, 0.823];
picks["jpg-le-male-le-parfum"].y = [0, 0.851];
picks["givenchy-gentleman-edp"].y = [0, 0.911];
picks["lancome-la-vie-est-belle"].poly = [[0, 0], [0.42, 0], [0.42, 0.325], [0.455, 0.34], [0.455, 0.365], [0.42, 0.395], [0.42, 1], [0, 1]];
picks["issey-miyake-leau-dissey-homme"].y = [0.058, 1];
picks["byredo-bal-dafrique"].y = [0, 0.921];
