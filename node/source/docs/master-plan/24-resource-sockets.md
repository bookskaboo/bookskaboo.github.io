# Resource sockets and production growth

NODE-0902 · Design and evaluation plan · [Plan index](README.md) · [Trial results](../reviews/late-connections.md) · [Design goals](01-vision-and-scope.md#exploration-upgrades-and-growing-demand)

**Implemented locally under NODE-0909.** Each finite reserve starts with two circles. The next two purchases add circles. Five connections share a star. Further purchases require the first Final Core and increase the capacity of that star by one per rank. See [current wiring](../systems/connections-and-routing.md#finite-resource-outputs), [research bills](../systems/research.md#resource-connections) and [Mods](../mods.md#resource-connections).

The original plan below retains the six-circle comparison, broader interface ideas and test proposals for evaluation. The headless trial tested limits and bills. It did not test physical sockets, player comprehension or enjoyment.

## What the player sees

| Moment | Right edge of the same Copper deposit | Decision |
| --- | --- | --- |
| Both starting outputs in use | ● ● | Share extracted Copper, move a line or explore |
| Automata becomes available | ● ● | Buy the optional third output now or spend those Cores elsewhere |
| Purchase completes | ● ● ○ | Attach another Extractor here or revisit a different site |
| All upgrades bought, four cables attached | ● ● ● ● ○ ○ | Two free connections remain even if ore is low |

The diagram reads top to bottom along the edge. Filled marks stand for attached cables. Keep real cable endpoints visible. Show only earned sockets on the board. Show the next increase and its requirement on inspection. Avoid four dormant targets that resemble broken ports or reveal late tiers. Keep the node footprint, input side and existing cable anchors fixed. Prototype six fixed positions, starting near the middle and adding positions outward. Show a brief highlight on the new outlet of visible deposits and one completion notice. No repeated popups or automatic camera jumps.

At low zoom keep the open/occupied distinction legible and offer a used/total readout on focus. For automatic connections choose a free, compatible, unobstructed socket near the drop, with stable index as tie-breaker. An explicit hit uses that exact socket. **Never silently steal an occupied resource cable.** A full deposit leaves existing wiring intact. Let the player deliberately disconnect or reroute it. Keep ordinary replacement behavior elsewhere.

## Progression for the first prototype

Use the [delayed trial](../reviews/late-connections.md#the-price-of-moving-the-unlocks) unchanged for the first comparison. The tier opens a paid project. Buying it increases capacity globally for existing and future eligible nodes, including those on inactive maps. The ceiling belongs to each individual reserve. Two Copper deposits start with four outputs between them.

| Outputs per reserve | Earliest eligibility | Separate one-time bill |
| --- | --- | --- |
| 2 | Start, Simple and Basic | Included |
| 3 | Basic upgrade unlocks Automata production (`automataCore`) | 5 each of Simple and Basic |
| 4 | Shiny upgrade unlocks Complex production (`complexCore`) | 10 each through Automata |
| 5 | Complex upgrade unlocks Final assembly (`finalCore`) | 15 each through Shiny |
| 6 | First actual Final Core produced (`finalCoreProduction`) | 1 each through Final |

Require the previous purchase for each successive project. Keep three through Hydro and Shiny. Use ordinary synchronized Research Center payments, queue, cancellation and completion behavior. No free output on eligibility, partial payment or loading. Leave character promotion costs and victory prerequisites alone. Preserve the serialized `command-core` ID for Complex Core.

## Capacity after the first Final Core

**Design intent (NODE-0904).** The [main production challenge](01-vision-and-scope.md#the-first-final-core-and-continued-play) ends when the first Final Core is made. Five connections can help the player reach that goal. Six and beyond serve players who choose to push their factories further. The six-circle layout above is a comparison case. Six is the last tested capacity. The long-term ceiling is open.

**Chosen variant.** Convert the individual circles to a shared star at five. Keep existing cable anchors underneath the shared control so the upgrade cannot create new obstructions. Show used and free connections. Teach the shared star separately from its capacity in Basics, upgrade help and the Mods preview.

Starting with the sixth connection, test the value of repeatable +1 research against the cost of making more Final Cores. Keep further ranks optional. Check sustained use and readability with double-digit counts. The first price curve still needs normal-play evidence.

Under the trial rules the sixth purchase and [formal victory](../systems/endgame-and-victory.md#halves-and-final-core) each cost one of every Core. Show the competing bill and never auto-queue the capacity purchase. The trial chose victory first and took another 30m 58.8s to pay for six. One Copper produced on that connection established function only. To test continued play, let the player pick a production target, then compare sustained deliveries and manual interventions before and after another rank. Record first Final Core and victory separately. Keep postgame purchases out of the cost of reaching the first Core.

## The rule behind each circle

Use one output for one extraction route. An attached cable occupies the socket immediately, including a cable ending at an unfinished Joint. Removing that first cable frees the socket. Distinguish a reserved route with no Extractor from a productive connection. This is a deliberate difference from counting only completed Extractors in the experiment.

- Allow a direct connection or a single path through compatible routing nodes. A Joint can bend it. Prevent a raw path from branching to multiple Extractors or combining two source outlets before extraction. Explain which branch conflicts and direct the player to split or merge after extraction. Keep existing material, obstruction and suppression checks. This restricts some current layouts, so test it separately from the change in artwork.
- Once the route reaches an Extractor, its output can supply several consumers through normal logistics. A preconnected Tri Extractor occupies one socket. Its three independent production outputs keep their existing stock behavior. A paused, empty or temporarily unsuppressed site retains attached cables.
- Include Forests, finite Stone, Copper, Iron, Mythril and other finite mineral reserves, including guarded, replenished and newly created deposits. Identify them by resource behavior and instance state. Forest Growth and automatic camp refill are separate inputs. Storage, vehicles, Production node outputs, Lakes and Lake Intakes, infinite Golem reserves and Dev Source retain their own rules. Lake Intake capacity stays independent at 2/3/4.
- Preserve extraction speed, reserves, regeneration, transport rates, recipes and map generation. An extra socket permits an extra machine. It cannot replenish a mine or make the downstream Refiner faster.

## Build in this order

1. **Prove the two-socket interaction.** Start with one Forest and one Copper deposit in an isolated practice fixture. Use a factory-scoped resolver for effective output families, stable indices, anchors, single-cable behavior and availability. Thread factory research and mod context through `src/content/nodes.ts`, `src/domain/nodeGeometry.ts`, `src/simulation/connectionRules.ts` and `connectionPlanner.ts`. Current world-node geometry uses static counts and the generic planner can replace a cable. Changing artwork alone leaves both problems in place.
2. **Validate the proposed final wiring.** Check affected raw routes after intended removals and additions, before mutation. Walk both directions through routing nodes with cycle protection, stopping at Extractors. Enforce the same rule when the downstream end was built first, when inserting a router and when reconnecting a partially wired graph. Reuse the result for exact and automatic plans, drag preview, error text, commit, layout paste and undo/redo. Reject conflicts without stock loss, refunds or unrelated cable changes. Cover preconnected landmarks and guarded routes created by generation.
3. **Render and target the same ports.** In `src/renderer/PixiPlayfield.tsx`, `socketTargeting.ts`, interaction and overview paths use the same anchor/hit geometry as cable validation. Refresh cached drawings, previews and tooltips on purchase, undo, load, movement, map switch or mod change. Confirm all six are selectable without overlap at supported wiring zooms, with custom footprints and camp borders. Check that adding ports never causes an existing cable to cross an obstruction.
4. **Wire progression and persistence.** Register four stable, nonrepeatable project IDs with the normal [research system](../systems/research.md). Derive effective capacity from completed projects and a saved factory rules version. Avoid a second mutable counter per deposit. Save cable indices and preserve partial payments. New standard factories opt into the prototype when enabled. Default old or unversioned factories to their previous star behavior, including existing split routes, with no free research or deleted cables. Retain that choice across saves, imports and undo. Keep legacy factories on their original guidance and hide inapplicable projects.
5. **Integrate learning, feedback and Mods** as specified below before broader playtesting. Keep the first prototype isolated from production saves. Update current system references and generated catalogs only when their behavior changes.

## Tutorials and discovery

Audit the actual lesson scripts, fixtures, highlights, placement/choice guards and progress predicates together in `src/tutorials/`. In particular, `originalTutorials.ts` teaches star versus round and `tutorialState.ts` currently wires both Merger practice Extractors to Forest port 0. Update lesson summaries, practice resets and the corresponding `src/ui/Tutorials.tsx` steps together.

| Surface | Required change and acceptance check |
| --- | --- |
| Basics | Highlight either free Forest output for the first Extractor. Explain one cable per circle and the remaining free outlet. Teach the star on a real shared socket. Accept either valid Copper socket at the mining step. Keep first Wood, Charcoal, Plates, Gears, Core and lab delivery checks intact. |
| Logistics | Show one Forest socket feeding the Joint and one Extractor. Keep Splitter insertion after extraction. Seed both Merger boards with distinct Forest indices 0 and 1. Show how two extraction routes combine. Verify insertion, movement, rotation and actual downstream Charcoal. |
| Expansion | Keep the working outpost link on a valid index. Use its spare outlet to explain why another deposit can help Home. Preserve actual Wood delivery by Cart, Roads and receiving Cart. No extra mandatory trip. |
| Control Groups | Keep the three selection examples independent of a single two-output source. Confirm selection, movement, independent selection and disbanding still work. No extra extraction lesson. |
| Monster Camps and Dwarven discovery | Show a guarded reserve's availability separately from suppression and automatic refill. Verify full suppression, loss and recovery with cables retained. Leave the bot objective, discovery timing and unseen encounters alone. |
| Campaign and replay | On the first full-source attempt explain sharing after extraction, an alternative known deposit and the next eligible upgrade. On purchase offer a return to a previously full known site. Keep guidance dismissible, honor quiet prompts and tutorial history, and preserve Restart, Exit and keyboard focus. Never require a purchase to complete a lesson. |

Check the Discovery Journal, research hints, Show me targets, invitation text and saved hint history against the active rules. Keep future materials and corners hidden until their existing reveals. Use contextual help for capacity so it cannot displace the current progression clue. Check the draft Filters lesson for stale diagrams when authored. It is outside the five live lessons.

## Tooltip and feedback contract

Build one query for effective capacity, attached routes, incomplete routes, free outputs, lock reason and next purchase. Use it for both pointer and keyboard descriptions. Derive labels from the active catalog. Keep a short first line, with exact quantities and the next useful action available on inspection. No reliance on color alone.

| Location | Information and behavior |
| --- | --- |
| Board socket, cable hover, selection and Node Inspector | Material, socket number, used/total, destination or unfinished route. Separate remaining stock, regrowth, suppression and delivery status. At maximum omit the next upgrade. Keep star help for genuinely shared outputs. |
| Build menu, node help, recipes and connection errors | Explain Extractor input versus output, Tri occupancy, Joint routing and where splitting is legal. Give distinct feedback for occupied, full, blocked geometry, invalid branching, wrong material and missing suppression. A depleted reserve with free sockets must still show the shortage. |
| Map and resource details | For discovered sites distinguish available outlets from remaining reserves. From a completion notice allow inspection of a known full site without moving the player automatically. Avoid badges on every distant node. |
| Upgrades, project detail, queue, completion and modded Research | Show actual current → next capacity, global scope, prerequisite, bill, paid progress and effect. Separate eligibility from purchase. Respect the existing compact character tooltip and spoiler rules. Preview the competing Final bill. Preserve Core badge navigation and existing hint history. |
| Help, Mods, accessibility and examples | Update socket legend, relevant help illustrations, screen-reader names, focus descriptions, disabled reasons and mod review text. Check long custom names, narrow windows, text zoom, keyboard dismissal and restored focus. |

Use `NodeInspector.tsx`, `ResearchProjectDetail.tsx`, `ResearchHintCard.tsx`, the Upgrades views and `UiTooltipLayer.tsx` as entry points. Search again for star, unlimited, single-cable and resource descriptions in live copy and examples. Read and update the [UI style guide](../node-ui-style-guide.md) and [style review notes](../typography-style-review.md) together when implementing copy or styling. Keep control instructions and counts plain.

## Mods page and compatibility

Keep [Mods](../systems/mods.md) data-driven. Use one owner for each value and preview the resolved rule beside the resource being edited. Do not require authors to duplicate the same progression across every mineral.

| Existing page | Proposed controls |
| --- | --- |
| Connections & construction | Store a factory-wide resource output policy in the selected preset. Offer inherited settings, progressive round sockets, fixed round sockets and unlimited star. For round modes support 1–6 starting sockets in the prototype. Preview the sequence and explain whether purchases are enabled. |
| Obstructions & world nodes | Show effective output policy for Forests and finite reserves, including custom mineral templates. Allow inheritance or exclusion via an explicit socket layout. Show the actual socket diagram and a link to the controlling preset. Leave reserve quantity, terrain and spawn controls separate. |
| Research | Make each +1 project, cost, prerequisites and gate editable using existing controls. Show the resulting count and reachability in the applied-mod Research catalog. Use equivalent production unlocks where the legacy tree differs. Disable irrelevant projects for fixed/unlimited rules and omit steps beyond six. |
| Resources, Production nodes, Logistics & storage | Explain where to edit resource output counts. Preview custom material names, Extractor compatibility and the effect of explicit socket sharing or cable limits. Keep an Extractor's own outputs and Lake Intake settings independent. |
| Review, import and removal | Diff the effective sequence, affected node types, projects and any incompatible existing routes. Identify map, node and conflicting socket. Show what must be disconnected before retrying. |

Resolve explicit custom layouts first under the existing override contract. Retain their declared socket and sharing rules. Otherwise use the active preset, then the factory version default. Keep stricter explicit cable limits visible and reject contradictory settings that advertise unusable outputs. Never reinterpret a saved custom multi-output layout as six single ports. Preserve established old-package behavior by versioning the schema and previewing its legacy default on import. For new packs, omitted fields inherit the factory policy.

Extend `src/mods/` types, settings metadata, catalog, rules, validation, runtime and sharing with `ModsModal.tsx`, `ModEntryEditor.tsx`, `ModsReview.tsx` and `LegacyResearchPanel.tsx`. Validate integer bounds, known mode, unique sequential purchases, valid gates, noncyclic prerequisites, payable costs and no unreachable upgrade promises. Preflight the whole resulting factory, including inactive maps, existing payments, queued projects, cable indices and routes before applying or removing. Reject incompatible changes atomically and retain the current catalog, graph and stock. Test draft → review → apply → save/reload → undo → remove, editable JSON and share-code round trips, old packs and malformed data. Update the [author guide](../mods.md) with a progressive and an unlimited example.

## Will players want to build bigger?

**First test the benefit with existing demand.** In the [comparison](../reviews/late-connections.md), the delayed route used ordinary Extractors on 22 maps versus 19 with unlimited connections. It returned to add four Extractors at Automata, three at Complex and one at Final. All routes saw the same 53 maps and used the same 36 recipes, 76 ingredient deliveries by recipe and 15 shared ingredients. The opening encouraged a Wire supplier. No evidence yet shows a new problem at every tier.

| Stage | Choice to look for | Evidence of a satisfying payoff |
| --- | --- | --- |
| Simple / Basic | Divide local supply or scout another deposit | A player can explain the shortage and choose a useful destination before running dry. |
| Automata | Expand a working line or keep importing | The player can locate a previously full deposit and use the new outlet without rebuilding its existing routes. |
| Hydro / Shiny | Supply bots and Cores together, bank stock or export Wire | A specialist workshop serves multiple customers. A player can diagnose stalled Forest Growth when Iron Plates are missing despite available Wood. |
| Complex | Add extraction, more Smelters or another Wire supplier | The player identifies whether ore, Charcoal, Plates, refining or freight actually limits delivery. |
| Through first Final Core | Repurpose earlier routes for Frames and circuits, or invest in more extraction | The player can finish the first Core without any later capacity rank. |
| Continued play | Set a personal target such as a sustained Wire export rate or repeated Final Core assembly | Measure whether an extra connection helps the chosen target and where the next bottleneck appears. |

Use the [Wire example](../reviews/logistics/resource-competition.md) to test the economics. At base speed Hydro, Shiny and a 4 AP bot line running together need 26.5 Wire/min. One Refiner can make 20. Wire alone would consume 79.5 Copper Plates/min, enough to occupy nearly eight fully supplied base Smelters. Add a second identical bot line and the total becomes 31 Wire/min and 93 Plates/min, enough for ten Smelters at 10 Plates/min each. These are theoretical rates with continuous demand and supply. Measure how long actual orders overlap, including how much Copper and Charcoal the player can deliver. A short order may make banking stock the better choice.

If the player sees a full deposit but cannot diagnose the actual shortage, first test a local inspection view showing recent deliveries, waiting stock, blocked outlets and missing inputs. Reuse the [shortage navigation plan](05-interface-and-learning.md#shortage-navigation-implementation-plan). A Tree Planter waiting for Iron Plates should point to that input even if the Forest is empty.

If production still shuts down between tiers, separately test bringing forward one useful **optional** investment. For example, make the fourth socket project available to fund in advance with its existing bill while the Shiny line is active, retaining the Complex gate for its benefit. Compare against normal payment timing. Count whether this keeps older Core production worthwhile and whether it crowds out promotion. Drop the change if it merely moves waiting earlier. Keep ordinary victory achievable by stockpiling, specialization or parallel lines. Avoid mandatory machine counts, map quotas or added corner bills in this trial.

## Verification and release criteria

1. **Clarity test first.** Compare a star with a used/total readout against earned circles at identical limits and prices. Use direct routes first so the branching rule cannot decide the result. Without coaching, ask players to predict how many Extractors will fit, attach the last one, attempt another, buy an eligible upgrade and find the new outlet. Record correct predictions, time, missed clicks, accidental replacements and whether players confuse capacity with remaining ore. Repeat on a crowded six-output site and with a Joint. Keep circles if they improve recognition without making wiring harder. If targeting fails, revise spacing and automatic selection first.
2. **Automated checks.** Cover each purchase boundary, incomplete payments, stale previews, both wiring orders, insertion, removal, active stock, overlapping hit areas, legacy saves, mod lifecycle and all five practice lessons. Verify no duplicate cable on a single output, no extra extraction from branching, no stock changes on rejection and no movement of old endpoints. Check the special cases above across load and undo.
3. **Balance and enjoyment.** Compare current unlimited, delayed cap and physical sockets on matched worlds. Separate known-route regression from fresh blind runs with independent exploration. Keep a human free to skip projects and reroute. Follow the [build guide](../playtest-build-guide.md) and [browser procedure](../browser-playtest.md). Use normal gameplay. Record gross resources, game clock, interaction/setup and production waits separately, plus blocked attempts, productive revisits, deliveries and time until an investment pays off. Recheck all [six measurements](../reviews/node-logistics-review.md#six-design-investigations). Ask which rebuild they chose, which they resented and what they would do next. A faster win alone cannot settle this.
4. **Before enabling by default.** Verify existing saves and mods, keyboard and pointer behavior, practice resets and a real purchase through each screen. Run workspace tests and build. Update [system references](../systems/README.md) for connections, resources, progression, research, tutorials, interface, compatibility and Mods, plus the build guide, catalogs, UI references and [history](../changelog/README.md). Run `npm run docs:systems`, `npm run docs:systems:check`, `npm run changelog` and `npm run changelog:check`. Record browser and human-test limits separately.
