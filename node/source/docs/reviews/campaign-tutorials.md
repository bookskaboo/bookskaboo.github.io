# Tutorial timing in a fresh campaign

For the fixes and independent verification, see the [NODE-0921 retest](#node-0921-retest). The following NODE-0920 observations describe the earlier build.

Local browser review for NODE-0920 on December 28, 2026. One fresh unmodded world at `http://127.0.0.1:47941/`, 1280 × 720 CSS pixels, production bundle `index-4BmA2r_M.js`. Used Play and ordinary browser controls at normal speed. No grants, save injection, forced encounters, rule changes or gameplay fixes. This checks campaign entry and return. The [practice review](../typography-style-review.md#guided-practice-browser-review) covers the individual lessons.

## What the player saw

| Campaign checkpoint | Result |
| --- | --- |
| Welcome and first visit to Options | Welcome offered Play and Tutorials. The library offered Basics, Logistics and Control Groups. The early bot hint offered Basics. Escape from its optional invitation restored Show me. |
| First connection at 0:08.92 through Splitter and Merger at 1:06.42 | No forced practice. Routing through a Splitter and Shift-selecting a pair produced no new prompts. The two optional lessons were already available. |
| Simple upgrade at 2:32.32 and Assembler at 4:14.92 | The Basic Core recipe came first. Exploration could enter the queue after Simple. Starting it and making partial payments left the library at three lessons. |
| Exploration at 6:32.32 | No invitation at 8/10. The final paired payment unlocked the map, one point, blueprints and the fourth lesson. The invitation appeared over Upgrades with Start Expansion focused. Escape returned to Upgrades with Road active. The next hint pointed at Road. |
| W1 activated at about 7:14 | Map balance fell to zero. W1 still read “Map Node Unexplored.” The library still had four lessons. Suppression Bot appeared in the Journal at 7:14.22 and the Bot Plant was buildable before travel. |
| First W1 visit | The Goblin Camp guarding Iron prompted Monster Camps. Started from that invitation, connected the stocked Cart and waited through a second check. Finish returned to Home. The unsuppressed camp was still at 0/3 AP on revisiting W1, with no second prompt. All five lessons were available. Starting Monster Camps manually at W1 and choosing Exit practice kept W1 selected. |
| Road at 9:15.22 | Build now included the freight tools. No duplicate Expansion prompt. The next bot hint linked to the Basic upgrade. |
| First Local Survey | Paused dispatch at 10/10 Wood and 7/8 Copper Plates. The field showed Paused. After resuming, field and panel agreed at 12 seconds left with both inputs full. One trip paid one point and the price rose to 12 Wood and 10 Copper Plates. Repeat had been turned off and the queue emptied. |

## Findings to reproduce

1. **An unexplored camp reveals itself through research.** Spend the first point on a camp sector and stop before Travel. [Suppression Bot](../../src/content/research.ts) says “Encounter a Monster Camp.” Its [research trigger](../../src/simulation/researchRuntime.ts) checks nodes in every generated sector. The [tutorial](../../src/tutorials/tutorialUnlocks.ts) checks an encounter or a visited, unlocked camp. Use the same encounter condition for both. Regression cases should cover a report, activation alone, first entry and re-entry.
2. **Finish takes the player away from the camp.** [Finish](../../src/ui/App.tsx) sends non-hint lessons Home. This follows NODE-0040, originally framed around Basics. Preserve the originating sector for an automatic encounter invitation so the player can use the lesson immediately. Keep the existing Basics entry path separate.
3. **Expansion teaches an unavailable shipment.** Exploration unlocked the Expedition Center and blueprints. Road and Cart were absent from Build while Road was still at 0/10. Keep the invitation at the first point and identify the separate Road research in the invitation or closing card. The bot already links to it.
4. **The Journal loses context.** In Options → Journal, filter to Logistics, follow Splitter → View unlock and close Build. The Journal resets to All. Closing it returns to the field instead of Options. Reproduced with the Research filter too. Both rows open the same card. Preserve the selected filter, scroll position and return path.
5. **Automatic discoveries sound like paid projects.** The first Joint, Kiln and Smelter all announced completed research before a Research Center existed. In All, Splitter and Merger each took two rows at the same timestamp. Label automatic discoveries as unlocks and consolidate the linked entries in All.
6. **The autosave date follows the clock.** Reopen Save / Load while paused. The same 00:10:00 autosave showed 5:03:42 PM and then 5:03:47 PM. The 00:03:42 manual checkpoint remained at 4:55:56 PM. The [writer](../../src/persistence/autosave.ts) stores raw state and the [reader](../../src/persistence/saves.ts) supplies the current time when reading it. Save a timestamp at write time and show an unknown date for undated snapshots. This is a metadata issue. No lost progress was observed.

The green Queue research control also accepts a click on locked Exploration. The tooltip and rejection explain the Simple prerequisite, and the queue remains intact. Show the prerequisite beside the selection. The newly opened minimap covered the lab buffers in this layout. It could be moved or hidden.

## Campaign report

The in-game report exported at 2026-12-29 01:03:36 UTC showed seed **1407697914**, elapsed **603,163.1 ms** (10:03.16), Home active and both `expansion` and `monster-camps` acknowledged. The first point was spent on W1. One point remained after the survey. No developer settings or unlocks were used. The report was read after both prompts.

| Extracted | Produced |
| --- | --- |
| 201 Wood, 232 Copper, 104 Iron | 181 Charcoal, 114 Copper Plates, 44 Copper Gears, 21 Simple Cores, 51 Iron Plates, 17 Iron Wire, 16 Basic Cores |

The first 1:06.42 included wiring, building and first production. The next 1:25.90 to Simple and 1:42.60 to Assembler included inspection and routing work. Exploration took 2:17.40 after Assembler, including placing the Assembler and waiting for paired deliveries. The final wait from 8/10 included about 28 seconds observing the open panel. Road ran for 2:42.90 while the player explored and diverted inputs. These are overlapping gameplay intervals. The separate practice wait included a 60-second camp cycle and did not advance Home production. Browser setup, pauses and reporting are outside the campaign clock. This route does not measure optimal completion time.

No browser warnings or errors surfaced in the check. Automatic approval review blocked replacing the live factory with the ten-minute autosave because unsaved progress would be discarded. Canceled that dialog and left the original campaign paused. Persistence across reload, other seeds, Dwarven encounters, later tiers and the published build were not tested.

## NODE-0921 retest

December 28, 2026. Fresh seed **1431654038** on `http://127.0.0.1:47943/`, 1280 × 720, local bundle `index-BMlA1nRV.js`. Used Play, ordinary field input and normal production. Muted and verified both in-game channels. No grants, seed selection, injected save or acceleration. Read the in-game export after both progressive invitations and a revisit. The first point opened W1, which held no camp. A Local Survey earned the point for N1.

| Check | Observed result |
| --- | --- |
| Control Groups | Shift-selecting the two starter Extractors offered practice without changing the selection. Dismissed it and repeated the selection. It stayed dismissed. |
| Early unlocks | Joint at 0:11.68, Kiln at 0:16.69 and Smelter at 0:16.89 were labeled New discovery. Refiner and Research Center followed at 0:37.09. |
| Logistics | First Simple Core unlocked Splitter and Merger at 1:10.79. After their notices cleared, the field offered Logistics. Started it, saw step 1 of 16 and exited. The live lines and both mute settings survived. |
| Journal | All had one Splitter, Merger and Assembler each. Options → Journal → Logistics → Splitter → Build returned to the focused link and filter, then Options. Research → Joint → Build retained the scrolled position and focus after Escape. Simple upgrade → Recipes also returned correctly. |
| Queue and autosave | Selected locked Exploration. Queue was disabled with the missing prerequisite visible. Left it selected through Simple at 2:35.69. Queue enabled and worked. Assembler finished at 4:01.19. The first scheduled autosave retained 5:16:51 PM and 00:05:00 on three reads, two while paused. |
| Expansion | Hidden when queued and during payment, including 8/10. Prompted at 6:21.28 with Road requirements and Maybe later focused. Closing preserved the active Road queue. Map left the lab visible on unlock and close. Show minimap, Hide and M all worked. |
| Camp discovery | Neither activation revealed the Bot Plant, Journal entry or fifth lesson. Visiting W1 did not trigger them either. Traveling to N1 revealed the Goblin Camp guarding Stone, unlocked Suppression Bot and Bot Plant at 8:53.48 and prompted Monster Camps. |
| Finish and revisit | Connected the practice Cart and finished after full suppression. The map identified N1 as current, the actual camp remained at 0/3 AP, and both audio channels stayed muted. All five lessons and the Bot Plant were available. Traveling Home and back produced no second prompt. Road and Cart appeared at 9:01.68. |

At export (2026-12-29 01:22:24 UTC), the campaign clock was **556,575.3 ms** (9:16.58). All four invitation acknowledgments were present. One Local Survey had completed, a second was loading with Repeat now off, and zero Map Points remained.

| Extracted | Produced |
| --- | --- |
| 192 Wood, 215 Copper, 118 Iron | 169 Charcoal, 106 Copper Plates, 40 Copper Gears, 20 Simple Cores, 48 Iron Plates, 16 Iron Wire, 12 Basic Cores |

The opening through first Simple included construction and interaction. From Assembler to Exploration took about 2:20 and included connecting the Assembler, testing the Journal and waiting for paired Cores. About 67 seconds were spent watching the final research payments with Upgrades open. Survey loading overlapped Road research and travel. The separate camp practice took another full 60-second check after the first successful check. Browser setup, reporting, pauses and practice time are outside the campaign clock. These timings describe one test route.

An attempted Kiln placement under a discovery notice missed. After the campaign, changed the notification layer during placement and blueprint paste, and kept locked double-click guidance tied to the current project. A separate fresh opening on final bundle `index-CErAMb71.js` confirmed that two notices cleared for placement, returned after the click and left the Kiln at the target. Started Control Groups from its tip, verified step 1 of 9 and exited to the paused campaign. Double-clicking locked Exploration left Queue disabled and showed the requirement.

No browser warnings or errors surfaced in either run. This was an opening and encounter retest. The final two adjustments had the focused second pass. No browser reload, Dwarven encounter, later-tier campaign, physical touch or live publication check. Automated coverage includes normalization of saved acknowledgments and reads of undated autosaves.
