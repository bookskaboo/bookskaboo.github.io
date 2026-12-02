# WoW Forever dungeon quests

Static quest guides for all 28 dungeon instances, with separate Alliance and Horde pages. Both include shared quests, minimum and suggested levels, NPC pickup and delivery locations, and nested prerequisite threads. Each coordinate opens a local zone map with the NPC's position marked. Dark mode is the default, with a saved light/dark preference.

All 28 dungeons have been audited for both factions. Connected quests use one card per chain, with expandable follow-up steps and branches. Alternative IDs, class-specific versions and turn-in NPCs are grouped while retaining their individual details. Optional breadcrumb quests appear as optional lead-ins, separate from required prerequisites. Group definitions live in `quest-groups.json`; search includes every grouped step and variant ID. Click a quest reference within a chain to open its step. Long chains cap visual indentation so the text remains readable.

- [Alliance](https://bookskaboo.github.io/wow-forever-dungeon-quests/alliance.html)
- [Horde](https://bookskaboo.github.io/wow-forever-dungeon-quests/horde.html)

GitHub Pages serves these files directly; no build or dependencies are needed. For local preview, serve this folder with a static HTTP server. Opening HTML through a file URL will prevent the JSON quest data from loading.

The editable source project is `D:/Wow/wow-forever-dungeon-quests`. Its `dist/` files are copied here for publication. Run `node check.mjs` in that source project before syncing future updates.

Quest data snapshot: 30 November 2026. Quest metadata is derived from QuestieDB Forever data and corrections, ForeverDB, and linked dungeon guides. Sources and availability notes appear at the bottom of each faction page. QuestieDB data is licensed under GPL 3.0; its license is in `notices/QuestieDB-LICENSE.txt`. Map artwork is © Blizzard Entertainment, sourced via wowforever.ninja; each popup links to its source page. World of Warcraft and its characters, quest names, and locations belong to Blizzard Entertainment.
