# Controls and factory layouts

[System index](README.md)

The factory field supports direct placement, socket wiring, selection groups and reusable layouts. Options → Commands, also opened with `?`, is the full in-game command reference.

## Common controls

| Action | Control |
| --- | --- |
| Pan | Right/middle drag, Space + left drag, or trackpad scroll |
| Zoom | Wheel or pinch around the pointer |
| Select | Click or drag a box; Shift adds to selection |
| Connect | Drag between compatible sockets in either direction |
| Reroute | Drag a wired input when its attached cable is unambiguous or selected |
| Cancel | Escape; right-click cancels a held placement |
| Delete | Delete/Backspace or selection delete control, subject to preference |
| Undo | Ctrl/Cmd + Z for a recorded command |
| Copy and paste layout | Ctrl/Cmd + C, then Ctrl/Cmd + V |
| Copy recipe | Shift + right-click source, then Shift + left-click same-type target while holding Shift |
| Grid snap | Hold A; Options can keep snapping enabled |
| Recipe icons | Alt |
| Research / Build / Journal / Options | Q / B / J / O |
| Field minimap / full Node Map | M / Shift + M after Exploration. The minimap starts hidden. Use Show minimap in the expanded map or press M. Opening the full map preserves the previous field setting. |
| Visit a Road's connected Map Node | Click the exterior Travel arrow or double-click the Road body away from sockets |
| Reverse Road flow | Stationary right-click on either Road body; disconnects endpoint cables for rewiring |

## Dialog keyboard scopes

When changing an existing production recipe would discard stock or progress, the warning opens with focus on Cancel. Enter on that button keeps the current recipe. The “Never show again” checkbox is reachable by keyboard. Change recipe confirms the replacement.

Hint-linked tutorial invitations dismiss on backdrop click without dismissing the underlying Upgrades. Not now is initially focused; Escape/Close and dismissal restore Show me. Explicit practice entry returns to the same earned hint and research view through temporary UI return context.

Visible dialogs share one focus controller. Opening a panel focuses its requested control or first usable control; an empty dialog receives focus itself. Tab and Shift+Tab cycle through the top dialog's visible enabled controls, plus deliberately available Pause, autosave recovery and notification actions. Guided practice also retains its lesson controls. Escape closes only the top dialog, including from editable fields; a nested confirmation initially focuses Cancel and returns focus to its opening control when dismissed. Repeated Escape does not cascade through several dialogs. Closing a subpanel restores a still-present opener or its matching remounted control where available.

Factory Delete/Backspace, Undo, layout copy/paste, rotation, quick placement and shortcut-bar visibility keys are blocked while a dialog is open. Native text editing and clipboard commands in fields remain available. Ordinary panel navigation shortcuts retain their existing behavior; confirmations, discovery prompts and other blocking dialogs prevent background panel switching. Space still activates focused dialog buttons and Pause instead of starting canvas panning. The shared boundary does not change simulation rules or replace tutorial action guards.

Sources and regression coverage: [dialog component](../../src/ui/components/Dialog.tsx), [focus controller](../../src/ui/dialogFocus.ts), [controller checks](../../src/ui/dialogFocus.test.ts), [shortcut boundary](../../src/ui/factoryKeyboard.ts), [shortcut checks](../../src/ui/factoryKeyboard.test.ts).

## Placement and socket arrangement

In practice, a socket ring marks the drag endpoint and the label sits above its node. Dragging a Joint’s center begins a connection. Use the six-dot grip for movement and insertion. [Practice camera framing](../../src/tutorials/tutorialCamera.ts) reserves room for the lesson card and the upcoming target while leaving the campaign view unchanged.

Travel through the Node Map or a Road retains the previous field’s zoom. Road double-click and the Travel button focus and highlight the paired Road on arrival, within camera bounds. Ordinary Node Map travel centers a new field and retains a revisited destination’s saved center. Tutorial practice keeps its authored camera.

Grid snapping aligns top-left corners to a 32-unit world grid. Selected groups preserve internal spacing. Player-built bodies may touch but cannot overlap; natural resources, obstructions and field edges retain clearance. Dragging near a zoomed field edge scrolls the field while preserving the drag.

