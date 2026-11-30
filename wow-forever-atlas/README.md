# WoW Forever Gathering Atlas

A self-contained static webpage for character levels 17–60. It contains 231 map views across 22 Horde or contested zones, skinnable mob targets within two levels of the selected character, nearby mining spawn sites, and the nearest mapped Horde-usable flight point inside the same zone.

Maps are ordered by character level and then approximate map proximity to the flight path. Walking approaches are described, but distances are horizontal map measurements rather than measured or live-verified walking routes. Community reference spawns may differ from current Forever servers; mining pins indicate potential spawn sites, not currently active nodes.

## Open or preview

Open `index.html` in a current browser, or use Node.js 18 or newer:

```sh
npm run dev
```

Then open `http://127.0.0.1:4173/`. No dependency installation is required. Level and map selections are remembered in browser-local storage.

## Edit and rebuild

Edit `src/atlas.html`, then run:

```sh
npm run build
```

Commit the updated source and generated `index.html`. `src/site-shell.html` provides the standalone styles, sandbox wrapper, and local state bridge. Images and atlas data are embedded, so deployment does not depend on the original data servers or a build service.

## GitHub Pages

This folder is intended for `bookskaboo/bookskaboo.github.io/wow-forever-atlas/`. The existing repository already has `.nojekyll`; no root file or Pages setting needs changing. When the repository’s Pages deployment includes this commit, the page is available at:

https://bookskaboo.github.io/wow-forever-atlas/

## Sources and attribution

- [QuestieDB Forever NPC records](https://github.com/Questie/QuestieDB/blob/master/data/Forever/foreverNpcDB.lua): levels, ranks, zone membership, and faction-friendly flight masters.
- [QuestieDB Forever object records](https://github.com/Questie/QuestieDB/blob/master/data/Forever/foreverObjectDB.lua): mining spawn positions.
- [cMaNGOS Classic database](https://github.com/cmangos/classic-db): reference skinning eligibility and positional calibration.
- [wowforever.ninja](https://wowforever.ninja/zones/): zone map artwork and public map projection reference. Map artwork is © Blizzard Entertainment and is used as noncommercial fan reference material.

Data snapshot: 29 November 2026. The application does not claim that all spawn locations or walking approaches have been live-tested. New Forever-only zones without dependable skinning records are not included. Retained data-source notices are in `notices/`; no blanket licence is asserted over third-party data or artwork.
