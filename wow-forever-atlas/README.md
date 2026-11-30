# WoW Forever Gathering Atlas

A pair of self-contained static webpages for character levels 1–60. The Horde page contains 284 map views across 25 zones; the separate Alliance page contains 307 views across 28 zones. Each uses faction-usable flight points, skinnable targets within two levels of the character, and nearby mining spawn sites. Both pages show full-zone maps with a maximum zoom of 1×.

Starter zones without a mapped in-zone flight point are labelled for ground travel. Some Alliance maps at levels 1–5 are explicitly labelled skinning-only because the targets lack a qualifying nearby mining cluster; Teldrassil has no mining veins in the reference data. No mining pins or proximity claims are invented for those maps. Profession training and tools are still needed to use the targets.

Maps are ordered by character level and then approximate map proximity to the flight path. Walking approaches are described, but distances are horizontal map measurements rather than measured or live-verified walking routes. Community reference spawns may differ from current Forever servers; mining pins indicate potential spawn sites, not currently active nodes.

## Open or preview

Open `index.html` (Horde) or `alliance.html` (Alliance) in a current browser, or use Node.js 18 or newer:

```sh
npm run dev
```

Then open `http://127.0.0.1:4173/`. No dependency installation is required. Level and map selections are remembered in browser-local storage.

## Edit and rebuild

Edit the shared `src/atlas.html` template, faction datasets in `src/data/`, or embedded map artwork in `src/maps/`, then run:

```sh
npm run build
npm run check
```

Commit the updated source and generated `index.html` and `alliance.html`. `src/site-shell.html` provides the faction navigation, standalone styles, sandbox wrapper, and local state bridge. Each faction remembers its own selection. Images and atlas data are embedded, so deployment does not depend on the original data servers or a build service.

## GitHub Pages

This folder is intended for `bookskaboo/bookskaboo.github.io/wow-forever-atlas/`. The existing repository already has `.nojekyll`; no root file or Pages setting needs changing. When the repository’s Pages deployment includes this commit, the page is available at:

https://bookskaboo.github.io/wow-forever-atlas/

Alliance page: https://bookskaboo.github.io/wow-forever-atlas/alliance.html

## Sources and attribution

- [QuestieDB Forever NPC records](https://github.com/Questie/QuestieDB/blob/master/data/Forever/foreverNpcDB.lua): levels, ranks, zone membership, and faction-friendly flight masters.
- [QuestieDB Forever object records](https://github.com/Questie/QuestieDB/blob/master/data/Forever/foreverObjectDB.lua): mining spawn positions.
- [cMaNGOS Classic database](https://github.com/cmangos/classic-db): reference skinning eligibility and positional calibration.
- [wowforever.ninja](https://wowforever.ninja/zones/): zone map artwork and public map projection reference. Map artwork is © Blizzard Entertainment and is used as noncommercial fan reference material.

Data snapshot: 29 November 2026. The application does not claim that all spawn locations or walking approaches have been live-tested. New Forever-only zones without dependable skinning records are not included. Retained data-source notices are in `notices/`; no blanket licence is asserted over third-party data or artwork.