Connector Mirroring is Complex-tier research requiring Complex Core research and 10 of each Core from Simple through Complex (60 total). Previously completed mirroring stays completed. It makes production-node right-click swap input/output banks while preserving semantic ports and cables. A Road right-click reverses shipment direction; other supported logistics nodes rotate their connectors. Recipe-machine order controls cycle input order or output position separately. These right-click actions can take priority over group dialogs.

Node and group dragging retain their drawing objects while updating affected
cables and cargo paths against preview positions. Zooming and panning recalculate
visual visibility; socket hit areas remain camera-aware. At low zoom, selecting
or hovering a node reveals its secondary labels and buffers. View detail and
visibility never pause production or alter delivery timing.

## Groups and templates

After Exploration, select a line on the field and choose **Build → Save selection**. **Blueprints** opens this factory’s designs, the personal library and code import. A preview shows the footprint, node and cable counts, open input and output families and unmet requirements. Unrestricted sockets say **Any item**. **Back** returns from the import form or preview to the selected library without importing. The library title and close control stay visible while designs scroll. **Place here** starts the normal placement preview. Click a clear position to build the full layout or press Escape to cancel. Gold rings mark open sockets for manual wiring. Existing external cables stay untouched. Each machine occupies its usual space.

**Blueprint Workshop** is [optional Automata research](research.md). Open a blank field from Build, use **Test selection**, or choose **Test in workshop** on a saved blueprint. Build and wire eligible machines using the current factory’s recipes, upgrades and unlocks. **In** supplies the items requested by connected sockets. Place a machine or routing node between **In** and **Out**. The Workshop rejects direct cables between them. **Out** consumes arrivals and records each item separately. Pause the test, empty buffers to rerun the design, or clear the field. The ordinary field shows flow. **Pause factory while here** controls the [separate campaign clock](architecture-and-simulation.md).

Select **Out** to see every item, quantity since placement or reset, and inflow in items per minute. The [counter](../../src/simulation/workshopCounter.ts) uses the last 60 seconds of running Workshop time. During the first minute it shows **Estimating** and the elapsed time since the first cable or reset. Rates use the elapsed portion of that minute, with a dash for the first second. Idle time counts. Pausing the test freezes the readings. **Reset counter** restarts only this Out, leaving machines, cables, stock and pending deliveries intact. **Undo** restores the previous sample. **Empty buffers** keeps the readings.

**Reset all counters** under Test equipment clears all totals and starts the same measurement interval for every wired Out. Unwired nodes wait for their next connection. One **Undo** restores the group. The field shows up to three items, prioritizing materials delivered during the current window. Selecting Out shows the entire history since reset, including idle items.

The Workshop frames the starting layout on entry. Placing a node and opening Tools preserve the current view. Choose **Fit view** to frame the layout again.

Selecting a Workshop node returns the tools pane to the top so its configuration is visible. At widths up to 900 CSS px the icons stack above the tool names. A Workshop Mining Drill stops at its Motor requirement and stays editable in the layout. **Empty buffers** resets paid Motors and unlocks the mineral selector. Saving or sharing keeps the chosen mineral and internal wiring. A placed campaign Drill starts unpaid and becomes a deposit after the full bill.

**Save blueprint** captures the field, or **Save selection** captures the selected machines. Test equipment, its cables, world features, unique facilities, global Storage and Inventory, and Roads stay behind. **Place in factory** returns with a placement preview. Leaving discards the test field. [Personal copies and share codes](saves-and-compatibility.md) are independent of the workshop.

See [Build controls](../../src/ui/FactoryTemplates.tsx), [library](../../src/ui/BlueprintLibrary.tsx), [workshop](../../src/ui/BlueprintWorkshop.tsx), [design validation](../../src/simulation/blueprints.ts) and [regressions](../../src/simulation/blueprints.test.ts).

Control Groups persist membership and color. Clicking or dragging a member selects or moves the group. Double-click selects one member independently; holding the second click permits an individual drag. A down-right selection box expands touched groups, while up-left selection selects only the touched nodes. Group copies receive independent group IDs.

Copy/paste retains eligible selected nodes and their internal cables; world obstacles and disallowed nodes cannot be duplicated freely. Saved factory templates reuse layouts subject to current unlocks, world recipe pairing, placement and connection rules. Copies do not provide free stock or committed production batches.

