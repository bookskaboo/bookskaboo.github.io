# Connections and routing

The [Expedition Center](map-nodes-and-exploration.md#expedition-center-prototype) has one shared star input at port zero and no output. It accepts only solid trip supplies. The default intake limit sums each item's queued requirements in route order, capped at physical per-item capacity. Existing stock and in-flight reservations reduce new transfers. If cancellation makes a shipment excessive, normal delivery validation returns it to the source. Delivered cargo stays. Turning the limit off allows advance stocking until all sectors are funded. After that, intake is zero in both modes. A shipment still in transit returns to its source if it no longer fits.

[System index](README.md) · [Node socket templates](catalogs/nodes.md)

## Finite resource outputs

New factories start with two independent round outputs **per Forest or finite mineral deposit**. Three and four retain the circles. At five, one shared star displays the attached count and current limit. [Resource Connections research](research.md#resource-connections) applies across all maps, including future discoveries. Each outgoing cable occupies one slot immediately, including an unfinished route, a paused Extractor, a depleted reserve or a temporarily suppressed supply. Disconnect the source cable to free it. A Tri Extractor uses one slot. A Forest Growth input or automatic camp refill uses none.

Follow a single path through Joints or other compatible routers until the Extractor. Forks and combined inputs on that raw route fail in either build order. Split or merge after extraction. Automatic connection tries free compatible outlets and preserves occupied resource outputs. Explicit rewiring evaluates the replacement with the old cable removed. At five, original cable indices retain their positions on the edge beside the star. New cables from the visible star use index 0. This keeps existing curves and obstruction checks stable.

Lakes, infinite Golem reserves, Dev Source and factories predating this rule retain their own behavior. [Mods](mods.md#content-and-rules) can change the starting value or supply an explicit layout. See [capacity calculation](../../src/content/resourceSockets.ts), [connection planning](../../src/simulation/connectionPlanner.ts), [routed validation](../../src/simulation/connectionMaterials.ts) and [regression tests](../../src/simulation/resourceSockets.test.ts).

## Connection settings

Applied [Mods](mods.md) can set special fluid/waste/Tribute batch rates, ordinary payload, per-material payload, source dispatch/travel/payload overrides and additional cable time per straight-line world unit. A material payload uses ordinary in-flight delivery instead of its special immediate batch path and takes precedence over source/vehicle/global ordinary payload. Reservations still protect receiver space; old cargo retains deadlines. Changed material families or geometry cannot invalidate existing attached cables/freight silently.

In the [Blueprint Workshop](controls-and-factory-layouts.md#groups-and-templates), In must feed a machine or routing node before Out. Both automatic and manual wiring reject a direct In → Out link. A rejected replacement keeps the original cable intact.

Connections join compatible output and input sockets within a Map Node. Socket families describe accepted materials; validation also follows concrete materials through existing routing chains and buffers.

## Socket rules

Configure recipe machines before wiring. Their effective sockets come from the selected ingredients and products. Connector Mirroring is a Complex-tier utility project: it requires Complex Core research and costs 10 each of Simple, Basic, Automata, Hydro, Shiny and Complex Cores. Visual input/output order, rotation and Connector Mirroring preserve semantic port indexes, so rearranging a bank does not change which ingredient a cable supplies.

[ConnectionPlanner](../../src/simulation/connectionPlanner.ts) performs read-only automatic/exact connection planning, user-facing failure classification and cable-insertion preview checks, reusing the existing socket, material, Road and cable-geometry validators. Explanations and committed connection plans preserve their separate check ordering. The engine retains checkpoint, refund, cable mutation, Extractor-stock reconciliation, milestone and publication order. Inserting a compatible routing node still remaps existing in-flight route IDs during the engine commit; no duplicate material rule or new connection algorithm is introduced.

Generic families include ANY, RESOURCE, METAL, PLATE, CORE, WASTE, ROBOT_FRAME, ROBOT_WEAPON and ATTACK_POWER. ANY excludes deferred Power and Forest Growth. The general fluid classifier includes Water, Coolant and Copper Slurry, while the FLUID socket family currently accepts Water and Coolant. A generic socket does not override Road, vehicle, Recycler or natural-resource restrictions.

Natural reserves feed Extractors directly or through permitted pass-through routing. Inventory outputs feed Filters. Both ends of a Road require a directly connected freight vehicle. Forest Growth uses a dedicated matching socket. A Stone reserve cannot fill a Deep Hole without extraction. New-world guarded reserves reject new extraction connections until fully suppressed; retained connections pause during suppression loss. Once unlocked, the interior deposit’s outgoing cable may cross its own camp border, while other obstructions and unrelated cables remain blocked. New-world Lakes connect directly only to Lake Intakes, with a research-based limit of two/three/four distinct Intakes.

Guarded camps also have a system-owned refill connection, visible only while fully suppressed. Its dedicated camp output and deposit inlet cannot be used by player wiring, routing or cable deletion. It depicts the existing reserve regeneration with actual awarded quantities; it is not an ordinary cargo connection, consumes no player socket capacity and adds no second stockpile. The centered AP input and resource-to-Extractor route remain ordinary player connections. See [guarded refill behavior](encounters-and-obstructions.md#automatic-reserve-refill-connection).

[Landmark](landmarks.md) sockets retain ordinary transport rates. Tri Extractors have three independent five-item output buffers; a shipment removes stock only from its source outlet, and refunds retain that outlet. Unknown Device accepts any Core on one shared input and dispatches a FIFO mixed output; in-flight reservations count against its shared five-Core waiting limit. Reclaimer has no Water inlet.

## Routing nodes

Splitter and Merger unlock together automatically when the factory produces its first Simple Core. Their shared requirement is Produce 1 Simple Core. Stock alone, other Refiner output, Assembler construction and Basic Core production do not count. Previously completed routing research remains completed.

In unmodded factories, Filter unlocks alongside Waste Bin through the automatic Waste Handling discovery granted by Precision Control. It is hidden from the normal starting Build menu. Existing Filters in older saves retain stock, configuration and cables and keep routing before this unlock; new Build choices and layout pastes require Waste Handling. Applied-mod catalogs retain their own gates.

| Node | Rule |
| --- | --- |
| Joint | Transparent route shaping; adds a cable bend without its own production recipe |
| Splitter | Alternates incoming items between two smart outputs |
| Merger | Combines matching material streams; retained material constrains later wiring |
| Filter | Sends its selected material to the chosen outlet and everything else to the opposite outlet |

A Filter retains cables and stock when its assignment changes. If the outlet required by a queued item is blocked, the stream waits and both paths can stop. Suppression Bot strengths compare as one logistics material while stock retains AP.

Validation checks the proposed graph, including generic chains wired before their source. For example, Charcoal cannot reach an ore socket by passing through a Splitter. Mixed-product branches remain valid when the route can deliver an accepted product; wrong materials still cannot be inserted into a specific socket at runtime.

## Transfers and capacity

Mining Drill intake is capped by the remaining Motor bill in the campaign and Workshop. Buffered and in-flight Motors count toward that limit. Conversion removes the final incoming cables and cancels outstanding transfers on them. Upstream routes remain connected. The Workshop keeps the completed Drill and wiring for blueprint capture.

[Landmarks](landmarks.md#stock-batches-and-routing) use ordinary cable, vehicle and Road rates and their normal transport upgrades. Processing and yield bonuses do not increase connection transfer rates, so delivered throughput still depends on supply, receiver space and routing.

The base cable launch interval is 400 ms and base travel time is 1,000 ms. Reservations include cargo already in flight so multiple sources cannot overfill the same target. Transparent routes retain their complete cable path for animation and delivery validation. Certain fluid, tribute and waste routes use batch rates rather than the ordinary one-item launch behavior.

[TransportRuntime](../../src/simulation/transportRuntime.ts) keeps capacity, occupancy, pending reservations, socket readiness, Filter backpressure and local launch/delivery decisions together. It reuses logisticsRoutes and mixedOutput rather than duplicating route or FIFO rules. The engine still delivers before production and starts the later local routing pass with a distinct SimulationLookups shared across unlocked maps; each physical launch updates that phase's pending index. Immediate batch delivery and cosmetic Road pulses retain their existing behavior. The owner reads current state after load/Undo and retains only the original object-keyed Extractor fairness history, without persistent state indexes. See [transport ownership](architecture-and-simulation.md#transport-ownership) for boundaries and invalidation.

Obstruction boundaries constrain cable geometry as well as placement. Active borders block unrelated cables with no extra clearance halo; buildings retain 12 world units. Completed grey hole terrain in new worlds permits both construction and cable crossings. Changing camp size can invalidate routes. When diagnosing a stopped line, inspect the actual source material, selected recipe, target room, required Filter outlet, in-flight reservations and obstruction path before assuming a production-rate fault.

Sources: [socket validation](../../src/simulation/connectionRules.ts), [material tracing](../../src/simulation/connectionMaterials.ts), [route planning](../../src/simulation/logisticsRoutes.ts), [routing and reservations](../../src/simulation/transportRuntime.ts), [tick orchestration](../../src/simulation/engine.ts), [lookup indexes](../../src/simulation/simulationLookups.ts), [obstructed connections](../../src/simulation/obstructedConnections.ts).

Coverage: [routing](../../src/simulation/engine.routing.test.ts), [logistics](../../src/simulation/logisticsRouting.test.ts), [mixed recipe resources](../../src/simulation/recipeCopyAndResources.test.ts). See [roads](roads-and-vehicles.md), [storage](storage-and-inventory.md) and [waste](waste-and-recycling.md).
