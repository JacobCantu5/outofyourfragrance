# outofyourfragrance

Pick up to three scent notes, set a budget, and see which of 250 fragrances orbit them. Live at https://outofyourfragrance.vercel.app. Works on computers, tablets and phones: React, Vite, Tailwind, Framer Motion, d3-force, with Three.js for space and the hyperspace flight.

## What it does
- **Three realms:** Men's, Women's and Shared (the 53 unisex bottles, which also appear in the other two).
- **Notes:** click to pick, right-click or double-click to exclude. Each picked note can be limited to Top, Heart or Base.
- **Bottle rings:** a wider ring lasts longer, a brighter one projects more, a gold one means you own it.
- **Budget mode:** show only bottles at $0–100, $101–299 or $300+. One choice covers the note map, the results list, "Surprise me" and the map around a perfume. The ranges are `BUDGETS` in `src/lib/fit.js`; the controls are in `src/components/Budget.jsx`.
- **Star dial:** lock a season or a time of day. Bottles that do not fit dim. "Surprise me" finds three notes you have not tried together.
- **Moods:** Date Night, Office Safe, Rainy Day and Summer Fresh set the notes and the dial together.
- **Compare:** drag one bottle onto another, or use Compare on its card.
- **Mix and Layering** (three notes for Layering): weigh the notes against each other, or see pairs of bottles that cover all three.
- **Try an example:** a button on the empty map that lights a two-note pairing. The pairs are in `src/lib/example.js`.
- **Help when nothing fits:** an empty map offers up to three buttons: another realm that has matches for the same choices or, when none does, one choice to loosen. `src/lib/wayOut.js` tries each step against the data first, so a button never leads to another empty map.
- **Shelf extras:** a button below the three shelves opens a pick for today from the Owned bottles (`src/lib/wear.js`, by season, time of day and community votes), a scent profile that counts what the bottles have in common (`src/lib/profile.js`), and export and import (`src/lib/shelfFile.js`). Importing only adds; it never removes or moves a bottle.
- **Start from a perfume:** a separate mode, opened from the hangar, the star map or "Find similar" on a fragrance card. Search by name or brand (accents, typos and part of a name are fine) and the perfume sits in the middle with similar ones around it, closest first. Scene: `src/scenes/Similar.jsx`, loaded only when opened.
- **Where to buy:** off for now. Add `"buyUrl": "https://..."` to a fragrance in `src/data/fragrances.json` and its card shows the link. `npm run check:data` rejects anything that is not a full https address.
- **Plain pages:** `/fragrances` lists everything, and each fragrance (`/fragrances/dior-sauvage`) and note (`/notes/vanilla`) has its own page with links into the star map. `scripts/pages.mjs` writes them from the data on every build, with the sitemap. They are not kept in git.
- **Share:** the Share button (on the map and on each card) makes a link that opens the same view. Links are read and written in `src/lib/shareLink.js`; unknown values are skipped, and a visitor's own excluded notes are never replaced.
- **My shelf:** Owned, Favorite and Wishlist, saved in this browser only.
- **On a phone or small tablet:** tap for a card, pinch to zoom, hold a bottle and drag it onto another to compare. Notes, moods and results open from the bars.
- **Map:** scroll to zoom, drag empty space to move, "Full view" to reset.

## Run it
```
npm install
npm run dev        # development
npm run build      # production build in dist/
npm run preview    # serve the build
```

## Publish
```
npx vercel@latest deploy --prod --yes
```
Uploads this folder to the Vercel project `outofyourfragrance`; `.vercelignore` keeps local files out. Every build first runs `scripts/build-pages.mjs`, which writes the plain list page (`/fragrances`) and the sitemap from the fragrance data. If the address changes, replace it in `index.html`, `public/robots.txt` and `scripts/build-pages.mjs`.

## Tweak it
The touch layout starts below 1100 px wide or 560 px high (`src/lib/stage.js`) and lives in `src/components/Phone.jsx`. `SHOWN_PHONE` sets how many bottles it shows.

`src/config.js` holds the note scoring (`SCORE`), how many bottles show at first (`SHOWN`), flight timing, bottle sizes, orbit speed, zoom limits, realm colors and how well a bottle must suit a season to stay lit (`FIT`). Moods are in `src/lib/presets.js`.