Duplication, clipboard layouts and factory templates share the fresh-node work reset. They retain configuration, including the Mining Drill's selected mineral, but clear paid Motors, partial-cycle time, stock and other transient production work. Saving a template leaves the original Drill's earned progress intact. Previewing and placing an older saved template also clears its copied work, so each new Drill must consume all twenty Motors before becoming a deposit.

Paired-sector nodes such as Roads are excluded from factory templates, including imported template entries. Construct Road pairs through ordinary border placement so both endpoints share the crossing permission, clearance and channel checks. Border terrain is fixed world geography and cannot be copied or relocated.

Area Expansion automatically moves existing Road pairs to the resized field borders and preserves their pairing and cables. This automatic alignment is separate from manual Road dragging, which still checks clearance and cable paths. See [Road borders after expansion](roads-and-vehicles.md#area-expansion-and-road-borders).

### Command planning and Undo

The engine's public methods retain the mutation boundary. [Placement planning](../../src/simulation/nodePlacementPlanner.ts), [movement planning](../../src/simulation/nodeMovementPlanner.ts) and [connection planning](../../src/simulation/connectionPlanner.ts) return immediately consumed plans without changing factory state. Movement previews expand coupled camp/Lake/Road proposals without moving live nodes or changing the caller's position map. Control Group planning reuses the domain group's existing eligibility and palette; [deletion planning](../../src/simulation/nodeDeletion.ts) preserves protected and Landmark exclusions. The engine still commits paired endpoints, cancels/refunds cargo, reconciles membership and publishes in the same order as before.

Planning does not introduce a new Undo policy. Successful no-op movement still records its original checkpoint; rejected commands and read-only previews retain their existing behavior. Renderer drag begin, successful movement and drag commit retain their existing checkpoint/publication calls. Copies, duplication and templates continue to use their existing validators and the shared fresh-work reset. [Command facade regressions and browser evidence](../../outputs/factory-command-refactor/README.md) cover replacement-state access, validation/history boundaries and representative placement, wiring, movement and decommission/Undo.

Landmarks cannot be deleted, copied or placed from imported templates. Resource Relocation permits same-Map-Node moves after victory, retaining stock, paid batches and progress without a per-move bill. A Tri Extractor moves independently unless its ordinary reserve is explicitly selected too. See [Landmark relocation](landmarks.md#relocation-and-compatibility).

## Shortcut bars

Production uses 1–5, Logistics Shift + 1–5 and Storage Ctrl + 1–5. F1/F2/F3 toggle the bars. Slots can be assigned or cleared. Attached bars share a drag handle; detaching one preserves the remaining attachment. Preferred positions are saved separately from temporary viewport fitting.

Sources: [Commands panel](../../src/ui/panels/CommandsPanel.tsx), [grid](../../src/domain/nodeGrid.ts), [groups](../../src/domain/controlGroups.ts), [template runtime](../../src/simulation/factoryTemplateRuntime.ts), [shortcuts](../../src/ui/ShortcutBars.tsx), [engine commands](../../src/simulation/engine.ts).

Coverage: [groups](../../src/simulation/controlGroups.test.ts), [fresh Drill copies and older templates](../../src/simulation/factoryTemplateRuntime.test.ts), [shared work reset](../../src/simulation/nodeLayoutCopy.ts), [mirroring](../../src/simulation/engine.connectorMirroring.test.ts), [grid](../../src/domain/nodeGrid.test.ts), [shortcut preferences](../../src/ui/shortcutPreferences.test.ts). For changes to player-facing style or copy, follow the [style guide](../node-ui-style-guide.md) and update the [review notes](../typography-style-review.md) in the same change.

Panel navigation and factory shortcuts are coordinated by [useFactoryPanels](../../src/ui/useFactoryPanels.ts) and [useFactoryKeyboard](../../src/ui/useFactoryKeyboard.ts), retaining the shared dialog rules and existing tutorial restrictions. Renderer input lives in [playfieldInteractions](../../src/renderer/playfieldInteractions.ts), with mount resources released by [PlayfieldResources](../../src/renderer/playfieldResources.ts). Drawing, visibility and subscription cadence remain unchanged. [Refactor verification](../../outputs/ui-lifecycle-refactor/README.md).