Your name and its link are in `src/lib/author.js`. Fill in `url` and the name becomes a link everywhere.

## Checks
```
npm test                       # matching, layout, mix, layering, surprise and shelf rules
npm run check:data             # 250 fragrances, valid fields and votes, every note in all realms
npm run check:bottles          # which bottle images are present; rewrites BOTTLE_LIST.md
npm run check:visual           # drives the build in Chrome (build first); add "-- --fps" for frame rate
npm run lint
npm run check:extras           # share links and other later features, on a computer and three phone sizes
npm run check:phone            # touch, on four phone and tablet sizes; add "-- --url=https://..." to test the live site
```

## How matches are scored and placed
- **Note score** (0 to 1): tier weight (Top 1.0, Heart 1.4, Base 1.6, plus 0.15 per extra layer) x `1 / log2(rank + 1)` x 1.2 when the note belongs to the fragrance's voted accords. Rank is the note's place within its layer, which is ordered by votes.
- **Close notes** (`src/lib/accords.js`) pull a bottle slightly toward a sun, 0.15 to 0.25. They never make it a match.
- **Match quality:** 60% how many chosen notes it has, 30% average note score, 10% rating and number of votes.
- **One note:** rings, best inside. **Three notes:** the balance of notes sets the direction, quality sets the distance.
- **Two notes:** left to right is the balance, top to bottom is quality. Partial matches fan out behind their own sun.
- The map shows the best 38. "Show more" adds up to 40 at a time, 118 at most.

The first 100 fragrances were chosen by hand. The other 150, added in December 2026, are the most voted-for ones with notes in all three layers, at least two of the 18 notes, an exact shop photo and a listed price. Versions that look the same as a bottle already here were left out. `scripts/price-sources.json` says which shop listing each of those prices came from: the full retail price of a bottle of about 100 ml where one was given.

When adding fragrances, list notes in each layer from most to least noticeable, and give `performance.json` an `accords` list. Without one, close notes stand in for it.

### Similar perfumes
`src/lib/similar.js` is separate from the note matching above. It adds up the notes two perfumes share. Rare notes count more, and a note in a different layer (top, heart or base) counts 0.6. The total is then divided by the size of both note lists, so long lists get no advantage. It compares listed notes only, so a high place means "similar notes", not "smells the same". Search is in `src/lib/search.js`, placement in `src/lib/similarLayout.js`.

## Data analysis
[analysis/](analysis/README.md) uses SQL and Python to study the full vote dataset (57,000 perfumes) and to test the similarity ranking. It is separate from the site and is not uploaded with it.

## Votes and layering
`src/data/performance.json` holds community votes for rating, lasting power, projection, seasons, day or night, and main accords. `node scripts/fetch-votes.mjs` rebuilds it, and also corrects note lists in `fragrances.json`. The exact version of each fragrance is chosen in `scripts/vote-ids.mjs`.

Layering pairs are ranked by note coverage, shared base notes and season. They are not a chemistry prediction: scoring by scent molecules was tested against published human ratings, reached a correlation of only about 0.4, and was left out.

## Images
- **Bottles:** `public/images/bottles/<id>.png`, transparent. Replace a file to replace a bottle. Sources are in `src/data/bottle-sources.json`.
- **Notes:** `npm run fetch:notes` downloads any missing photo; `-- --force` renews all.
- **Rebuilding the bottle bank:** `node scripts/fetch-feeds.mjs`, `npm run fetch:bottles`, `node scripts/match-extra.mjs`, `node scripts/cutout.mjs`. The picks in `scripts/bottle-picks.mjs` refer to the feeds as they were on 24 December 2026, so check the results by eye if you refresh the feeds.
- **Hangar, shelf room, launch frames and Chanel bottles** are Blender renders. Scenes are in `render/`; `scripts/build-media.mjs` and `scripts/import-renders.mjs` convert the output.

Most bottle photos are shop product shots and belong to the shops or brands. The votes were collected from Fragrantica by a third party. The site was published with them as they are, by choice; the About box and list page say who they belong to. If an owner asks for a photo to come down, replace the file and publish again. Prices are estimates for the first 100 fragrances and shop listings from December 2026 for the other 150.
