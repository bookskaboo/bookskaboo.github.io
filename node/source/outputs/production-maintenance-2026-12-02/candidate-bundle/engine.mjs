var WORLD_GRID_SIZES = [
	11,
	13,
	15,
	17,
	19,
	21
];
/** Display coordinates relative to Home without changing serialized sector IDs. */
function mapNodePosition(x, y) {
	return [y < 5 ? `N${5 - y}` : y > 5 ? `S${y - 5}` : "", x < 5 ? `W${5 - x}` : x > 5 ? `E${x - 5}` : ""].filter(Boolean).join(".") || "H";
}
var isWorldGridSize = (size) => WORLD_GRID_SIZES.some((option) => option === size);
var worldGridSize = (state) => state.worldGridSize ?? 11;
function worldGridBounds(size) {
	const radius = (size - 1) / 2;
	return {
		min: 5 - radius,
		max: 5 + radius
	};
}
function isWorldGridCell(x, y, size) {
	const { min, max } = worldGridBounds(size);
	return Number.isInteger(x) && Number.isInteger(y) && x >= min && x <= max && y >= min && y <= max;
}
function worldCornerIds(size) {
	const { min, max } = worldGridBounds(size);
	return [
		`${min},${min}`,
		`${max},${min}`,
		`${max},${max}`,
		`${min},${max}`
	];
}
//#endregion
//#region src/content/botAssembly.ts
var BOT_FRAMES = [
	"simple-robot-frame",
	"sealed-frame",
	"mithril-frame",
	"servo-frame",
	"final-frame"
];
var BOT_GUNS = [
	"simple-robot-gun",
	"cooled-gun",
	"focused-gun",
	"pulse-cannon",
	"final-cannon"
];
var MATCHED_BOTS = [
	"suppression-bot",
	"medium-suppression-bot",
	"heavy-suppression-bot",
	"command-suppression-bot",
	"final-suppression-bot"
];
var BOT_RESEARCH = [
	"suppressionBot",
	"sealedRobotics",
	"heavyRobotics",
	"commandRobotics",
	"finalRobotics"
];
var CYCLE_MS = [
	2e4,
	4e4,
	6e4,
	7e4,
	1e5
];
var BOT_FRAME_AP = [
	1,
	2,
	3,
	5,
	7
];
var BOT_GUN_MULTIPLIERS = [
	1,
	2,
	3,
	5,
	10
];
var botPairs = BOT_FRAMES.flatMap((frame, frameIndex) => BOT_GUNS.map((gun, gunIndex) => ({
	frame,
	gun,
	frameTier: frameIndex + 1,
	gunTier: gunIndex + 1,
	tier: Math.max(frameIndex, gunIndex) + 1,
	legacyId: frameIndex === gunIndex ? MATCHED_BOTS[frameIndex] : `bot-f${frameIndex + 1}-g${gunIndex + 1}`,
	ap: BOT_FRAME_AP[frameIndex] * BOT_GUN_MULTIPLIERS[gunIndex]
})));
var BOT_STRENGTH = Object.fromEntries(botPairs.map(({ legacyId, ap }) => [legacyId, ap]));
var BOT_ITEMS = botPairs.map(({ legacyId }) => legacyId);
var botByPower = new Map(botPairs.map(({ legacyId, ap }) => [ap, legacyId]));
for (const item of MATCHED_BOTS) botByPower.set(BOT_STRENGTH[item], item);
var SUPPRESSION_BOT = "suppression-bot";
var SUPPRESSION_BOT_NAME = "Suppression Bot";
/** Bags store one bucket per AP value. Logistics compares the common material. */
var cargoMaterial = (item) => BOT_STRENGTH[item] === void 0 ? item : SUPPRESSION_BOT;
var botName = (ap) => `${SUPPRESSION_BOT_NAME} ${ap} AP`;
var BOT_BUILDS = botPairs.map((pair) => {
	const { frame, gun, frameTier, gunTier, tier, ap } = pair;
	const item = botByPower.get(ap);
	const recipe = {
		id: `assemble-bot-f${frameTier}-g${gunTier}`,
		name: botName(ap),
		inputs: {
			[frame]: 1,
			[gun]: 1
		},
		outputs: { [item]: 1 },
		cycleMs: CYCLE_MS[tier - 1],
		unlockResearch: BOT_RESEARCH[tier - 1]
	};
	return {
		...pair,
		item,
		recipe
	};
});
var BOT_BUILD_BY_ID = new Map(BOT_BUILDS.map((build) => [build.recipe.id, build]));
var FINAL_BOT_AP = BOT_BUILDS.find((build) => build.item === "final-suppression-bot").ap;
var FINAL_BOT_PARTS = {
	"final-frame": {
		id: "final-frame",
		name: "Final Frame",
		inputs: {
			"servo-frame": 3,
			"advanced-actuator": 2,
			brick: 1
		},
		outputs: { "final-frame": 1 },
		cycleMs: 14e4,
		unlockResearch: "finalRobotics"
	},
	"final-cannon": {
		id: "final-cannon",
		name: "Final Cannon",
		inputs: {
			"pulse-cannon": 2,
			"precision-controller": 2,
			"logic-substrate": 2
		},
		outputs: { "final-cannon": 1 },
		cycleMs: 13e4,
		unlockResearch: "finalRobotics"
	}
};
//#endregion
//#region src/content/endgame.ts
var CORNERS = [
	"alpha",
	"foundry",
	"reclamation",
	"grove"
];
worldCornerIds(11);
var CORNER_ITEMS = {
	alpha: "alpha",
	foundry: "foundry-component",
	reclamation: "reclamation-component",
	grove: "grove-component"
};
var CORNER_NAMES = {
	alpha: "Ancient Dragon",
	foundry: "Ancient Foundry",
	reclamation: "Ancient Reclamation",
	grove: "Elder Grove"
};
var FINAL_ITEMS = {
	alpha: "α Piece",
	"foundry-component": "β Piece",
	"reclamation-component": "δ Piece",
	"grove-component": "γ Piece",
	"core-half-a": "Yin",
	"core-half-b": "Yang",
	"final-core": "Final Core"
};
var SEVEN_CORES = [
	"simple-core",
	"basic-core",
	"automata-core",
	"hydro-core",
	"shiny-core",
	"command-core",
	"final-core"
];
var FINAL_CORE_PRODUCTION = "finalCoreProduction";
/** Serialized finalCore is the character's Complex upgrade, not Shiny upgrade (complexCore). */
var CORNER_UNLOCK_RESEARCH = "finalCore";
var hasHalfRecipeAccess = (research) => research.completed.includes("finalCore") || research.completed.includes("cornerComponents") || research.legacyHalfRecipesUnlocked === true;
/** Explicit November 5 quotas supersede the earlier five-minute sizing for these corners.
* Upgrades/parallel producers shorten the work; setup and delivery latency are separate. */
var FOUNDRY_INPUTS = {
	"ceramic-electrode": 50,
	"sealed-frame": 25,
	"mythril-gear": 100
};
var GROVE_GROWTH = 1e3;
var RECLAMATION_VALUE = Object.fromEntries(Object.entries({
	"metallic-fines": 20,
	"spent-flux": 132,
	"glassy-crust": 72,
	slag: 44
}).map(([item, count]) => [item, 1 / count]));
function hash(seed, salt) {
	let n = (seed ^ salt) >>> 0;
	n = Math.imul(n ^ n >>> 16, 73244475);
	n = Math.imul(n ^ n >>> 16, 73244475);
	return (n ^ n >>> 16) >>> 0;
}
function seededCornerOrder(seed) {
	const order = [...CORNERS];
	for (let i = 3; i > 0; i--) {
		const j = hash(seed, 1852793856 + i) % (i + 1);
		[order[i], order[j]] = [order[j], order[i]];
	}
	return order;
}
var seededPairIndex = (seed) => hash(seed, 1885432178) % 3;
var ENDGAME_RECIPES = Object.fromEntries([
	[["alpha", "foundry"], ["reclamation", "grove"]],
	[["alpha", "reclamation"], ["foundry", "grove"]],
	[["alpha", "grove"], ["foundry", "reclamation"]]
].flatMap((pairs, p) => pairs.map((pair, half) => {
	const output = half === 0 ? "core-half-a" : "core-half-b";
	const id = `${output}-${p}`;
	return [id, {
		id,
		name: FINAL_ITEMS[output],
		inputs: Object.fromEntries(pair.map((c) => [CORNER_ITEMS[c], 1])),
		outputs: { [output]: 1 },
		cycleMs: 2e4,
		unlockResearch: CORNER_UNLOCK_RESEARCH
	}];
})));
ENDGAME_RECIPES["final-core"] = {
	id: "final-core",
	name: "Final Core",
	inputs: {
		"core-half-a": 1,
		"core-half-b": 1
	},
	outputs: { "final-core": 1 },
	cycleMs: 6e4,
	unlockResearch: "finalCore"
};
function worldRecipeAllowed(id, state) {
	return !id.match(/^core-half-[ab]-\d$/) || Number(id.at(-1)) === (state.endgame?.pairIndex ?? seededPairIndex(state.seed));
}
var endgameRank = (state, id) => state.research.repeatableCompletions?.[id] ?? 0;
var ENDGAME_CAPS = {
	efficientLandfill: 45,
	advancedRoadChannels: 2
};
function atResearchCap(project, research) {
	return ENDGAME_CAPS[project.id] !== void 0 && (research.repeatableCompletions?.[project.id] ?? 0) >= ENDGAME_CAPS[project.id];
}
var bill = () => Object.fromEntries(SEVEN_CORES.map((i) => [i, 1]));
var project = (id, name, unlock, prerequisites, repeatable = false) => ({
	id,
	name,
	category: "Endgame",
	description: unlock,
	unlock,
	costs: bill(),
	prerequisites,
	...repeatable ? {
		repeatable: true,
		costGrowth: 1.5
	} : {}
});
var ENDGAME_RESEARCH = [
	{
		id: "finalRobotics",
		name: "Final Robotics",
		category: "Endgame",
		description: `Make the Final Frame and Final Cannon in the Fabricator. Together they make a Suppression Bot ${FINAL_BOT_AP} AP in the Bot Plant.`,
		unlock: "Unlocks the Final Frame and Final Cannon. Pair them in the Bot Plant or combine them with earlier parts.",
		flavorText: "Management has approved another layer of management.",
		costs: bill(),
		prerequisites: [FINAL_CORE_PRODUCTION, "commandRobotics"]
	},
	{
		id: "victory",
		name: "A Remarkably Indirect Conclusion",
		category: "Endgame",
		description: "Complete this project to achieve victory and keep playing in this world.",
		unlock: "Victory achieved.",
		flavorText: "The factory may continue after its point has been made.",
		costs: bill(),
		prerequisites: [FINAL_CORE_PRODUCTION]
	},
	project("resourceRelocation", "Resource Relocation", "Move Forests, mineral deposits, defeated Golem reserves and Landmarks within their map. Stock and production progress are retained.", ["victory"]),
	project("lakeRelocation", "Lake Relocation", "Move Lakes within their map. Pumps stay connected. Select a Pump with the Lake to move them together.", ["victory"]),
	project("campRelocation", "Monster Camp Relocation", "Move a Monster Camp and its linked Tribute boxes together within their map.", ["victory"]),
	project("efficientLandfill", "Efficient Landfill", "Reduces the Deep Hole Stone requirement by 20% each time, compounded before rounding up. Stone already delivered still counts. The minimum is 1 Stone, with up to 45 completions.", ["victory"], true),
	project("advancedRoadChannels", "Advanced Road Channels", "Adds one Road slot per map side each time, up to five slots total.", ["victory", "roadChannels2"], true),
	project("trainFreightCapacity", "Train Freight Capacity", "Each completion adds space for 20 items per Train and 1 item per Road shipment.", ["victory", "trains"], true),
	project("resourceRegeneration", "Resource Regeneration", "Each completion adds the pre-upgrade regeneration rate again to Forests and mineral deposits.", ["victory", "mineralRegeneration2"], true),
	{
		id: "recycler",
		name: "Intermediate Recycling",
		category: "Ecology",
		description: "Supply Water to break down items and run unlocked waste recovery recipes in the Recycler. Use Filters to sort the output.",
		unlock: "Unlocks the Recycler.",
		costs: {
			"simple-core": 10,
			"basic-core": 10,
			"automata-core": 10,
			"hydro-core": 10
		},
		prerequisites: ["hydraulicAssembly"]
	}
];
/** Discovery emphasis is dismissed independently for the map control and each corner. */
function cornerDiscoveryPending(state, cornerId) {
	if (!hasHalfRecipeAccess(state.research)) return false;
	return cornerId === void 0 ? !state.endgame?.cornerMapAcknowledged : worldCornerIds(worldGridSize(state)).includes(cornerId) && !state.endgame?.acknowledgedCorners?.includes(cornerId);
}
function landfillTotal(base, rank) {
	const b = BigInt(Math.max(1, Math.ceil(base))), r = BigInt(Math.max(0, Math.min(45, rank)));
	const d = 5n ** r;
	return Math.max(1, Number((b * 4n ** r + d - 1n) / d));
}
function reconcileHole(node, state) {
	const savedAsFilled = node.holeBaseStone === void 0 && node.resourceRemaining === 0;
	node.holeBaseStone ??= Math.max(1, node.resourceRemaining ?? 250);
	node.holeStoneConsumed ??= savedAsFilled ? node.holeBaseStone : 0;
	node.resourceRemaining = Math.max(0, landfillTotal(node.holeBaseStone, endgameRank(state, "efficientLandfill")) - node.holeStoneConsumed);
}
//#endregion
//#region src/content/progression.ts
var LATE_ITEM_NAMES = {
	"coolant": "Coolant",
	"conductive-slurry": "Copper Slurry",
	"hydraulic-actuator": "Hydro Piston",
	"ceramic-electrode": "Circuit B",
	"hydro-core": "Hydro Core",
	"refined-mithril": "Pure Mythril",
	"slag": "Slag",
	"mithril-mesh": "Mythril Mesh",
	"shiny-core": "Shiny Core",
	"precision-controller": "Controller",
	"metallic-fines": "Metallic Fines",
	"glassy-crust": "Glassy Crust",
	"advanced-actuator": "Servo Piston",
	"spent-flux": "Spent Flux",
	"logic-substrate": "Circuit C",
	"command-core": "Complex Core",
	"sealed-frame": "Sealed Frame",
	"cooled-gun": "Cooled Gun",
	"medium-suppression-bot": "Medium Bot",
	"mithril-frame": "Mythril Frame",
	"focused-gun": "Focused Gun",
	"heavy-suppression-bot": "Heavy Bot",
	"servo-frame": "Servo Frame",
	"pulse-cannon": "Pulse Cannon",
	"command-suppression-bot": "Command Bot",
	"mineral-aggregate": "Aggregate",
	"metal-residue": "Metal Residue"
};
var LATE_ITEM_COLORS = {
	"coolant": 8764082,
	"conductive-slurry": 8764082,
	"hydraulic-actuator": 8764082,
	"ceramic-electrode": 8764082,
	"hydro-core": 5029094,
	"refined-mithril": 8764082,
	"slag": 10261382,
	"mithril-mesh": 8764082,
	"shiny-core": 12183424,
	"precision-controller": 8764082,
	"metallic-fines": 10261382,
	"glassy-crust": 10261382,
	"advanced-actuator": 8764082,
	"spent-flux": 10261382,
	"logic-substrate": 8764082,
	"command-core": 12950771,
	"sealed-frame": 8764082,
	"cooled-gun": 8764082,
	"medium-suppression-bot": 8764082,
	"mithril-frame": 8764082,
	"focused-gun": 8764082,
	"heavy-suppression-bot": 8764082,
	"servo-frame": 8764082,
	"pulse-cannon": 8764082,
	"command-suppression-bot": 8764082,
	"mineral-aggregate": 8764082,
	"metal-residue": 8764082
};
var LATE_RECIPES = {
	"coolant": {
		"id": "coolant",
		"name": "Coolant",
		"inputs": {
			"water": 4,
			"iron-plate": 1
		},
		"outputs": { "coolant": 2 },
		"cycleMs": 6e3,
		"unlockResearch": "lakeTools"
	},
	"conductive-slurry": {
		"id": "conductive-slurry",
		"name": "Copper Slurry",
		"inputs": {
			"water": 2,
			"copper-wire": 1,
			"charcoal": 1
		},
		"outputs": { "conductive-slurry": 2 },
		"cycleMs": 8e3,
		"unlockResearch": "hydrochemistry"
	},
	"hydraulic-actuator": {
		"id": "hydraulic-actuator",
		"name": "Hydro Piston",
		"inputs": {
			"iron-gear": 1,
			"motor": 1,
			"coolant": 2
		},
		"outputs": { "hydraulic-actuator": 1 },
		"cycleMs": 1e4,
		"unlockResearch": "hydraulicAssembly"
	},
	"hydro-core": {
		"id": "hydro-core",
		"name": "Hydro Core",
		"inputs": {
			"hydraulic-actuator": 1,
			"ceramic-electrode": 2,
			"coolant": 2
		},
		"outputs": { "hydro-core": 1 },
		"cycleMs": 2e4,
		"unlockResearch": "hydroCore"
	},
	"refined-mithril": {
		"id": "refined-mithril",
		"name": "Pure Mythril",
		"inputs": {
			"mythril-plate": 1,
			"iron-plate": 4,
			"charcoal": 1
		},
		"outputs": { "refined-mithril": 2 },
		"cycleMs": 12e3,
		"unlockResearch": "mithrilTools"
	},
	"shiny-core": {
		"id": "shiny-core",
		"name": "Shiny Core",
		"inputs": {
			"mithril-mesh": 1,
			"hydraulic-actuator": 1,
			"circuit-a": 3
		},
		"outputs": { "shiny-core": 1 },
		"cycleMs": 3e4,
		"unlockResearch": "shinyCore"
	},
	"precision-controller": {
		"id": "precision-controller",
		"name": "Controller",
		"inputs": {
			"circuit-a": 2,
			"mythril-gear": 1,
			"conductive-slurry": 3
		},
		"outputs": {
			"precision-controller": 1,
			"metallic-fines": 1
		},
		"cycleMs": 36e3,
		"unlockResearch": "precisionControl"
	},
	"advanced-actuator": {
		"id": "advanced-actuator",
		"name": "Servo Piston",
		"inputs": {
			"hydraulic-actuator": 1,
			"mithril-mesh": 1,
			"coolant": 3
		},
		"outputs": { "advanced-actuator": 1 },
		"cycleMs": 36e3,
		"unlockResearch": "precisionControl"
	},
	"command-core": {
		"id": "command-core",
		"name": "Complex Core",
		"inputs": {
			"logic-substrate": 1,
			"precision-controller": 1,
			"advanced-actuator": 1
		},
		"outputs": { "command-core": 1 },
		"cycleMs": 45e3,
		"unlockResearch": "complexCore"
	},
	"ceramic-electrode": {
		"id": "ceramic-electrode",
		"name": "Circuit B",
		"inputs": {
			"brick": 1,
			"copper-wire": 1,
			"conductive-slurry": 1
		},
		"outputs": { "ceramic-electrode": 1 },
		"cycleMs": 1e4,
		"unlockResearch": "hydraulicAssembly"
	},
	"mithril-mesh": {
		"id": "mithril-mesh",
		"name": "Mythril Mesh",
		"inputs": {
			"refined-mithril": 2,
			"copper-wire": 1,
			"coolant": 2
		},
		"outputs": { "mithril-mesh": 1 },
		"cycleMs": 18e3,
		"unlockResearch": "oreSeparation"
	},
	"logic-substrate": {
		"id": "logic-substrate",
		"name": "Circuit C",
		"inputs": {
			"circuit-a": 2,
			"ceramic-electrode": 1,
			"mythril-wire": 1
		},
		"outputs": { "logic-substrate": 1 },
		"cycleMs": 36e3,
		"unlockResearch": "precisionControl"
	},
	"sealed-frame": {
		"id": "sealed-frame",
		"name": "Sealed Frame",
		"inputs": {
			"simple-robot-frame": 1,
			"hydraulic-actuator": 1,
			"brick": 2
		},
		"outputs": { "sealed-frame": 1 },
		"cycleMs": 6e4,
		"unlockResearch": "sealedRobotics"
	},
	"cooled-gun": {
		"id": "cooled-gun",
		"name": "Cooled Gun",
		"inputs": {
			"simple-robot-gun": 1,
			"coolant": 2,
			"iron-plate": 2
		},
		"outputs": { "cooled-gun": 1 },
		"cycleMs": 5e4,
		"unlockResearch": "sealedRobotics"
	},
	"mithril-frame": {
		"id": "mithril-frame",
		"name": "Mythril Frame",
		"inputs": {
			"sealed-frame": 1,
			"refined-mithril": 3,
			"motor": 2
		},
		"outputs": { "mithril-frame": 1 },
		"cycleMs": 11e4,
		"unlockResearch": "heavyRobotics"
	},
	"focused-gun": {
		"id": "focused-gun",
		"name": "Focused Gun",
		"inputs": {
			"cooled-gun": 1,
			"refined-mithril": 2,
			"circuit-a": 2
		},
		"outputs": { "focused-gun": 1 },
		"cycleMs": 1e5,
		"unlockResearch": "heavyRobotics"
	},
	"servo-frame": {
		"id": "servo-frame",
		"name": "Servo Frame",
		"inputs": {
			"mithril-frame": 1,
			"advanced-actuator": 2,
			"precision-controller": 1
		},
		"outputs": { "servo-frame": 1 },
		"cycleMs": 12e4,
		"unlockResearch": "commandRobotics"
	},
	"pulse-cannon": {
		"id": "pulse-cannon",
		"name": "Pulse Cannon",
		"inputs": {
			"focused-gun": 1,
			"precision-controller": 2,
			"coolant": 4
		},
		"outputs": { "pulse-cannon": 1 },
		"cycleMs": 11e4,
		"unlockResearch": "commandRobotics"
	},
	"slagwashing": {
		"id": "slagwashing",
		"name": "Slag washing",
		"inputs": {
			"slag": 4,
			"water": 2
		},
		"outputs": {
			"mineral-aggregate": 2,
			"metal-residue": 1
		},
		"cycleMs": 12e3,
		"unlockResearch": "mineralRecovery",
		"recovery": true
	},
	"finessettling": {
		"id": "finessettling",
		"name": "Fines settling",
		"inputs": {
			"metallic-fines": 4,
			"water": 1
		},
		"outputs": { "metal-residue": 3 },
		"cycleMs": 1e4,
		"unlockResearch": "precisionControl",
		"recovery": true
	},
	"fluxstabilization": {
		"id": "fluxstabilization",
		"name": "Flux stabilization",
		"inputs": {
			"spent-flux": 4,
			"charcoal": 1,
			"water": 2
		},
		"outputs": { "mineral-aggregate": 2 },
		"cycleMs": 12e3,
		"unlockResearch": "precisionControl",
		"recovery": true
	},
	"crustmilling": {
		"id": "crustmilling",
		"name": "Crust milling",
		"inputs": {
			"glassy-crust": 2,
			"water": 1
		},
		"outputs": { "mineral-aggregate": 3 },
		"cycleMs": 14e3,
		"unlockResearch": "precisionControl",
		"recovery": true
	},
	"recoveredbrick": {
		"id": "recoveredbrick",
		"name": "Recovered brick",
		"inputs": { "mineral-aggregate": 2 },
		"outputs": { "brick": 1 },
		"cycleMs": 4e3,
		"unlockResearch": "mineralRecovery",
		"recovery": true
	},
	"recoverediron": {
		"id": "recoverediron",
		"name": "Recovered iron",
		"inputs": {
			"metal-residue": 2,
			"charcoal": 1
		},
		"outputs": { "iron-plate": 1 },
		"cycleMs": 6e3,
		"unlockResearch": "mineralRecovery",
		"recovery": true
	},
	"recover-fines": {
		"id": "recover-fines",
		"name": "Fines Recovery",
		"inputs": {
			"metallic-fines": 4,
			"water": 1
		},
		"outputs": { "iron-plate": 1 },
		"cycleMs": 1e4,
		"unlockResearch": "precisionControl",
		"recovery": true
	},
	"recover-flux": {
		"id": "recover-flux",
		"name": "Flux Recovery",
		"inputs": {
			"spent-flux": 4,
			"water": 1
		},
		"outputs": { "coolant": 1 },
		"cycleMs": 1e4,
		"unlockResearch": "efficientHigherIntermediates",
		"recovery": true
	},
	"recover-crust": {
		"id": "recover-crust",
		"name": "Crust Recovery",
		"inputs": {
			"glassy-crust": 4,
			"water": 1
		},
		"outputs": { "copper-plate": 1 },
		"cycleMs": 1e4,
		"unlockResearch": "efficientHigherIntermediates",
		"recovery": true
	},
	"recover-slag": {
		"id": "recover-slag",
		"name": "Slag Recovery",
		"inputs": {
			"slag": 4,
			"water": 1
		},
		"outputs": { "brick": 1 },
		"cycleMs": 1e4,
		"unlockResearch": "efficientHigherIntermediates",
		"recovery": true
	},
	"efficient-circuit-a": {
		"id": "efficient-circuit-a",
		"name": "Efficient Circuit A",
		"inputs": {
			"copper-plate": 2,
			"iron-plate": 1
		},
		"outputs": {
			"circuit-a": 1,
			"metallic-fines": 1
		},
		"cycleMs": 4500,
		"unlockResearch": "efficientIntermediates"
	},
	"efficient-motor": {
		"id": "efficient-motor",
		"name": "Efficient Motor",
		"inputs": {
			"iron-plate": 2,
			"copper-plate": 2
		},
		"outputs": {
			"motor": 1,
			"metallic-fines": 1
		},
		"cycleMs": 6e3,
		"unlockResearch": "efficientIntermediates"
	},
	"efficient-bot-frame": {
		"id": "efficient-bot-frame",
		"name": "Efficient Basic Frame",
		"inputs": {
			"iron-plate": 1,
			"motor": 1
		},
		"outputs": {
			"simple-robot-frame": 1,
			"metallic-fines": 1
		},
		"cycleMs": 6e3,
		"unlockResearch": "efficientIntermediates"
	},
	"efficient-hydro-piston": {
		"id": "efficient-hydro-piston",
		"name": "Efficient Hydro Piston",
		"inputs": {
			"iron-plate": 1,
			"motor": 1,
			"coolant": 1
		},
		"outputs": {
			"hydraulic-actuator": 1,
			"spent-flux": 2,
			"metallic-fines": 1
		},
		"cycleMs": 9e3,
		"unlockResearch": "efficientHigherIntermediates"
	},
	"efficient-mythril-mesh": {
		"id": "efficient-mythril-mesh",
		"name": "Efficient Mythril Mesh",
		"inputs": {
			"refined-mithril": 1,
			"copper-plate": 2,
			"coolant": 1
		},
		"outputs": {
			"mithril-mesh": 1,
			"glassy-crust": 2,
			"spent-flux": 1
		},
		"cycleMs": 16e3,
		"unlockResearch": "efficientHigherIntermediates"
	},
	"efficient-circuit-c": {
		"id": "efficient-circuit-c",
		"name": "Efficient Circuit C",
		"inputs": {
			"circuit-a": 1,
			"ceramic-electrode": 1,
			"mythril-wire": 1
		},
		"outputs": {
			"logic-substrate": 1,
			"slag": 2,
			"glassy-crust": 1
		},
		"cycleMs": 27e3,
		"unlockResearch": "efficientHigherIntermediates"
	}
};
var LATE_GROUPS = {
	"hydroProcessor": ["coolant", "conductive-slurry"],
	"advancedAssembler": [
		"hydraulic-actuator",
		"hydro-core",
		"shiny-core",
		"precision-controller",
		"advanced-actuator",
		"command-core",
		"ceramic-electrode",
		"logic-substrate",
		"sealed-frame",
		"cooled-gun",
		"mithril-frame",
		"focused-gun",
		"servo-frame",
		"pulse-cannon",
		"efficient-circuit-a",
		"efficient-motor",
		"efficient-bot-frame",
		"efficient-hydro-piston",
		"efficient-circuit-c"
	],
	"separationFurnace": [
		"refined-mithril",
		"mithril-mesh",
		"efficient-mythril-mesh"
	],
	"refiner": []
};
var LATE_RESEARCH = [
	{
		"id": "lakeTools",
		"name": "Water Tools",
		"category": "Discovery",
		"description": "Draw Water from a Lake with a Pump, then use a Hydro Plant to make Coolant.",
		"unlock": "Unlocks the Pump, Hydro Plant, and Coolant recipe.",
		"costs": {},
		"trigger": {
			"id": "encounter",
			"kinds": ["lake"],
			"pending": "Visit a map with a Lake",
			"complete": "Lake discovered"
		}
	},
	{
		"id": "mithrilTools",
		"name": "Mythril Refining",
		"category": "Discovery",
		"description": "Make Mythril Plates in the Smelter and Mythril Gears and Wire in the Refiner. Use the Synthesizer to make Pure Mythril.",
		"unlock": "Unlocks Mythril Gear and Mythril Wire in the Refiner, Mythril Plate in the Smelter, and the Synthesizer.",
		"costs": {},
		"trigger": {
			"id": "dwarven-mythril-produced",
			"pending": "Produce Mythril Tribute at a Dwarven settlement",
			"complete": "First Dwarven Mythril Tribute produced"
		}
	},
	{
		"id": "fabricatorTools",
		"name": "Advanced Fabrication",
		"category": "Fabrication",
		"description": "Build a Fabricator for advanced intermediates, Cores, and Bot Plant parts.",
		"unlock": "Unlocks the Fabricator.",
		"costs": {
			"simple-core": 2,
			"basic-core": 2,
			"automata-core": 2
		},
		"prerequisite": "assembler",
		"prerequisites": ["automataCore"]
	},
	{
		"id": "sortingTools",
		"name": "Waste Handling",
		"category": "Discovery",
		"description": "Collect mixed waste in a Waste Bin. Use Filters to send each waste type where it belongs.",
		"unlock": "Unlocks the Waste Bin.",
		"costs": {},
		"trigger": {
			"id": "precision-control",
			"pending": "Complete Precision Control",
			"complete": "Precision Control completed"
		}
	},
	{
		"id": "hydrochemistry",
		"name": "Hydrochemistry",
		"category": "Progression",
		"description": "Make Copper Slurry in a Hydro Plant.",
		"unlock": "Unlocks the Copper Slurry recipe.",
		"costs": {
			"simple-core": 1,
			"basic-core": 1,
			"automata-core": 1
		},
		"prerequisites": ["automataCore", "basicElectricity"]
	},
	{
		"id": "hydraulicAssembly",
		"name": "Hydraulic Assembly",
		"category": "Progression",
		"description": "Make Hydro Pistons and Circuit B in the Fabricator.",
		"unlock": "Unlocks the Hydro Piston and Circuit B recipes.",
		"costs": {
			"simple-core": 15,
			"basic-core": 15,
			"automata-core": 15
		},
		"prerequisites": ["hydrochemistry"]
	},
	{
		"id": "fluidRouting",
		"name": "Fluid Routing",
		"category": "Progression",
		"description": "Build a Fluid Tank to buffer up to 256 units of Water or Coolant.",
		"unlock": "Unlocks the Fluid Tank.",
		"costs": {
			"simple-core": 2,
			"basic-core": 2,
			"automata-core": 2,
			"hydro-core": 2
		},
		"prerequisites": ["hydraulicAssembly"]
	},
	{
		"id": "sealedRobotics",
		"name": "Sealed Robotics",
		"category": "Progression",
		"description": "Make Sealed Frames and Cooled Guns in the Fabricator for the Bot Plant. Together they produce a Suppression Bot 3 AP.",
		"unlock": "Unlocks Sealed Frame and Cooled Gun for bot assembly.",
		"costs": {
			"simple-core": 2,
			"basic-core": 2,
			"automata-core": 2,
			"hydro-core": 2
		},
		"prerequisites": ["hydraulicAssembly", "suppressionBot"]
	},
	{
		"id": "oreSeparation",
		"name": "Ore Separation",
		"category": "Progression",
		"description": "Make Mythril Mesh in the Synthesizer.",
		"unlock": "Unlocks the Mythril Mesh recipe.",
		"costs": {
			"simple-core": 20,
			"basic-core": 20,
			"automata-core": 20,
			"hydro-core": 20
		},
		"prerequisites": ["fluidRouting"]
	},
	{
		"id": "mineralRecovery",
		"name": "Mineral Recovery",
		"category": "Discovery",
		"description": "Use a Recycler to turn 4 Metallic Fines and 1 Water into 1 Iron Plate.",
		"unlock": "Iron Plates can now be recovered from Metallic Fines.",
		"costs": {},
		"trigger": {
			"id": "precision-control",
			"pending": "Complete Precision Control",
			"complete": "Precision Control completed"
		}
	},
	{
		"id": "pressureSystems",
		"name": "Pressure Systems",
		"category": "Efficiency",
		"description": "Each Pump connected to a Lake draws up to 8 Water per second.",
		"unlock": "Lake Pumps now draw up to 8 Water per second.",
		"costs": {
			"simple-core": 45,
			"basic-core": 45,
			"automata-core": 45,
			"hydro-core": 45,
			"shiny-core": 45
		},
		"prerequisites": ["oreSeparation"]
	},
	{
		"id": "heavyRobotics",
		"name": "Heavy Robotics",
		"category": "Progression",
		"description": "Make Mythril Frames and Focused Guns in the Fabricator for the Bot Plant. Together they produce a Suppression Bot 8 AP.",
		"unlock": "Unlocks Mythril Frame and Focused Gun for bot assembly.",
		"costs": {
			"simple-core": 20,
			"basic-core": 20,
			"automata-core": 20,
			"hydro-core": 20,
			"shiny-core": 20
		},
		"prerequisites": ["sealedRobotics", "oreSeparation"]
	},
	{
		"id": "precisionControl",
		"name": "Precision Control",
		"category": "Progression",
		"description": "Make Controllers, Servo Pistons, and Circuit C. This also unlocks the Waste Bin and Iron Plate recovery from Metallic Fines.",
		"unlock": "Unlocks Controller, Servo Piston, and Circuit C recipes.",
		"costs": {
			"simple-core": 30,
			"basic-core": 30,
			"automata-core": 30,
			"hydro-core": 30,
			"shiny-core": 30
		},
		"prerequisites": ["oreSeparation"]
	},
	{
		"id": "autonomousLogistics",
		"name": "Autonomous Logistics",
		"category": "Progression",
		"description": "Use Storage to deposit materials in a shared pool across maps. Retrieve them by connecting Inventory to a Filter.",
		"unlock": "Unlocks Storage and Inventory.",
		"costs": {
			"simple-core": 2,
			"basic-core": 2,
			"automata-core": 2,
			"hydro-core": 2,
			"shiny-core": 2,
			"command-core": 2
		},
		"prerequisites": ["precisionControl", "finalCoreProduction"]
	},
	{
		"id": "commandRobotics",
		"name": "Command Robotics",
		"category": "Progression",
		"description": "Make Servo Frames and Pulse Cannons in the Fabricator for the Bot Plant. Together they produce a Suppression Bot 24 AP.",
		"unlock": "Unlocks Servo Frame and Pulse Cannon for bot assembly.",
		"costs": {
			"simple-core": 30,
			"basic-core": 30,
			"automata-core": 30,
			"hydro-core": 30,
			"shiny-core": 30,
			"command-core": 30
		},
		"prerequisites": ["precisionControl", "heavyRobotics"]
	},
	{
		"id": "mineralRegeneration2",
		"name": "Mineral Regeneration 2",
		"category": "Efficiency",
		"description": "Mineral deposits now regenerate 1 unit every 15 seconds at their base rate. Unlocks repeatable upgrades to that rate.",
		"unlock": "Base mineral regeneration increases to 1 unit every 15 seconds.",
		"costs": {
			"simple-core": 30,
			"basic-core": 30,
			"automata-core": 30,
			"hydro-core": 30,
			"shiny-core": 30
		},
		"prerequisites": ["mineralRegeneration", "precisionControl"]
	},
	{
		"id": "highPressureIntakes",
		"name": "High Pressure Intakes",
		"category": "Efficiency",
		"description": "Each Pump connected to a Lake draws up to 16 Water per second.",
		"unlock": "Lake Pumps now draw up to 16 Water per second.",
		"costs": {
			"simple-core": 60,
			"basic-core": 60,
			"automata-core": 60,
			"hydro-core": 60,
			"shiny-core": 60
		},
		"prerequisites": ["pressureSystems", "precisionControl"]
	},
	{
		"id": "endgameTheory",
		"name": "Endgame Theory",
		"category": "Progression",
		"description": "Develop Endgame Theory using synchronized core sets.",
		"unlock": "Unlocks Endgame Theory recipes and systems.",
		"costs": {
			"simple-core": 2,
			"basic-core": 2,
			"automata-core": 2,
			"hydro-core": 2,
			"shiny-core": 2,
			"command-core": 2
		},
		"prerequisites": [
			"commandRobotics",
			"mineralRegeneration",
			"precisionControl"
		]
	},
	{
		"id": "factoryTemplates",
		"name": "Factory Templates",
		"category": "Logistics",
		"description": "Save factory layouts as templates and preview the whole layout before placing it.",
		"unlock": "Unlocks factory templates.",
		"costs": {
			"simple-core": 15,
			"basic-core": 15,
			"automata-core": 15
		},
		"prerequisites": ["hydraulicAssembly"]
	},
	{
		"id": "hydroProcessor1",
		"name": "Hydro Plant 1",
		"category": "Efficiency",
		"description": "Hydro Plant cycles use 90% of base time; ingredient quantities and yields stay unchanged.",
		"unlock": "Hydro Plant cycles use 90% of base time; ingredient quantities and yields stay unchanged.",
		"costs": {
			"simple-core": 20,
			"basic-core": 20,
			"automata-core": 20
		},
		"prerequisites": ["hydraulicAssembly"]
	},
	{
		"id": "advancedAssembler1",
		"name": "Fabricator 1",
		"category": "Efficiency",
		"description": "Fabricator cycles use 90% of base time.",
		"unlock": "Fabricator cycles use 90% of base time.",
		"costs": {
			"simple-core": 25,
			"basic-core": 25,
			"automata-core": 25
		},
		"prerequisites": ["hydraulicAssembly"]
	},
	{
		"id": "powerDistribution",
		"name": "Power Distribution",
		"category": "Progression",
		"description": "Dedicated Power Lines carry 25 existing power units per second, without single-unit cable particles or a change in generation yield.",
		"unlock": "Dedicated Power Lines carry 25 existing power units per second, without single-unit cable particles or a change in generation yield.",
		"costs": {
			"simple-core": 2,
			"basic-core": 2,
			"automata-core": 2,
			"hydro-core": 2
		},
		"prerequisites": ["basicElectricity", "hydraulicAssembly"]
	},
	{
		"id": "treePlanter1",
		"name": "Tree Planter 1",
		"category": "Efficiency",
		"description": "Tree Planter cycles use 90% of base time; each growth unit still consumes five power units.",
		"unlock": "Tree Planter cycles use 90% of base time; each growth unit still consumes five power units.",
		"costs": {
			"simple-core": 10,
			"basic-core": 10,
			"automata-core": 10
		},
		"prerequisites": ["treePlanter", "powerDistribution"]
	},
	{
		"id": "researchCenter2",
		"name": "Research Center 2",
		"category": "Efficiency",
		"description": "Research Center cycle uses 80% of base time; replaces the 90% factor rather than multiplying it.",
		"unlock": "Research Center cycle uses 80% of base time; replaces the 90% factor rather than multiplying it.",
		"costs": {
			"simple-core": 70,
			"basic-core": 70,
			"automata-core": 70,
			"hydro-core": 70
		},
		"prerequisites": ["oreSeparation", "researchCenter1"]
	},
	{
		"id": "mineralRecovery1",
		"name": "Mineral Recovery 1",
		"category": "Efficiency",
		"description": "Waste recovery cycles take 10% less time after machine upgrades.",
		"unlock": "Waste recovery cycles are 10% shorter.",
		"costs": {
			"simple-core": 10,
			"basic-core": 10,
			"automata-core": 10,
			"hydro-core": 10
		},
		"prerequisites": ["mineralRecovery", "hydraulicAssembly"]
	},
	{
		"id": "warehouseLogistics",
		"name": "Warehouse Logistics",
		"category": "Logistics",
		"description": "Build a Warehouse to buffer up to 250 items.",
		"unlock": "Unlocks the Warehouse.",
		"costs": {
			"simple-core": 20,
			"basic-core": 20,
			"automata-core": 20,
			"hydro-core": 20
		},
		"prerequisites": ["oreSeparation", "fluidRouting"]
	},
	{
		"id": "roadChannels1",
		"name": "Road Channels 1",
		"category": "Logistics",
		"description": "Each side of a map can hold two Roads. Sending and receiving Roads share those slots.",
		"unlock": "Adds a second Road slot to each side of every map.",
		"costs": {
			"simple-core": 2,
			"basic-core": 2,
			"automata-core": 2,
			"hydro-core": 2
		},
		"prerequisites": ["road", "hydraulicAssembly"]
	},
	{
		"id": "hydroProcessor2",
		"name": "Hydro Plant 2",
		"category": "Efficiency",
		"description": "Hydro Plant cycles use 80% of base time, replacing the 90% factor.",
		"unlock": "Hydro Plant cycles use 80% of base time, replacing the 90% factor.",
		"costs": {
			"simple-core": 100,
			"basic-core": 100,
			"automata-core": 100,
			"hydro-core": 100,
			"shiny-core": 100
		},
		"prerequisites": ["hydroProcessor1", "precisionControl"]
	},
	{
		"id": "advancedAssembler2",
		"name": "Fabricator 2",
		"category": "Efficiency",
		"description": "Fabricator cycles use 80% of base time, replacing the 90% factor.",
		"unlock": "Fabricator cycles use 80% of base time, replacing the 90% factor.",
		"costs": {
			"simple-core": 100,
			"basic-core": 100,
			"automata-core": 100,
			"hydro-core": 100,
			"shiny-core": 100
		},
		"prerequisites": ["advancedAssembler1", "precisionControl"]
	},
	{
		"id": "areaExpansion2",
		"name": "Area Expansion 2",
		"category": "Logistics",
		"description": "Give every map more room again. The previous allowance was optimistic.",
		"unlock": "Expands every play area.",
		"costs": {
			"simple-core": 50,
			"basic-core": 50,
			"automata-core": 50,
			"hydro-core": 50,
			"shiny-core": 50
		},
		"prerequisites": ["areaExpansion1", "precisionControl"]
	},
	{
		"id": "resourceGolemSurvey",
		"name": "Resource Golem Survey",
		"category": "Progression",
		"description": "Send Bots to defeat Golems. Iron, Copper, and Stone Golems take 100 AP each. The Mythril Golem takes 150 AP. A defeated Golem leaves an unlimited deposit with four Extractor connections.",
		"unlock": "Bots can now attack resource Golems.",
		"costs": {
			"simple-core": 3,
			"basic-core": 3,
			"automata-core": 3,
			"hydro-core": 3
		},
		"prerequisites": ["sealedRobotics"]
	},
	{
		"id": "mineralRegeneration",
		"name": "Mineral Regeneration 1",
		"category": "Progression",
		"description": "Ordinary mineral deposits regenerate 1 unit every 30 seconds, up to capacity. Depleted deposits stay in place and refill.",
		"unlock": "Ordinary mineral deposits now regenerate.",
		"costs": {
			"simple-core": 2,
			"basic-core": 2,
			"automata-core": 2,
			"hydro-core": 2
		},
		"prerequisites": ["oreSeparation"]
	},
	{
		"id": "roadChannels2",
		"name": "Road Channels 2",
		"category": "Logistics",
		"description": "Each side of a map can hold three Roads. Sending and receiving Roads share those slots.",
		"unlock": "Adds a third Road slot to each side of every map.",
		"costs": {
			"simple-core": 20,
			"basic-core": 20,
			"automata-core": 20,
			"hydro-core": 20,
			"shiny-core": 20
		},
		"prerequisites": ["roadChannels1", "oreSeparation"]
	},
	{
		"id": "mineralRegenerationRate",
		"name": "Mineral Regeneration Rate",
		"category": "Repeatable",
		"description": "Each completion adds 20% of the base rate from Mineral Regeneration 2.",
		"unlock": "Increases mineral regeneration.",
		"costs": {
			"simple-core": 10,
			"basic-core": 10,
			"automata-core": 10,
			"hydro-core": 10,
			"shiny-core": 10,
			"command-core": 10
		},
		"prerequisites": ["mineralRegeneration2"],
		"repeatable": true,
		"costGrowth": 1.5
	},
	{
		"id": "storagePlacementCapacity",
		"name": "Storage Placement Capacity",
		"category": "Repeatable",
		"description": "Each completion lets you place one more Storage node across the world.",
		"unlock": "Increases the global Storage limit by one.",
		"costs": {
			"simple-core": 50,
			"basic-core": 50,
			"automata-core": 50,
			"hydro-core": 50,
			"shiny-core": 50,
			"command-core": 50
		},
		"prerequisites": ["autonomousLogistics"],
		"repeatable": true,
		"costGrowth": 1.5
	},
	{
		"id": "inventoryPlacementCapacity",
		"name": "Inventory Placement Capacity",
		"category": "Repeatable",
		"description": "Each completion lets you place one more Inventory node across the world.",
		"unlock": "Increases the global Inventory limit by one.",
		"costs": {
			"simple-core": 50,
			"basic-core": 50,
			"automata-core": 50,
			"hydro-core": 50,
			"shiny-core": 50,
			"command-core": 50
		},
		"prerequisites": ["autonomousLogistics"],
		"repeatable": true,
		"costGrowth": 1.5
	},
	{
		"id": "storageConnectionCapacity",
		"name": "Storage Connection Capacity",
		"category": "Repeatable",
		"description": "Each completion adds one connection slot to every Storage node.",
		"unlock": "Adds a connection slot to every Storage node.",
		"costs": {
			"simple-core": 40,
			"basic-core": 40,
			"automata-core": 40,
			"hydro-core": 40,
			"shiny-core": 40,
			"command-core": 40
		},
		"prerequisites": ["autonomousLogistics"],
		"repeatable": true,
		"costGrowth": 1.5
	},
	{
		"id": "inventoryConnectionCapacity",
		"name": "Inventory Connection Capacity",
		"category": "Repeatable",
		"description": "Each completion lets every Inventory node connect to one more Filter.",
		"unlock": "Adds a Filter connection to every Inventory node.",
		"costs": {
			"simple-core": 40,
			"basic-core": 40,
			"automata-core": 40,
			"hydro-core": 40,
			"shiny-core": 40,
			"command-core": 40
		},
		"prerequisites": ["autonomousLogistics"],
		"repeatable": true,
		"costGrowth": 1.5
	},
	{
		"id": "efficientIntermediates",
		"name": "Efficient Intermediates",
		"category": "Efficiency",
		"description": "Unlocks efficient recipes for Circuit A, Motors, and Basic Frames. Use Filters to separate products from waste at the shared output.",
		"unlock": "Unlocks efficient Circuit A, Motor, and Basic Frame recipes.",
		"costs": {
			"simple-core": 25,
			"basic-core": 25,
			"automata-core": 25,
			"hydro-core": 25,
			"shiny-core": 25,
			"command-core": 25
		},
		"prerequisites": ["precisionControl"]
	},
	{
		"id": "efficientHigherIntermediates",
		"name": "Efficient Higher Intermediates",
		"category": "Efficiency",
		"description": "Make Efficient Hydro Pistons and Circuit C in the Fabricator and Efficient Mythril Mesh in the Synthesizer. Use the Recycler to recover materials from Spent Flux, Glassy Crust, and Slag.",
		"unlock": "Unlocks more efficient recipes and waste recovery.",
		"costs": {
			"simple-core": 50,
			"basic-core": 50,
			"automata-core": 50,
			"hydro-core": 50,
			"shiny-core": 50,
			"command-core": 50
		},
		"prerequisites": ["precisionControl"]
	},
	{
		"id": "planterThroughput",
		"name": "Industrial Forestry",
		"category": "Efficiency",
		"description": "Tree Planters produce growth ten times as fast and can send up to ten growth units in one transfer.",
		"unlock": "Increases Tree Planter speed and transfer capacity.",
		"costs": {
			"simple-core": 25,
			"basic-core": 25,
			"automata-core": 25,
			"hydro-core": 25,
			"shiny-core": 25,
			"command-core": 25
		},
		"prerequisites": ["precisionControl", "treePlanter"]
	}
];
var LATE_NODES = {
	"hydroProcessor": {
		"kind": "hydroProcessor",
		"name": "Hydro Plant",
		"category": "Production",
		"input": [
			"water",
			"ANY",
			"ANY"
		],
		"output": ["ANY", "ANY"],
		"description": "Processes Water and solids into Coolant and Copper Slurry. Choose a recipe.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "lakeTools",
		"size": "large"
	},
	"advancedAssembler": {
		"kind": "advancedAssembler",
		"name": "Fabricator",
		"category": "Production",
		"input": [
			"ANY",
			"ANY",
			"ANY"
		],
		"output": ["ANY"],
		"description": "Builds advanced intermediates, research Cores, and parts for the Bot Plant. Tier-6 recipes may also produce waste.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "fabricatorTools",
		"size": "large"
	},
	"separationFurnace": {
		"kind": "separationFurnace",
		"name": "Synthesizer",
		"category": "Production",
		"input": [
			"ANY",
			"ANY",
			"ANY"
		],
		"output": ["ANY"],
		"description": "Makes Pure Mythril, Mythril Mesh, and composite Mythril gears and wire.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "mithrilTools",
		"size": "large"
	},
	"wasteHopper": {
		"kind": "wasteHopper",
		"name": "Waste Bin",
		"category": "Storage",
		"input": ["WASTE"],
		"output": ["WASTE"],
		"description": "Buffers up to 200 mixed waste items for recovery. Use Filters to separate waste types.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "sortingTools"
	},
	"fluidStorage": {
		"kind": "fluidStorage",
		"name": "Fluid Tank",
		"category": "Storage",
		"input": ["FLUID"],
		"output": ["FLUID"],
		"description": "Buffers up to 256 Water or Coolant for fluid production and transport.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "fluidRouting"
	},
	"warehouse": {
		"kind": "warehouse",
		"name": "Warehouse",
		"category": "Storage",
		"input": ["ANY"],
		"output": ["ANY"],
		"description": "Buffers up to 250 material items for larger factories.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "warehouseLogistics"
	},
	"fluidLink": {
		"kind": "fluidLink",
		"name": "Pump",
		"category": "Production",
		"input": ["FLUID"],
		"output": ["FLUID"],
		"description": "Connect directly to a Lake to draw 4 Water per second before upgrades. Each Lake supports two Pumps. Connect to another node to route Water or Coolant to available outlets.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "lakeTools",
		"size": "small"
	},
	"powerConduit": {
		"kind": "powerConduit",
		"name": "Power Line",
		"category": "Power",
		"input": ["POWER"],
		"output": ["POWER"],
		"description": "Carries Power at up to 25 units per second.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "powerDistribution",
		"size": "small"
	},
	"fluidRoad": {
		"kind": "fluidRoad",
		"name": "Fluid Road",
		"category": "Logistics",
		"input": [],
		"output": [],
		"description": "Retired transport node. Fluids cannot use roads. Existing stored contents are preserved.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"unlockResearch": "fluidRouting",
		"hidden": true,
		"size": "large"
	},
	"abandonedFabricator": {
		"kind": "abandonedFabricator",
		"name": "Fabricator Ruin",
		"category": "World",
		"input": [],
		"output": [],
		"description": "Remains of an old Fabricator.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"hidden": true
	},
	"sortingStation": {
		"kind": "sortingStation",
		"name": "Sorting Ruin",
		"category": "World",
		"input": [],
		"output": [],
		"description": "Remains of an old waste sorting station.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"hidden": true
	},
	"resourceGolem": {
		"kind": "resourceGolem",
		"name": "Golem Camp",
		"category": "World",
		"input": ["ATTACK_POWER"],
		"output": ["RESOURCE", "RESOURCE"],
		"description": "Deliver Suppression Bots to the camp. Defeating the Golem creates an infinite mineral reserve with a star connection on each face for Extractors.",
		"accent": 7716801,
		"accentCss": "#75bfc1",
		"icon": "◆",
		"hidden": true,
		"size": "large"
	}
};
var LATE_CAPABILITIES = {
	"hydroProcessor": {
		"behavior": "recipe",
		"inputCapacity": 5,
		"perItemInputCapacity": true,
		"defaultCapacity": 5,
		"efficiencyFamily": "hydroProcessor"
	},
	"advancedAssembler": {
		"behavior": "recipe",
		"inputCapacity": 5,
		"perItemInputCapacity": true,
		"defaultCapacity": 5,
		"efficiencyFamily": "advancedAssembler"
	},
	"separationFurnace": {
		"behavior": "recipe",
		"efficiencyFamily": "separationFurnace",
		"inputCapacity": 5,
		"perItemInputCapacity": true,
		"defaultCapacity": 5
	},
	"wasteHopper": {
		"behavior": "buffer",
		"inputCapacity": 200,
		"defaultCapacity": 200,
		"multiInput": true,
		"multiOutput": true
	},
	"fluidStorage": {
		"behavior": "buffer",
		"inputCapacity": 256,
		"defaultCapacity": 256,
		"multiInput": true,
		"multiOutput": true
	},
	"warehouse": {
		"behavior": "buffer",
		"inputCapacity": 250,
		"defaultCapacity": 250,
		"multiInput": true,
		"multiOutput": true
	},
	"fluidLink": {
		"behavior": "router",
		"inputCapacity": 64,
		"defaultCapacity": 64,
		"passThrough": true,
		"multiOutput": true
	},
	"powerConduit": {
		"behavior": "router",
		"inputCapacity": 100,
		"defaultCapacity": 100,
		"passThrough": true,
		"multiOutput": true
	},
	"fluidRoad": {
		"behavior": "road",
		"pairedSectorPlacement": true,
		"duplicateAllowed": false,
		"inputCapacity": 256,
		"defaultCapacity": 256
	},
	"abandonedFabricator": {
		"behavior": "landmark",
		"duplicateAllowed": false
	},
	"sortingStation": {
		"behavior": "landmark",
		"duplicateAllowed": false
	},
	"resourceGolem": {
		"behavior": "golem",
		"worldObstacle": true,
		"duplicateAllowed": false,
		"multiInput": true,
		"multiOutput": true,
		"inputCapacity": 1e3
	}
};
var LATE_MODULES = {
	"hydroProcessor": {
		"appearance": {
			"icon": "hydro-processor",
			"shape": "standard"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false,
			"configuration": "recipe"
		}
	},
	"advancedAssembler": {
		"appearance": {
			"icon": "advanced-assembler",
			"shape": "standard"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false,
			"configuration": "recipe"
		}
	},
	"separationFurnace": {
		"appearance": {
			"icon": "furnace",
			"shape": "standard"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false,
			"configuration": "recipe"
		}
	},
	"wasteHopper": {
		"appearance": {
			"icon": "archive",
			"shape": "standard"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false
		}
	},
	"fluidStorage": {
		"appearance": {
			"icon": "tank",
			"shape": "standard"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false
		}
	},
	"warehouse": {
		"appearance": {
			"icon": "warehouse",
			"shape": "standard"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false
		}
	},
	"fluidLink": {
		"appearance": {
			"icon": "fluid-link",
			"shape": "standard"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false
		}
	},
	"powerConduit": {
		"appearance": {
			"icon": "zap",
			"shape": "standard"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false
		}
	},
	"fluidRoad": {
		"appearance": {
			"icon": "road",
			"shape": "road"
		},
		"controls": {
			"deletable": true,
			"movable": true,
			"pauseable": true,
			"rotatable": false
		}
	},
	"abandonedFabricator": {
		"appearance": {
			"icon": "advanced-assembler",
			"shape": "standard"
		},
		"controls": {
			"deletable": false,
			"movable": false,
			"pauseable": false,
			"rotatable": false
		}
	},
	"sortingStation": {
		"appearance": {
			"icon": "waste-sorter",
			"shape": "standard"
		},
		"controls": {
			"deletable": false,
			"movable": false,
			"pauseable": false,
			"rotatable": false
		}
	},
	"resourceGolem": {
		"appearance": {
			"icon": "golem",
			"shape": "golem"
		},
		"controls": {
			"deletable": false,
			"movable": false,
			"pauseable": false,
			"rotatable": false
		}
	}
};
var CORE_ITEMS$2 = [
	"simple-core",
	"basic-core",
	"automata-core",
	"hydro-core",
	"shiny-core",
	"command-core",
	"final-core"
];
var WASTE_ITEMS = [
	"slag",
	"metallic-fines",
	"spent-flux",
	"glassy-crust"
];
//#endregion
//#region src/content/flavor.ts
var NODE_FLAVOR = {
	forest: "Replenishes at tree speed.",
	deposit: "The supply is limited. The plans rarely are.",
	iron: "Eventually runs out of being Iron.",
	copper: "A finite answer to an expanding problem.",
	mythril: "Rare enough to complicate your layout.",
	stoneDeposit: "Unremarkable, until you need more.",
	lake: "Already watered.",
	extractor: "Takes the manual out of manual labor.",
	miningDrill: "An expensive way to find more dirt.",
	kiln: "Wood, with fewer aspirations.",
	smelter: "Everything looks workable at this temperature.",
	refiner: "Changes the item. Keeps the workload.",
	assembler: "Some assembly now delegated.",
	splitter: "Divides the work without resolving the argument.",
	merger: "Two queues. One slightly larger problem.",
	joint: "A small concession to cable management.",
	road: "Delivery dates remain approximate.",
	powerSplitter: "Three ways to discover a power shortage.",
	filter: "Selectively helpful.",
	inventory: "Finds things you put somewhere else.",
	woodenChest: "The wheels are implied. The deliveries are real.",
	storage: "Out of sight. Still counted.",
	charcoalGenerator: "The trees have made a contribution.",
	treePlanter: "An apology with roots.",
	researchCenter: "Accepts Cores. Declines suggestions.",
	"monster-camp": "The neighbors have expansion plans too.",
	goblinTribute: "Relations remain strictly transactional.",
	"big-hole": "A vacancy in need of filling.",
	hydroProcessor: "Water now has responsibilities.",
	advancedAssembler: "More capable. No less demanding.",
	separationFurnace: "Finds the metal. Leaves you the rest.",
	wasteHopper: "Tidiness, pending further action.",
	fluidStorage: "A buffer against running dry.",
	warehouse: "More room for things you will need eventually.",
	fluidLink: "Keeps the wet work moving.",
	powerConduit: "Carries the current workload.",
	fluidRoad: "Retirement has been unusually dry.",
	abandonedFabricator: "The previous owner left the instructions.",
	sortingStation: "Someone had a system. Briefly.",
	resourceGolem: "A deposit with an objection."
};
var RESEARCH_FLAVOR = {
	joint: "One cable. A promising start for the department.",
	kiln: "A controlled fire qualifies as progress.",
	smelter: "The ore has agreed to flatten.",
	refiner: "The material has been asked to reconsider.",
	researchCenter: "At last, a formal place to be uncertain.",
	assembler: "Putting things together is now a specialty.",
	splitter: "Sharing, with a diagram.",
	merger: "Consolidation has found the factory.",
	suppressionBot: "For negotiations conducted at a distance.",
	exploration: "There is more outside. This may be a problem.",
	mapNode: "Another place to put the overflow.",
	road: "Distance becomes a scheduling issue.",
	automataCore: "The new Core requires the old problems.",
	areaExpansion1: "The factory was only temporarily large enough.",
	areaExpansion2: "The extra space has already been spoken for.",
	basicElectricity: "A new dependency for the collection.",
	treePlanter: "The trees have accepted the apology.",
	miningDrill: "The surface was merely the opening offer.",
	lakeTools: "Water was here first. You have found a use for it.",
	mithrilTools: "A rare material with very ordinary demands.",
	fabricatorTools: "More complicated things can now go wrong.",
	sortingTools: "Waste has been promoted to logistics.",
	hydrochemistry: "The water has joined Production.",
	hydraulicAssembly: "Progress, under pressure.",
	fluidRouting: "The pipes would like a plan.",
	sealedRobotics: "The machinery would prefer to stay dry.",
	oreSeparation: "Keeps the valuable part. Sends an invoice for the rest.",
	mineralRecovery: "The rubbish was not entirely rubbish.",
	pressureSystems: "The pressure is now an engineering choice.",
	heavyRobotics: "Subtlety was considered and found underpowered.",
	precisionControl: "Fewer errors. More precise ones.",
	autonomousLogistics: "The materials can arrange their own commute.",
	commandRobotics: "Management has acquired heavier equipment.",
	mineralRegeneration: "The ground has agreed to a slow refill.",
	mineralRegeneration2: "A slightly less geological timescale.",
	highPressureIntakes: "The Lake has received a larger request.",
	endgameTheory: "Completion remains a working theory.",
	factoryTemplates: "Repeat your successes. Also your layout.",
	powerDistribution: "A distribution plan for your latest shortage.",
	treePlanter1: "The apology is being expedited.",
	mineralRecovery1: "Same rubbish. Shorter meeting.",
	warehouseLogistics: "A bigger box is still a plan.",
	roadChannels1: "The border now has a second appointment.",
	roadChannels2: "Congestion now has additional lanes.",
	resourceGolemSurvey: "The mineral reserves have become argumentative.",
	mineralRegenerationRate: "Nature has accepted another performance review.",
	storagePlacementCapacity: "Another place to put off organizing.",
	inventoryPlacementCapacity: "Retrieval is becoming a department.",
	storageConnectionCapacity: "The storage problem has more connections.",
	inventoryConnectionCapacity: "More outlets for accumulated ambition."
};
var EFFICIENCY_FLAVOR = {
	extractor: "The ground has been asked to keep up.",
	kiln: "Same fire. Tighter schedule.",
	smelter: "The queue is getting warmer.",
	refiner: "Refinement is now on a deadline.",
	assembler: "The parts have less time to disagree.",
	researchCenter: "The uncertainty is being processed faster.",
	hydroProcessor: "The water has a shorter lunch break.",
	advancedAssembler: "Complexity has been given a stopwatch.",
	separationFurnace: "The Slag will be with you shortly."
};
//#endregion
//#region src/content/items.ts
var ITEM_NAMES = {
	...LATE_ITEM_NAMES,
	...FINAL_ITEMS,
	...Object.fromEntries(Object.entries(BOT_STRENGTH).map(([item, ap]) => [item, botName(ap)])),
	"final-frame": "Final Frame",
	"final-cannon": "Final Cannon",
	wood: "Wood",
	iron: "Iron",
	copper: "Copper",
	mythril: "Mythril",
	stone: "Stone",
	water: "Water",
	brick: "Brick",
	charcoal: "Charcoal",
	"iron-plate": "Iron Plate",
	"copper-plate": "Copper Plate",
	"mythril-plate": "Mythril Plate",
	"iron-gear": "Iron Gear",
	"copper-gear": "Copper Gear",
	"mythril-gear": "Mythril Gear",
	"iron-wire": "Iron Wire",
	"copper-wire": "Copper Wire",
	"mythril-wire": "Mythril Wire",
	motor: "Motor",
	"circuit-a": "Circuit A",
	"simple-core": "Simple Core",
	"basic-core": "Basic Core",
	"automata-core": "Automata Core",
	"simple-robot-frame": "Basic Frame",
	"simple-robot-gun": "Basic Gun",
	power: "Power",
	"forest-growth": "Forest Growth"
};
var ITEM_COLORS = {
	...LATE_ITEM_COLORS,
	...Object.fromEntries(Object.keys(FINAL_ITEMS).map((i, n) => [i, [
		15239523,
		14661483,
		9423280,
		10213497,
		12884978,
		9423088,
		16766845
	][n]])),
	...Object.fromEntries(Object.keys(BOT_STRENGTH).map((item) => [item, 11001703])),
	"final-frame": 16766845,
	"final-cannon": 16766845,
	wood: 13802074,
	iron: 8558246,
	copper: 14256738,
	mythril: 5622138,
	stone: 10922663,
	water: 5619176,
	brick: 6712176,
	charcoal: 7305090,
	"iron-plate": 8558246,
	"copper-plate": 14389097,
	"mythril-plate": 6476423,
	"iron-gear": 8558246,
	"copper-gear": 14064242,
	"mythril-gear": 5815672,
	"iron-wire": 8558246,
	"copper-wire": 15178352,
	"mythril-wire": 7593366,
	motor: 14263626,
	"circuit-a": 7327643,
	"simple-core": 14964567,
	"basic-core": 16739072,
	"automata-core": 15911244,
	"simple-robot-frame": 8302791,
	"simple-robot-gun": 13859695,
	"suppression-bot": 11001703,
	power: 15914076,
	"forest-growth": 8575362
};
/** Physical materials that can be routed through a Filter. */
var FILTERABLE_ITEMS = Object.keys(ITEM_NAMES).filter((item) => item !== "power" && item !== "forest-growth");
var materialTypeName = (item) => cargoMaterial(item) === "suppression-bot" ? SUPPRESSION_BOT_NAME : ITEM_NAMES[item];
var isFluidItem = (item) => [
	"water",
	"coolant",
	"conductive-slurry"
].includes(item);
/** Source templates stay independent of the active catalog during development reloads. */
var BASE_ITEM_NAMES = structuredClone(ITEM_NAMES);
var BASE_ITEM_COLORS = structuredClone(ITEM_COLORS);
var RECYCLER_RECOVERY = {
	"metallic-fines": "recover-fines",
	"spent-flux": "recover-flux",
	slag: "recover-slag",
	"glassy-crust": "recover-crust"
};
/** Q97/Q101 fixed standard constituents, including fuel Wood. Never derived from a selected alternative. */
var RECYCLER_RETURNS = {
	"iron": {},
	"copper": {},
	"wood": {},
	"stone": {},
	"mythril": {},
	"charcoal": { "wood": 1 },
	"iron-plate": {
		"iron": 1,
		"wood": 1
	},
	"copper-plate": {
		"copper": 1,
		"wood": 1
	},
	"mythril-plate": {
		"wood": 1,
		"mythril": 1
	},
	"iron-gear": {
		"iron": 1,
		"wood": 1
	},
	"copper-gear": {
		"copper": 1,
		"wood": 1
	},
	"mythril-gear": {
		"wood": 1,
		"mythril": 1
	},
	"iron-wire": {
		"iron": 1,
		"wood": 1
	},
	"copper-wire": {
		"copper": 1,
		"wood": 1
	},
	"mythril-wire": {
		"wood": 1,
		"mythril": 1
	},
	"brick": { "stone": 1 },
	"simple-core": {
		"copper": 1,
		"wood": 1
	},
	"motor": {
		"iron": 1,
		"copper": 1,
		"wood": 1
	},
	"circuit-a": {
		"iron": 1,
		"copper": 1,
		"wood": 1
	},
	"basic-core": {
		"iron": 1,
		"copper": 1,
		"wood": 1
	},
	"automata-core": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1
	},
	"simple-robot-frame": {
		"iron": 1,
		"copper": 1,
		"wood": 1
	},
	"simple-robot-gun": {
		"copper": 1,
		"wood": 1
	},
	"suppression-bot": {
		"iron": 1,
		"copper": 1,
		"wood": 1
	},
	"coolant": {
		"iron": 1,
		"wood": 1
	},
	"conductive-slurry": {
		"copper": 1,
		"wood": 1
	},
	"hydraulic-actuator": {
		"iron": 1,
		"copper": 1,
		"wood": 1
	},
	"hydro-core": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1
	},
	"refined-mithril": {
		"iron": 1,
		"wood": 1,
		"mythril": 1
	},
	"shiny-core": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"mythril": 1
	},
	"precision-controller": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"mythril": 1
	},
	"advanced-actuator": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"mythril": 1
	},
	"command-core": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1,
		"mythril": 1
	},
	"ceramic-electrode": {
		"copper": 1,
		"wood": 1,
		"stone": 1
	},
	"mithril-mesh": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"mythril": 1
	},
	"logic-substrate": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1,
		"mythril": 1
	},
	"sealed-frame": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1
	},
	"cooled-gun": {
		"iron": 1,
		"copper": 1,
		"wood": 1
	},
	"medium-suppression-bot": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1
	},
	"mithril-frame": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1,
		"mythril": 1
	},
	"focused-gun": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"mythril": 1
	},
	"heavy-suppression-bot": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1,
		"mythril": 1
	},
	"servo-frame": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1,
		"mythril": 1
	},
	"pulse-cannon": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"mythril": 1
	},
	"command-suppression-bot": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1,
		"mythril": 1
	},
	"final-suppression-bot": {
		"iron": 1,
		"copper": 1,
		"wood": 1,
		"stone": 1,
		"mythril": 1
	}
};
for (const gun of [
	"simple-robot-gun",
	"cooled-gun",
	"focused-gun",
	"pulse-cannon"
]) RECYCLER_RETURNS[gun].stone = 1;
RECYCLER_RETURNS["final-frame"] = { ...RECYCLER_RETURNS["servo-frame"] };
RECYCLER_RETURNS["final-cannon"] = { ...RECYCLER_RETURNS["pulse-cannon"] };
var suppressionBotReturns = {
	...RECYCLER_RETURNS["simple-robot-frame"],
	...RECYCLER_RETURNS["simple-robot-gun"]
};
for (const item of Object.keys(BOT_STRENGTH)) RECYCLER_RETURNS[item] = suppressionBotReturns;
var RECYCLER_BREAKDOWN_RECIPES = Object.keys(RECYCLER_RETURNS).filter((item) => cargoMaterial(item) === item).map((item) => ({
	id: `recycle-${item}`,
	name: `Recycle ${materialTypeName(item)}`,
	inputs: {
		[item]: 1,
		water: 1
	},
	outputs: RECYCLER_RETURNS[item],
	cycleMs: 2e3
}));
//#endregion
//#region src/content/recipes.ts
var RECIPES = {
	...LATE_RECIPES,
	...ENDGAME_RECIPES,
	...FINAL_BOT_PARTS,
	...Object.fromEntries(RECYCLER_BREAKDOWN_RECIPES.map((recipe) => [recipe.id, recipe])),
	...Object.fromEntries(BOT_BUILDS.map(({ recipe }) => [recipe.id, recipe])),
	...Object.fromEntries(BOT_BUILDS.map(({ legacyId, recipe }) => [legacyId, {
		...recipe,
		id: legacyId,
		outputs: { [legacyId]: 1 }
	}])),
	charcoal: {
		id: "charcoal",
		name: "Charcoal",
		inputs: { wood: 1 },
		outputs: { charcoal: 1 },
		cycleMs: 3500
	},
	"smelt-iron": {
		id: "smelt-iron",
		name: "Iron Plate",
		inputs: {
			iron: 2,
			charcoal: 1
		},
		outputs: { "iron-plate": 1 },
		cycleMs: 6e3
	},
	"smelt-copper": {
		id: "smelt-copper",
		name: "Copper Plate",
		inputs: {
			copper: 2,
			charcoal: 1
		},
		outputs: { "copper-plate": 1 },
		cycleMs: 6e3
	},
	"smelt-mythril": {
		id: "smelt-mythril",
		name: "Mythril Plate",
		inputs: {
			mythril: 2,
			charcoal: 1
		},
		outputs: { "mythril-plate": 1 },
		cycleMs: 6e3,
		unlockResearch: "mithrilTools"
	},
	"iron-gear": {
		id: "iron-gear",
		name: "Iron Gear",
		inputs: { "iron-plate": 2 },
		outputs: { "iron-gear": 1 },
		cycleMs: 3e3
	},
	"copper-gear": {
		id: "copper-gear",
		name: "Copper Gear",
		inputs: { "copper-plate": 2 },
		outputs: { "copper-gear": 1 },
		cycleMs: 3e3
	},
	"mythril-gear": {
		id: "mythril-gear",
		name: "Mythril Gear",
		inputs: { "mythril-plate": 2 },
		outputs: { "mythril-gear": 1 },
		cycleMs: 3e3,
		unlockResearch: "mithrilTools"
	},
	"iron-wire": {
		id: "iron-wire",
		name: "Iron Wire",
		inputs: { "iron-plate": 3 },
		outputs: { "iron-wire": 1 },
		cycleMs: 3e3
	},
	"copper-wire": {
		id: "copper-wire",
		name: "Copper Wire",
		inputs: { "copper-plate": 3 },
		outputs: { "copper-wire": 1 },
		cycleMs: 3e3
	},
	"mythril-wire": {
		id: "mythril-wire",
		name: "Mythril Wire",
		inputs: { "mythril-plate": 3 },
		outputs: { "mythril-wire": 1 },
		cycleMs: 3e3,
		unlockResearch: "mithrilTools"
	},
	"composite-mythril-gear": {
		id: "composite-mythril-gear",
		name: "Composite Mythril Gear",
		inputs: {
			"copper-gear": 4,
			"mythril-plate": 1
		},
		outputs: { "mythril-gear": 4 },
		cycleMs: 12e3,
		unlockResearch: "precisionControl"
	},
	"composite-mythril-wire": {
		id: "composite-mythril-wire",
		name: "Composite Mythril Wire",
		inputs: {
			"iron-wire": 4,
			"mythril-plate": 1
		},
		outputs: { "mythril-wire": 4 },
		cycleMs: 12e3,
		unlockResearch: "precisionControl"
	},
	brick: {
		id: "brick",
		name: "Brick",
		inputs: { stone: 1 },
		outputs: { brick: 1 },
		cycleMs: 4e3
	},
	"simple-core": {
		id: "simple-core",
		name: "Simple Core",
		inputs: { "copper-gear": 2 },
		outputs: { "simple-core": 1 },
		cycleMs: 5e3
	},
	motor: {
		id: "motor",
		name: "Motor",
		inputs: {
			"iron-gear": 1,
			"copper-wire": 1
		},
		outputs: { motor: 1 },
		cycleMs: 6500
	},
	"circuit-a": {
		id: "circuit-a",
		name: "Circuit A",
		inputs: {
			"copper-wire": 1,
			"iron-plate": 1
		},
		outputs: { "circuit-a": 1 },
		cycleMs: 5e3
	},
	"basic-core": {
		id: "basic-core",
		name: "Basic Core",
		inputs: {
			"copper-plate": 1,
			"iron-wire": 1
		},
		outputs: { "basic-core": 1 },
		cycleMs: 1e4,
		unlockResearch: "basicCore"
	},
	"automata-core": {
		id: "automata-core",
		name: "Automata Core",
		inputs: {
			"circuit-a": 1,
			brick: 1
		},
		outputs: { "automata-core": 1 },
		cycleMs: 15e3,
		unlockResearch: "automataCore"
	},
	"robot-frame": {
		id: "robot-frame",
		name: "Basic Frame",
		inputs: {
			"iron-plate": 2,
			motor: 1
		},
		outputs: { "simple-robot-frame": 1 },
		cycleMs: 3e4
	},
	"robot-gun": {
		id: "robot-gun",
		name: "Basic Gun",
		inputs: {
			"copper-wire": 1,
			brick: 1
		},
		outputs: { "simple-robot-gun": 1 },
		cycleMs: 3e4
	}
};
var RECIPE_GROUPS = {
	kiln: ["charcoal"],
	smelter: [
		"smelt-iron",
		"smelt-copper",
		"smelt-mythril"
	],
	...LATE_GROUPS,
	advancedAssembler: [...LATE_GROUPS.advancedAssembler ?? [], ...Object.keys(FINAL_BOT_PARTS)],
	separationFurnace: [
		...LATE_GROUPS.separationFurnace ?? [],
		"composite-mythril-gear",
		"composite-mythril-wire"
	],
	botPlant: BOT_BUILDS.map((build) => build.recipe.id),
	recycler: [...Object.values(RECYCLER_RECOVERY), ...RECYCLER_BREAKDOWN_RECIPES.map((recipe) => recipe.id)],
	refiner: [
		"iron-gear",
		"copper-gear",
		"mythril-gear",
		"iron-wire",
		"copper-wire",
		"mythril-wire",
		"brick",
		"simple-core",
		...LATE_GROUPS.refiner ?? []
	],
	assembler: [
		...Object.keys(ENDGAME_RECIPES),
		"motor",
		"circuit-a",
		"basic-core",
		"automata-core",
		"robot-frame",
		"robot-gun"
	]
};
function isRecipeUnlocked(id, completed, legacyHalfRecipesUnlocked = false) {
	if (RETIRED_RECIPES.has(id)) return false;
	const recipe = RECIPES[id];
	if (!recipe) return false;
	const legacyHalf = /^core-half-[ab]-[0-2]$/.test(id) && recipe.unlockResearch === "finalCore" && (legacyHalfRecipesUnlocked || completed.includes("cornerComponents"));
	if (recipe.unlockResearch && !completed.includes(recipe.unlockResearch) && !legacyHalf) return false;
	if (["robot-frame", "robot-gun"].includes(id) && !completed.includes("suppressionBot")) return false;
	return true;
}
function getBotPlantBuild(node, completed) {
	if (node.batch) return BOT_BUILD_BY_ID.get(node.batch.recipeId);
	return BOT_BUILDS.find(({ frame, gun, recipe }) => (node.input[frame] ?? 0) >= 1 && (node.input[gun] ?? 0) >= 1 && isRecipeUnlocked(recipe.id, completed));
}
function recyclerRecipeForMaterial(item, completed) {
	if (item === "water") return void 0;
	const material = cargoMaterial(item);
	return RECIPE_GROUPS.recycler?.find((id) => {
		const recipe = RECIPES[id];
		return Boolean(recipe?.inputs[material] && recipe.inputs.water && isRecipeUnlocked(id, completed));
	});
}
/** Definitions remain loadable for already-paid legacy batches. */
var RETIRED_RECIPES = /* @__PURE__ */ new Set([
	"slagwashing",
	"finessettling",
	"fluxstabilization",
	"crustmilling",
	"recoveredbrick",
	"recoverediron",
	...BOT_BUILDS.map((build) => build.legacyId)
]);
var BASE_RECIPES = structuredClone(RECIPES);
var BASE_RECIPE_GROUPS = structuredClone(RECIPE_GROUPS);
//#endregion
//#region src/content/deferredPower.ts
/** Keep serialized identifiers loadable while Power is outside the playable game. */
var DEFERRED_POWER_NODES = /* @__PURE__ */ new Set([
	"charcoalGenerator",
	"generator",
	"powerSplitter",
	"powerConduit"
]);
var DEFERRED_POWER_RESEARCH = /* @__PURE__ */ new Set(["basicElectricity", "powerDistribution"]);
//#endregion
//#region src/content/resourceGolems.ts
var GOLEM_MINERALS = [
	"iron",
	"copper",
	"stone",
	"mythril"
];
var golemApCost = (node) => getGolemMineral(node) === "mythril" ? 150 : 100;
var GOLEM_NAMES = {
	iron: "Iron",
	copper: "Copper",
	stone: "Stone",
	mythril: "Mythril"
};
function getGolemMineral(node) {
	return node.golemMineral ?? GOLEM_MINERALS.find((item) => node.golemOutputs?.includes(item)) ?? "iron";
}
/** Retain the node ID and position so victory becomes a permanent mineral anchor. */
function defeatResourceGolem(node) {
	const item = getGolemMineral(node);
	node.golemMineral = item;
	node.defeated = true;
	node.health = 0;
	node.kind = item === "stone" ? "stoneDeposit" : item;
	node.name = GOLEM_NAMES[item];
	node.resourceItem = item;
	node.infiniteResource = true;
	node.progressMs = 0;
}
//#endregion
//#region src/mods/modTypes.ts
var WORLD_SPAWN_KINDS = [
	"forest",
	"iron",
	"copper",
	"mythril",
	"stoneDeposit",
	"lake",
	"big-hole",
	"monster-camp"
];
var WORLD_SPAWN_REGIONS = {
	anywhere: "Anywhere",
	center: "Center",
	northwest: "Northwest",
	northeast: "Northeast",
	southwest: "Southwest",
	southeast: "Southeast"
};
var WORLD_SPAWN_MAX_TIER = 19;
var supportsWorldSpawn = (kind) => WORLD_SPAWN_KINDS.some((candidate) => candidate === kind);
var MAP_RULE_KEYS = [
	"worldGridSize",
	"forestRegenMs",
	"mapResourceMultiplier",
	"mapWidthMultiplier",
	"mapHeightMultiplier"
];
var CONNECTION_RULE_KEYS = [
	"cableTravelMs",
	"cableLaunchMs",
	"roadTransferMs",
	"constructionMultiplier"
];
var MOD_NODE_TEMPLATES = {
	production: [
		"refiner",
		"assembler",
		"advancedAssembler",
		"hydroProcessor",
		"separationFurnace"
	],
	logistics: [
		"joint",
		"splitter",
		"merger",
		"warehouse",
		"fluidStorage"
	],
	obstructions: [
		"iron",
		"copper",
		"mythril",
		"stoneDeposit"
	]
};
var isCustomContentId = (id) => /^mod-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length <= 64;
var emptyMod = () => ({
	version: 1,
	name: "My factory mod",
	author: "",
	description: "",
	resources: {},
	nodes: {},
	recipes: {},
	research: {},
	rules: {}
});
//#endregion
//#region src/mods/modRules.ts
var BASE_MOD_RULES = {
	cableTravelMs: 1e3,
	cableLaunchMs: 400,
	roadTransferMs: 5e3,
	constructionMultiplier: 1,
	forestRegenMs: 3e4,
	mapResourceMultiplier: 1,
	mapWidthMultiplier: 1,
	mapHeightMultiplier: 1,
	worldGridSize: 11
};
function modWorldGridSize(mod) {
	const maps = mod?.profiles?.maps;
	return (maps?.selected ? maps.entries[maps.selected]?.rules.worldGridSize : void 0) ?? mod?.rules.worldGridSize;
}
var active$1;
var rules = BASE_MOD_RULES;
var worldVariants = [];
var worldSpawns = [];
var researchItems = /* @__PURE__ */ new Set();
var reserveItems = [];
function setActiveModRules(mod) {
	active$1 = mod;
	const selected = (category) => {
		const profiles = mod?.profiles?.[category];
		return profiles?.selected ? profiles.entries[profiles.selected]?.rules : void 0;
	};
	rules = {
		...BASE_MOD_RULES,
		...mod?.rules,
		...selected("maps"),
		...selected("connections")
	};
	const nodes = Object.entries(mod?.nodes ?? {});
	worldVariants = nodes.filter(([, entry]) => entry.template && MOD_NODE_TEMPLATES.obstructions.includes(entry.template));
	worldSpawns = nodes.filter((entry) => Boolean(entry[1].worldSpawn)).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
	researchItems = new Set(Object.values(mod?.research ?? {}).flatMap((project) => Object.keys(project.costs ?? {})));
	reserveItems = [...new Set(worldVariants.flatMap(([, entry]) => entry.resourceItem ? [entry.resourceItem] : []))];
}
var modRule = (key) => rules[key];
var modNode = (kind) => active$1?.nodes[kind];
var modNodeTemplate = (kind) => modNode(kind)?.template ?? kind;
var modWorldVariants = () => worldVariants;
var modWorldSpawns = () => worldSpawns;
var modReserveItems = () => reserveItems;
var modResearch = (id) => active$1?.research[id];
var modResearchAccepts = (item) => researchItems.has(item);
//#endregion
//#region src/content/cartUpgrades.ts
var isCartKind = (kind) => kind === "woodenChest" || kind === "chest";
function cartUpgrade(completed, rank = 0) {
	return completed.includes("trains") ? {
		name: "Train",
		capacity: 80 + 20 * rank
	} : completed.includes("trucks") ? {
		name: "Truck",
		capacity: 40
	} : {
		name: "Cart",
		capacity: 20
	};
}
/** Upgrade the existing saved nodes and templates without replacing their IDs, stock or wiring. */
function applyCartUpgrades(state) {
	const upgrade = cartUpgrade(state.research.completed, state.research.repeatableCompletions?.trainFreightCapacity ?? 0);
	const nodes = [...Object.values(state.sectors).flatMap((sector) => sector.nodes), ...(state.factoryTemplates ?? []).flatMap((template) => template.nodes)];
	for (const node of nodes) if (isCartKind(node.kind)) {
		const generated = node.name.match(/^(?:Wooden Chest|Chest|Cart|Truck|Train)( \d+)?$/);
		if (generated) node.name = upgrade.name + (generated[1] ?? "");
		node.capacity = upgrade.capacity;
	}
}
var cartCapacity = (node) => modNode(node.kind)?.capacity ?? node.capacity ?? 20;
var vehiclePayload = (completed, rank = 0) => completed.includes("trains") ? 4 + rank : completed.includes("trucks") ? 2 : 1;
//#endregion
//#region src/domain/filterRouting.ts
var selectedFilterPort = (node) => node.filterOutputPort === 1 ? 1 : 0;
var otherFilterPort = (port) => port === 0 ? 1 : 0;
var filterOutlet = (node, item) => node.filterItem && cargoMaterial(item) === cargoMaterial(node.filterItem) ? selectedFilterPort(node) : otherFilterPort(selectedFilterPort(node));
//#endregion
//#region src/content/machineEfficiency.ts
/** Numeric research suffixes retain their Core tier, so existing purchases keep their identity. */
var EFFICIENCY_CORES = [
	"simple-core",
	"basic-core",
	"automata-core",
	"hydro-core",
	"shiny-core",
	"command-core",
	"final-core"
];
var EFFICIENCY_ACCESS = [
	"refiner",
	"basicCore",
	"automataCore",
	"hydroCore",
	"shinyCore",
	"complexCore",
	"finalCore"
];
var MACHINE_EFFICIENCY = [
	{
		family: "extractor",
		name: "Extractor",
		start: 2,
		access: void 0
	},
	{
		family: "kiln",
		name: "Kiln",
		start: 2,
		access: "kiln"
	},
	{
		family: "smelter",
		name: "Smelter",
		start: 2,
		access: "smelter"
	},
	{
		family: "refiner",
		name: "Refiner",
		start: 3,
		access: "refiner"
	},
	{
		family: "assembler",
		name: "Assembler",
		start: 3,
		access: "assembler"
	},
	{
		family: "researchCenter",
		name: "Research Center",
		start: 1,
		access: "researchCenter"
	},
	{
		family: "hydroProcessor",
		name: "Hydro Plant",
		start: 4,
		access: "lakeTools"
	},
	{
		family: "advancedAssembler",
		name: "Fabricator",
		start: 3,
		access: "fabricatorTools"
	},
	{
		family: "separationFurnace",
		name: "Synthesizer",
		start: 5,
		access: "mithrilTools"
	},
	{
		family: "botPlant",
		name: "Bot Plant",
		start: 3,
		access: "suppressionBot"
	},
	{
		family: "fluidLink",
		name: "Pump",
		start: 4,
		access: "lakeTools"
	},
	{
		family: "treePlanter",
		name: "Tree Planter",
		start: 4,
		access: "treePlanter"
	},
	{
		family: "recycler",
		name: "Recycler",
		start: 4,
		access: "recycler"
	}
];
function efficiencyFactors(start) {
	const count = 8 - start;
	return Array.from({ length: count }, (_, index) => (100 - 5 * Math.round(13 * (index + 1) / count)) / 100);
}
function efficiencyDefinition(family) {
	return MACHINE_EFFICIENCY.find((definition) => definition.family === family);
}
function hasForestryCapacity(completed) {
	return completed.includes("treePlanter6");
}
//#endregion
//#region src/content/efficiency.ts
/** Shared by simulation and animation so upgraded cycles stay in sync. */
function getEfficiencyMultiplier(family, completed) {
	if (!family) return 1;
	const definition = efficiencyDefinition(family);
	if (!definition) return 1;
	const factors = efficiencyFactors(definition.start);
	for (let tier = 7; tier >= definition.start; tier--) if (completed.includes(`${family}${tier}`)) return factors[tier - definition.start];
	return 1;
}
function getRecipeEfficiencyMultiplier(_recipeId, machineFamily, completed) {
	return getEfficiencyMultiplier(machineFamily, completed);
}
function getRecoveryMultiplier(_recipe, _completed) {
	return 1;
}
//#endregion
//#region src/content/landmarks.ts
var CORE_ITEMS$1 = [
	"simple-core",
	"basic-core",
	"automata-core",
	"hydro-core",
	"shiny-core",
	"command-core",
	"final-core"
];
var landmarkName = (node) => node.landmark === "unknown" ? "Unknown Device" : node.landmark === "tri" ? "Tri Extractor" : node.landmark === "doubler" ? "Doubler" : node.landmark === "reclaimer" ? "Reclaimer" : `Rapid ${{
	refiner: "Refiner",
	smelter: "Smelter",
	assembler: "Assembler",
	advancedAssembler: "Fabricator"
}[node.kind] ?? node.kind}`;
var landmarkRecipeAllowed = (node, recipe) => node.landmark !== "unknown" && (node.landmark !== "doubler" || ![...Object.keys(recipe.outputs), ...(recipe.chanceOutputs ?? []).map((o) => o.item)].some((item) => CORE_ITEMS$1.includes(item) || item === "core-half-a" || item === "core-half-b"));
var landmarkYield = (node) => node.landmark === "doubler" ? 2 : 1;
function landmarkMultiplier(node, game, ordinary) {
	if (node.landmark === "rapid") return .1;
	if (node.landmark === "reclaimer") return .25;
	if (node.landmark === "unknown") return 1;
	if (node.landmark === "tri") return getEfficiencyMultiplier("extractor", game.research.completed);
	return ordinary;
}
//#endregion
//#region src/content/nodes.ts
var NODE_PALETTE = {
	water: 7391214,
	steel: 11187391,
	storage: 12755941,
	logistics: 14330225,
	forestry: 9161101,
	research: 8705472,
	power: 15914076
};
var CATEGORY_ACCENTS = {
	Extraction: NODE_PALETTE.steel,
	Production: NODE_PALETTE.steel,
	Logistics: NODE_PALETTE.logistics,
	Storage: NODE_PALETTE.storage,
	Power: NODE_PALETTE.power,
	Research: NODE_PALETTE.research,
	World: NODE_PALETTE.steel
};
var KIND_ACCENTS = {
	lake: NODE_PALETTE.water,
	hydroProcessor: NODE_PALETTE.water,
	fluidLink: NODE_PALETTE.water,
	fluidRoad: NODE_PALETTE.water,
	fluidStorage: NODE_PALETTE.water,
	inventory: NODE_PALETTE.storage,
	sortingStation: NODE_PALETTE.logistics,
	forest: NODE_PALETTE.forestry,
	treePlanter: NODE_PALETTE.forestry,
	"tree-planter": NODE_PALETTE.forestry,
	powerSplitter: NODE_PALETTE.power,
	cornerChallenge: 14727013,
	cornerTribute: 16766845,
	devSource: 13212927,
	"monster-camp": 14767961,
	goblinTribute: 11001703,
	"big-hole": 4608100,
	resourceGolem: 7716801
};
var accentFields = (accent) => ({
	accent,
	accentCss: `#${accent.toString(16).padStart(6, "0")}`
});
var node$1 = (definition) => ({
	...definition,
	...accentFields(KIND_ACCENTS[definition.kind] ?? CATEGORY_ACCENTS[definition.category])
});
/** Reserved progression key until the player-facing Inventory requirement is designed. */
var INVENTORY_UNLOCK_ID = "autonomousLogistics";
/** Player-facing catalog from NODE: Another Factory Game. */
var NODE_DEFINITIONS = {
	...LATE_NODES,
	recycler: node$1({
		kind: "recycler",
		name: "Recycler",
		category: "Production",
		description: "Feed a recyclable material to select its recipe, and supply Water through the dedicated inlet. Use Filters to sort mixed output.",
		icon: "♻",
		input: ["ANY", "water"],
		output: ["ANY"],
		unlockResearch: "recycler"
	}),
	cornerChallenge: node$1({
		kind: "cornerChallenge",
		name: "Ancient Camp",
		category: "World",
		description: "A fixed corner camp with a repeatable supply challenge. Deliver supplies to the camp and collect its piece from the linked Tribute box.",
		icon: "✦",
		input: ["ANY"],
		output: [],
		hidden: true,
		size: "large"
	}),
	cornerTribute: node$1({
		kind: "cornerTribute",
		name: "Corner Tribute",
		category: "World",
		description: "Holds ten corner pieces. Transport them to the Yin and Yang assembly lines.",
		icon: "✧",
		input: [],
		output: ["ANY"],
		hidden: true
	}),
	devSource: node$1({
		kind: "devSource",
		name: "Dev Source",
		category: "World",
		description: "Automatically supplies each connected input with its required material. Procurement has been excused.",
		icon: "∞",
		input: [],
		output: ["ANY"],
		hidden: true
	}),
	forest: node$1({
		kind: "forest",
		name: "Forest",
		category: "World",
		description: "Renewable Wood source. Restores one unit naturally every 30 seconds.",
		icon: "♣",
		input: ["forest-growth"],
		output: ["wood"],
		size: "large",
		hidden: true
	}),
	deposit: node$1({
		kind: "deposit",
		name: "Deposit",
		category: "World",
		description: "Finite mineral reserve.",
		icon: "◆",
		input: [],
		output: ["RESOURCE"],
		size: "large",
		hidden: true
	}),
	iron: node$1({
		kind: "iron",
		name: "Iron",
		category: "World",
		description: "Finite Iron reserve.",
		icon: "◆",
		input: [],
		output: ["iron"],
		size: "large",
		hidden: true
	}),
	copper: node$1({
		kind: "copper",
		name: "Copper",
		category: "World",
		description: "Finite Copper reserve.",
		icon: "◆",
		input: [],
		output: ["copper"],
		size: "large",
		hidden: true
	}),
	mythril: node$1({
		kind: "mythril",
		name: "Mythril",
		category: "World",
		description: "Rare finite Mythril reserve.",
		icon: "◆",
		input: [],
		output: ["mythril"],
		size: "large",
		hidden: true
	}),
	stoneDeposit: node$1({
		kind: "stoneDeposit",
		name: "Stone",
		category: "World",
		description: "Finite Stone reserve.",
		icon: "▲",
		input: [],
		output: ["stone"],
		size: "large",
		hidden: true
	}),
	lake: node$1({
		kind: "lake",
		name: "Lake",
		category: "World",
		description: "Produces Water from four directional outlets.",
		icon: "≈",
		input: [],
		output: [
			"water",
			"water",
			"water",
			"water"
		],
		size: "large",
		hidden: true
	}),
	extractor: node$1({
		kind: "extractor",
		name: "Extractor",
		category: "Production",
		description: "Automates resource gathering from any natural source.",
		icon: "E",
		input: ["RESOURCE"],
		output: ["RESOURCE"]
	}),
	miningDrill: node$1({
		kind: "miningDrill",
		name: "Mining Drill",
		category: "Extraction",
		description: "Consumes 20 Motors, then becomes a 1,000-unit deposit of the selected material.",
		icon: "D",
		input: ["motor"],
		output: [],
		size: "large",
		unlockResearch: "miningDrill"
	}),
	kiln: node$1({
		kind: "kiln",
		name: "Kiln",
		category: "Production",
		description: "Fires Wood into Charcoal for metal processing.",
		icon: "K",
		input: ["wood"],
		output: ["charcoal"],
		unlockResearch: "kiln"
	}),
	smelter: node$1({
		kind: "smelter",
		name: "Smelter",
		category: "Production",
		description: "Smelts metal with Charcoal into matching Plates.",
		icon: "S",
		input: ["METAL", "charcoal"],
		output: ["PLATE"],
		unlockResearch: "smelter"
	}),
	refiner: node$1({
		kind: "refiner",
		name: "Refiner",
		category: "Production",
		description: "Changes one input item into another product.",
		icon: "R",
		input: ["ANY"],
		output: ["ANY"],
		unlockResearch: "refiner"
	}),
	assembler: node$1({
		kind: "assembler",
		name: "Assembler",
		category: "Production",
		description: "Combines two input items into another product.",
		icon: "A",
		input: ["ANY", "ANY"],
		output: ["ANY"],
		size: "large",
		unlockResearch: "assembler"
	}),
	botPlant: node$1({
		kind: "botPlant",
		name: "Bot Plant",
		category: "Production",
		description: "Feed one frame and one gun into their marked sockets to assemble a Suppression Bot. The parts determine its attack power.",
		icon: "B",
		input: ["ROBOT_FRAME", "ROBOT_WEAPON"],
		output: ["ATTACK_POWER"],
		size: "large",
		unlockResearch: "suppressionBot"
	}),
	splitter: node$1({
		kind: "splitter",
		name: "Splitter",
		category: "Logistics",
		description: "Alternates each incoming item between two smart outputs.",
		icon: "Y",
		input: ["ANY"],
		output: ["ANY", "ANY"],
		size: "small",
		unlockResearch: "splitter"
	}),
	merger: node$1({
		kind: "merger",
		name: "Merger",
		category: "Logistics",
		description: "Combines two matching item streams into one smart output.",
		icon: "λ",
		input: ["ANY", "ANY"],
		output: ["ANY"],
		size: "small",
		unlockResearch: "merger"
	}),
	joint: node$1({
		kind: "joint",
		name: "Joint",
		category: "Logistics",
		description: "A compact pass-through for shaping and organizing cable routes.",
		icon: "•",
		input: ["ANY"],
		output: ["ANY"],
		size: "small",
		unlockResearch: "joint"
	}),
	road: node$1({
		kind: "road",
		name: "Road",
		category: "Logistics",
		description: "Connect a freight vehicle (Cart, Truck, or Train) directly to each end of the Road pair. The sending vehicle loads one solid material and the receiving vehicle unloads it. Roads store nothing. Base rate is 12 items per minute, with one Road per map face before upgrades.",
		icon: "⇥",
		input: ["ANY"],
		output: ["ANY"],
		size: "large",
		unlockResearch: "road"
	}),
	powerSplitter: node$1({
		kind: "powerSplitter",
		name: "Power Splitter",
		category: "Logistics",
		description: "Branches one Power cable into three compact directional outputs.",
		icon: "ϟ",
		input: ["POWER"],
		output: [
			"POWER",
			"POWER",
			"POWER"
		],
		size: "small",
		unlockResearch: "basicElectricity"
	}),
	filter: node$1({
		kind: "filter",
		name: "Filter",
		category: "Logistics",
		description: "Routes one item type to either outlet and all other items to the opposite outlet. A blocked required outlet stops both paths.",
		icon: "▽",
		input: ["ANY"],
		output: ["ANY", "ANY"],
		size: "small"
	}),
	inventory: node$1({
		kind: "inventory",
		name: "Inventory",
		category: "Logistics",
		description: "Withdraws one global-pool item per connected Filter each second. Placement and connection limits improve through research.",
		icon: "▦",
		input: [],
		output: ["ANY"],
		unlockResearch: INVENTORY_UNLOCK_ID
	}),
	woodenChest: node$1({
		kind: "woodenChest",
		name: "Cart",
		category: "Logistics",
		description: "A freight vehicle that stores up to 20 solid items of any tier. Connect it directly to a Road to load or unload cargo. Trucks and Trains increase capacity globally.",
		icon: "□",
		input: ["ANY"],
		output: ["ANY"],
		unlockResearch: "road"
	}),
	storage: node$1({
		kind: "storage",
		name: "Storage",
		category: "Storage",
		description: "Deposits materials into the shared global pool. Starts with a 1,000-item limit per material.",
		icon: "▣",
		input: ["ANY"],
		output: [],
		size: "large",
		unlockResearch: "autonomousLogistics"
	}),
	charcoalGenerator: node$1({
		kind: "charcoalGenerator",
		name: "Generator",
		category: "Power",
		description: "Burns Charcoal into a shared 100W reserve for advanced machines.",
		icon: "⚡",
		input: ["charcoal"],
		output: ["POWER"],
		unlockResearch: "basicElectricity"
	}),
	treePlanter: node$1({
		kind: "treePlanter",
		name: "Tree Planter",
		category: "Production",
		description: "Consumes 10 Wood, 1 Iron Plate and 1 Stone to fund 100 growth units. Emits four growth units per second before Tree Planter upgrades.",
		icon: "T",
		input: [
			"wood",
			"iron-plate",
			"stone"
		],
		output: ["forest-growth"],
		unlockResearch: "treePlanter"
	}),
	researchCenter: node$1({
		kind: "researchCenter",
		name: "Research Center",
		category: "Research",
		description: "Studies the selected project by consuming one of every required Core together each cycle. Waits for a complete set.",
		icon: "Q",
		input: ["CORE"],
		output: [],
		size: "large",
		unlockResearch: "researchCenter"
	}),
	"monster-camp": node$1({
		kind: "monster-camp",
		name: "Monster Camp",
		category: "World",
		description: "Expands unless supplied with Attack Power.",
		icon: "M",
		input: ["ATTACK_POWER"],
		output: [],
		size: "large",
		hidden: true
	}),
	goblinTribute: node$1({
		kind: "goblinTribute",
		name: "Tribute",
		category: "World",
		description: "Produces your chosen material directly while its settlement stays suppressed. Miss an AP check and this node and its stored tribute disappear.",
		icon: "▣",
		input: [],
		output: ["RESOURCE"],
		hidden: true
	}),
	"big-hole": node$1({
		kind: "big-hole",
		name: "Deep Hole",
		category: "World",
		description: "Fill with processed Stone to clear.",
		icon: "◉",
		input: ["stone"],
		output: [],
		size: "large",
		hidden: true
	}),
	chest: node$1({
		kind: "chest",
		name: "Cart",
		category: "Logistics",
		description: "Stores up to 20 solid items of any tier with ordinary local transfers. Fluids are excluded.",
		icon: "□",
		input: ["ANY"],
		output: ["ANY"],
		unlockResearch: "road",
		hidden: true,
		legacyAlias: true
	}),
	generator: node$1({
		kind: "generator",
		name: "Generator",
		category: "Power",
		description: "Legacy Generator identifier.",
		icon: "⚡",
		input: ["charcoal"],
		output: ["POWER"],
		hidden: true,
		legacyAlias: true
	}),
	"tree-planter": node$1({
		kind: "tree-planter",
		name: "Tree Planter",
		category: "Production",
		description: "Consumes 10 Wood, 1 Iron Plate and 1 Stone to fund 100 growth units. Emits four growth units per second before Tree Planter upgrades.",
		icon: "T",
		input: [
			"wood",
			"iron-plate",
			"stone"
		],
		output: ["forest-growth"],
		hidden: true,
		legacyAlias: true
	}),
	"research-center": node$1({
		kind: "research-center",
		name: "Research Center",
		category: "Research",
		description: "Legacy Research Center identifier.",
		icon: "Q",
		input: ["CORE"],
		output: [],
		size: "large",
		hidden: true,
		legacyAlias: true
	})
};
for (const definition of Object.values(LATE_NODES)) NODE_DEFINITIONS[definition.kind] = node$1(definition);
for (const kind of DEFERRED_POWER_NODES) {
	NODE_DEFINITIONS[kind].hidden = true;
	delete NODE_DEFINITIONS[kind].unlockResearch;
}
for (const definition of Object.values(NODE_DEFINITIONS)) {
	const flavor = NODE_FLAVOR[{
		chest: "woodenChest",
		generator: "charcoalGenerator",
		"tree-planter": "treePlanter",
		"research-center": "researchCenter"
	}[definition.kind] ?? definition.kind];
	if (flavor) NODE_DEFINITIONS[definition.kind] = {
		...definition,
		description: `${definition.description} ${flavor}`
	};
}
var BUILDABLE_NODES = Object.values(NODE_DEFINITIONS).filter((definition) => !definition.hidden);
var isNodeUnlocked = (kind, unlockedResearch) => {
	if (kind === "fluidRoad" || DEFERRED_POWER_NODES.has(kind)) return false;
	const definition = NODE_DEFINITIONS[kind];
	if (!definition) return false;
	const requirement = definition.unlockResearch;
	return !requirement || unlockedResearch.includes(requirement);
};
/** Forest reforestation is a Tree Planter research benefit, not a starting socket. */
var getNodeInputFamilies = (kind, completedResearch) => kind === "forest" && !completedResearch.includes("treePlanter") ? [] : NODE_DEFINITIONS[kind].input;
/** Runtime socket types keep semantic port indexes stable while recipes and visual rows change. */
var getEffectiveNodeInputFamilies = (node, completedResearch) => {
	if (node.landmark === "unknown") return ["CORE"];
	if (node.landmark === "reclaimer") {
		const material = Object.keys(RECIPES[node.recipeId ?? ""]?.inputs ?? {}).find((item) => item !== "water");
		return [material === "suppression-bot" ? "ATTACK_POWER" : material ?? "ANY"];
	}
	if (modNode(node.kind)?.customSockets && modNode(node.kind)?.input) return modNode(node.kind).input;
	if (node.kind === "cornerChallenge") return node.cornerType === "alpha" ? ["ATTACK_POWER"] : node.cornerType === "foundry" ? Object.keys(FOUNDRY_INPUTS) : node.cornerType === "grove" ? ["forest-growth"] : ["WASTE"];
	if (node.infiniteResource) return [];
	if (node.kind === "road" || node.kind === "fluidRoad") return node.roadMode === "import" ? [] : NODE_DEFINITIONS[node.kind].input;
	const base = getNodeInputFamilies(node.kind, completedResearch);
	const recipe = node.recipeId ? RECIPES[node.recipeId] : void 0;
	if (!recipe) return base;
	if (node.kind === "recycler") {
		const material = Object.keys(recipe.inputs).find((item) => item !== "water");
		return [material === "suppression-bot" ? "ATTACK_POWER" : material ?? "ANY", "water"];
	}
	if ([
		"kiln",
		"smelter",
		"refiner",
		"assembler",
		"hydroProcessor",
		"advancedAssembler",
		"separationFurnace"
	].includes(modNodeTemplate(node.kind))) return Object.keys(recipe.inputs);
	return base;
};
var getEffectiveNodeOutputFamilies = (node) => {
	if (node.landmark === "unknown") return ["CORE"];
	if (node.landmark === "tri") return Array(3).fill(node.resourceItem ?? "RESOURCE");
	if (modNode(node.kind)?.customSockets && modNode(node.kind)?.output) return modNode(node.kind).output;
	if (node.kind === "cornerTribute" && node.cornerType) return [CORNER_ITEMS[node.cornerType]];
	if (node.kind === "resourceGolem") return [];
	if (node.infiniteResource && node.resourceItem) return Array(4).fill(node.resourceItem);
	if (node.kind === "road" || node.kind === "fluidRoad") return node.roadMode === "import" ? NODE_DEFINITIONS[node.kind].output : [];
	const recipe = node.recipeId ? RECIPES[node.recipeId] : void 0;
	if (recipe && node.kind === "recycler") {
		const products = /* @__PURE__ */ new Set([
			...Object.keys(recipe.outputs),
			...(recipe.chanceOutputs ?? []).map((output) => output.item),
			...Object.keys(node.output).filter((item) => (node.output[item] ?? 0) > 0)
		]);
		return products.size > 1 ? ["ANY"] : [...products];
	}
	if (recipe && [
		"kiln",
		"smelter",
		"refiner",
		"assembler",
		"hydroProcessor",
		"advancedAssembler",
		"separationFurnace"
	].includes(modNodeTemplate(node.kind))) {
		const products = Object.keys(recipe.outputs).filter((i) => !WASTE_ITEMS.includes(i));
		return Object.keys(recipe.outputs).some((i) => WASTE_ITEMS.includes(i)) || recipe.chanceOutputs?.length ? ["ANY"] : products;
	}
	if (node.kind === "extractor" && node.resourceItem) return [node.resourceItem];
	if (node.kind === "filter" && node.filterItem) {
		const selected = BOT_STRENGTH[node.filterItem] === void 0 ? node.filterItem : "ATTACK_POWER";
		return selectedFilterPort(node) === 0 ? [selected, "ANY"] : ["ANY", selected];
	}
	if (node.kind === "goblinTribute") return Object.keys(node.output).some((item) => item !== (node.tributeItem ?? "iron") && (node.output[item] ?? 0) > 0) ? ["ANY"] : [node.tributeItem ?? "iron"];
	return NODE_DEFINITIONS[node.kind].output;
};
var BASE_NODE_DEFINITIONS = structuredClone(NODE_DEFINITIONS);
//#endregion
//#region src/content/productionNodes.ts
var CONNECTOR_MIRRORING_RESEARCH = "connectorMirroring";
/** Use the same production classification for the catalog, rendering, and controls. */
var isProductionMachine = (node) => NODE_DEFINITIONS[node.kind].category === "Production";
//#endregion
//#region src/content/coreResearch.ts
var CORE_RESEARCH = [
	{
		item: "simple-core",
		id: "simpleCore",
		name: "Simple Core",
		machine: "Refiner",
		prerequisite: "refiner"
	},
	{
		item: "basic-core",
		id: "basicCore",
		name: "Basic Core",
		machine: "Assembler",
		prerequisite: "assembler"
	},
	{
		item: "automata-core",
		id: "automataCore",
		name: "Automata Core",
		machine: "Assembler",
		prerequisite: "exploration"
	},
	{
		item: "hydro-core",
		id: "hydroCore",
		name: "Hydro Core",
		machine: "Fabricator",
		prerequisite: "hydraulicAssembly"
	},
	{
		item: "shiny-core",
		id: "shinyCore",
		name: "Shiny Core",
		machine: "Fabricator",
		prerequisite: "oreSeparation"
	},
	{
		item: "command-core",
		id: "complexCore",
		name: "Complex Core",
		machine: "Fabricator",
		prerequisite: "precisionControl"
	},
	{
		item: "final-core",
		id: "finalCore",
		name: "Final Core",
		machine: "Assembler",
		prerequisite: "complexCore"
	}
];
var CORE_RECIPE_PROJECTS = CORE_RESEARCH.flatMap(({ id, name, machine, prerequisite }, index) => {
	if (index === 0) return [];
	const previous = CORE_RESEARCH[index - 1];
	return [{
		id,
		name,
		prerequisite,
		category: "Fabrication",
		description: `Unlock the ${name} recipe in the ${machine}.`,
		unlock: `Unlocks the ${name} recipe in the ${machine}.` + (id === "finalCore" ? " Unlocks the Yin and Yang recipes and reveals all four map corners." : ""),
		costs: Object.fromEntries(CORE_RESEARCH.slice(0, index).map(({ item }) => [item, 5])),
		...index > 1 ? { prerequisites: [previous.id] } : {}
	}];
});
function migrateCoreResearch(state) {
	const { completed, unlocked } = state.research;
	if (completed.includes("cornerComponents")) {
		if (!completed.includes("complexCore")) completed.push("complexCore");
		if (!unlocked.includes("complexCore")) unlocked.push("complexCore");
	}
	if (state.coreResearchVersion) return;
	for (const { id, prerequisite } of CORE_RESEARCH) {
		const bundledPrerequisite = id === "finalCore" ? "cornerComponents" : prerequisite;
		if (id === "automataCore" || !completed.includes(bundledPrerequisite)) continue;
		if (!completed.includes(id)) completed.push(id);
		if (!unlocked.includes(id)) unlocked.push(id);
	}
	state.coreResearchVersion = 1;
}
//#endregion
//#region src/content/retiredResearch.ts
/** Historical IDs remain readable in saves, but are no longer playable projects. */
var RETIRED_RESEARCH = /* @__PURE__ */ new Set([
	"simpleCore",
	"cornerComponents",
	"endgameTheory",
	"resourceGolemSurvey",
	"pressureSystems",
	"highPressureIntakes",
	"planterThroughput",
	"mineralRecovery1"
]);
//#endregion
//#region src/content/research.ts
var simple = (amount) => ({ "simple-core": amount });
var basic = (amount) => ({
	"simple-core": amount,
	"basic-core": amount
});
var mixed = (amount) => ({
	"simple-core": amount,
	"basic-core": amount,
	"automata-core": amount
});
var MIN_RESEARCH_CORE_COST = 5;
var CORE_ITEMS = new Set(SEVEN_CORES);
var researchCoreMinimum = (project, item, amount) => !project.costs["final-core"] && CORE_ITEMS.has(item) && amount > 0 ? Math.max(MIN_RESEARCH_CORE_COST, amount) : amount;
var trigger = (id, pending, complete) => ({
	id,
	pending,
	complete
});
MACHINE_EFFICIENCY.map(({ family, name }) => [family, name]);
var MACHINE_EFFICIENCY_RESEARCH = MACHINE_EFFICIENCY.flatMap(({ family, name, start, access }) => efficiencyFactors(start).map((factor, index) => {
	const tier = start + index, rank = index + 1;
	const effect = family === "fluidLink" ? `Each Lake Pump draws up to ${Math.round(4 / factor)} Water per second.` : `${name} cycles take ${Math.round((1 - factor) * 100)}% less time than the base cycle.`;
	const forestry = family === "treePlanter" && tier === 6 ? " Also expands growth buffers and allows ten growth units per transfer." : "";
	return {
		id: `${family}${tier}`,
		name: `${name} ${rank}`,
		category: "Efficiency",
		description: effect + forestry,
		unlock: effect + forestry,
		costs: Object.fromEntries(EFFICIENCY_CORES.slice(0, tier).map((core) => [core, 5 + tier * 5])),
		...index ? { prerequisite: `${family}${tier - 1}` } : access ? { prerequisite: access } : {},
		prerequisites: [EFFICIENCY_ACCESS[tier - 1]]
	};
}));
/** Complete research catalog and player-facing copy from the source game. */
var RESEARCH_PROJECTS = [
	...ENDGAME_RESEARCH,
	...LATE_RESEARCH.filter((project) => !DEFERRED_POWER_RESEARCH.has(project.id) && !RETIRED_RESEARCH.has(project.id) && !MACHINE_EFFICIENCY.some(({ family }) => project.id !== family && project.id.replace(/\d+$/, "") === family)).map((project) => ({
		...project,
		prerequisites: project.prerequisites?.filter((id) => !DEFERRED_POWER_RESEARCH.has(id))
	})),
	...MACHINE_EFFICIENCY_RESEARCH,
	{
		id: CONNECTOR_MIRRORING_RESEARCH,
		name: "Connector Mirroring",
		category: "Efficiency",
		description: "Right-click a production node to swap its input and output banks between the left and right sides. Cables and materials stay attached.",
		unlock: "Right-click a production node to mirror its connectors.",
		flavorText: "Because I knew you would want this.",
		costs: {
			"simple-core": 10,
			"basic-core": 10,
			"automata-core": 10,
			"hydro-core": 10,
			"shiny-core": 10,
			"command-core": 10
		},
		prerequisite: "complexCore"
	},
	{
		id: "joint",
		name: "Joint",
		category: "Milestone",
		description: "Add a pass-through to bend or organize a cable route.",
		unlock: "Unlocks the Joint node",
		flavorText: "This way, no that way!",
		costs: {},
		trigger: trigger("connection", "Connect two nodes", "First connection created")
	},
	{
		id: "kiln",
		name: "Kiln",
		category: "Milestone",
		description: "Fires Wood into Charcoal for metal processing.",
		unlock: "Unlocks the Kiln node",
		flavorText: "Burn, baby, burn!",
		costs: {},
		trigger: trigger("wood-extracted", "Extract 1 Wood with an Extractor", "Wood extracted")
	},
	{
		id: "smelter",
		name: "Smelter",
		category: "Milestone",
		description: "Smelts metal ore with Charcoal into matching Plates.",
		unlock: "Unlocks the Smelter node",
		flavorText: "I'm melting, I'm melting!",
		costs: {},
		trigger: trigger("metal-extracted", "Extract 1 metal with an Extractor", "Metal extracted")
	},
	{
		id: "refiner",
		name: "Refiner",
		category: "Milestone",
		description: "Turn metal Plates into parts such as Gears and Wire.",
		unlock: "Unlocks the Refiner node",
		flavorText: "Nothing a hammer can't fix.",
		costs: {},
		trigger: trigger("plate-produced", "Produce at least 1 metal Plate", "Metal Plate produced")
	},
	...CORE_RECIPE_PROJECTS,
	{
		id: "researchCenter",
		name: "Research Center",
		category: "Milestone",
		description: "Choose a project, then deliver its required Cores to a Research Center.",
		unlock: "Unlocks the Research Center node",
		flavorText: "It's not a failure if we survive.",
		costs: {},
		trigger: trigger("refiner-unlocked", "Unlock the Refiner", "Refiner unlocked")
	},
	{
		id: "assembler",
		name: "Assembler",
		category: "Fabrication",
		description: "Combine parts to make Motors, Circuit A, and other components.",
		unlock: "Unlocks the Assembler node",
		flavorText: "If it doesn't fit, make it fit.",
		costs: simple(5)
	},
	{
		id: "splitter",
		name: "Splitter",
		category: "Milestone",
		description: "Alternate incoming items between two outputs.",
		unlock: "Unlocks the Splitter node",
		costs: {},
		trigger: trigger("simple-core-produced", "Produce 1 Simple Core", "First Simple Core produced")
	},
	{
		id: "merger",
		name: "Merger",
		category: "Milestone",
		description: "Combine two matching item streams into one output.",
		unlock: "Unlocks the Merger node",
		costs: {},
		trigger: trigger("simple-core-produced", "Produce 1 Simple Core", "First Simple Core produced")
	},
	{
		id: "suppressionBot",
		name: "Suppression Bot",
		category: "Defense",
		description: "Feed a Basic Frame and Basic Gun into a Bot Plant to make a Suppression Bot for Monster Camps.",
		unlock: "Unlocks the Bot Plant and the Assembler recipes for Basic Frame and Basic Gun.",
		costs: {},
		trigger: trigger("monster-camp", "Encounter a Monster Camp", "Monster Camp encountered")
	},
	{
		id: "exploration",
		name: "Exploration",
		category: "World",
		description: "Open the world map and gain 1 Map Point to unlock a neighboring map.",
		unlock: "Unlocks the Map and awards 1 Map Point",
		flavorText: "The world is flat.",
		costs: {
			"simple-core": 5,
			"basic-core": 5
		}
	},
	{
		id: "mapNode",
		name: "Extra Map Point",
		category: "Repeatable",
		description: "Subsequent Map Points cost more Cores.",
		unlock: "Awards 1 Map Point.",
		costs: simple(5),
		prerequisite: "exploration",
		repeatable: true
	},
	{
		id: "road",
		name: "Road",
		category: "World",
		description: "Ship items between adjacent maps. Connect a freight vehicle directly to each end of the Road. Each map starts with one Road slot per side.",
		unlock: "Unlocks Roads and Carts.",
		costs: basic(5)
	},
	{
		id: "riverBridges",
		name: "River Bridges",
		category: "Logistics",
		description: "Allow ordinary Roads across every river border. Place each Road as usual.",
		unlock: "Roads can cross rivers worldwide.",
		flavorText: "The water may continue underneath.",
		costs: Object.fromEntries(SEVEN_CORES.slice(0, 4).map((core) => [core, 5])),
		prerequisites: ["road", "hydroCore"]
	},
	{
		id: "mountainTunnels",
		name: "Mountain Tunnels",
		category: "Logistics",
		description: "Allow ordinary Roads across every mountain border. Place each Road as usual.",
		unlock: "Roads can cross mountains worldwide.",
		flavorText: "The mountain has agreed to a small opening.",
		costs: Object.fromEntries(SEVEN_CORES.slice(0, 5).map((core) => [core, 5])),
		prerequisites: ["road", "shinyCore"]
	},
	{
		id: "chasmSpans",
		name: "Chasm Spans",
		category: "Logistics",
		description: "Allow ordinary Roads across every chasm border. Place each Road as usual.",
		unlock: "Roads can cross chasms worldwide.",
		flavorText: "Ground is now optional, within reason.",
		costs: Object.fromEntries(SEVEN_CORES.slice(0, 6).map((core) => [core, 5])),
		prerequisites: ["road", "complexCore"]
	},
	{
		id: "trucks",
		name: "Trucks",
		category: "Logistics",
		description: "Upgrade Carts to Trucks that hold 40 solid items and ship up to 2 items at a time.",
		unlock: "Carts are now Trucks.",
		flavorText: "The box has received a promotion.",
		costs: mixed(15),
		prerequisites: ["road", "automataCore"]
	},
	{
		id: "trains",
		name: "Trains",
		category: "Logistics",
		description: "Upgrade Trucks to Trains that hold 80 solid items and ship up to 4 items at a time.",
		unlock: "Trucks are now Trains.",
		flavorText: "A larger commitment to putting things somewhere else.",
		costs: {
			"simple-core": 40,
			"basic-core": 40,
			"automata-core": 40,
			"hydro-core": 40
		},
		prerequisites: ["trucks", "hydraulicAssembly"]
	},
	{
		id: "areaExpansion1",
		name: "Area Expansion 1",
		category: "World",
		description: "Give every map a little more room. The factory appears to need it.",
		unlock: "Expands every play area.",
		flavorText: "YOU MUST CONSTRUCT ADDITIONAL.... nodes.",
		costs: mixed(10)
	},
	{
		id: "treePlanter",
		name: "Tree Planter",
		category: "Ecology",
		description: "Restore Wood to depleted Forests with a Tree Planter.",
		unlock: "Unlocks the Tree Planter node",
		flavorText: "Only you can prevent forest fires.",
		costs: mixed(10)
	},
	{
		id: "miningDrill",
		name: "Mining Drill",
		category: "Extraction",
		description: "Feed a Mining Drill 20 Motors to create a 1,000-unit deposit of the selected material.",
		unlock: "Unlocks the Mining Drill node",
		flavorText: "I'm a miner, not a major.",
		costs: mixed(10)
	}
];
var MAP_NODE_CORE_ACCESS = CORE_RESEARCH.slice(0, 6).map(({ id }) => id);
var mapNodePhaseStart = (tier) => tier === 1 ? 0 : (tier - 1) * 10 - 1;
var mapNodeCompletion = (completions) => Math.max(0, Number.isFinite(completions) ? Math.floor(completions) : 0);
var STANDARD_FINAL_MAP_PURCHASE = 118;
function getMapNodePricingPhase(completed, completedResearch, previous) {
	const scheduledTier = Math.min(6, 1 + Math.floor((completed + 1) / 10));
	const availableTier = completedResearch === void 0 ? 6 : Math.max(1, ...MAP_NODE_CORE_ACCESS.map((id, index) => completedResearch.includes(id) ? index + 1 : 0));
	const tier = Math.min(scheduledTier, availableTier);
	const nominalStart = mapNodePhaseStart(tier);
	if (previous && previous.tier < tier) return {
		tier,
		startedAt: completed
	};
	if (previous?.tier === tier && Number.isInteger(previous.startedAt) && previous.startedAt >= nominalStart && previous.startedAt <= completed) return previous;
	return {
		tier,
		startedAt: nominalStart
	};
}
/** Seed older saves from the active vanilla quote when it predates a tier unlock. */
function mapNodePricingPhaseForState(research) {
	const override = modResearch("mapNode");
	if (override?.costs !== void 0 || override?.costGrowth) return void 0;
	const completed = mapNodeCompletion(research.repeatableCompletions?.mapNode ?? 0);
	const phase = getMapNodePricingPhase(completed, research.completed, research.mapNodePricingPhase);
	const quote = research.mapNodeQuote;
	if (!research.mapNodePricingPhase && research.selected === "mapNode" && quote?.completion === completed) {
		const quotedTier = Object.keys(quote.costs).length;
		if (quotedTier > 0 && quotedTier < phase.tier && EFFICIENCY_CORES.slice(0, quotedTier).every((core) => (quote.costs[core] ?? 0) > 0)) return {
			tier: quotedTier,
			startedAt: mapNodePhaseStart(quotedTier)
		};
	}
	return phase;
}
function getResearchCosts(project, completions = 0, completedResearch, mapNodePhase) {
	if (modResearch(project.id)?.costs !== void 0) {
		const growth = project.costGrowth ?? 1;
		return Object.fromEntries(Object.entries(project.costs).map(([id, amount]) => [id, Math.ceil((amount ?? 0) * growth ** Math.max(0, completions))]));
	}
	if (project.costGrowth) {
		const growth = project.costGrowth ** Math.max(0, completions);
		return Object.fromEntries(Object.entries(project.costs).map(([item, amount]) => [item, researchCoreMinimum(project, item, Math.ceil((amount ?? 0) * growth))]));
	}
	if (project.id !== "mapNode") return project.costs;
	const completed = mapNodeCompletion(completions);
	const { tier, startedAt } = getMapNodePricingPhase(completed, completedResearch, mapNodePhase);
	const phasePurchase = Math.min(completed - startedAt, STANDARD_FINAL_MAP_PURCHASE - mapNodePhaseStart(tier));
	const lastRampPurchase = tier === 1 ? 8 : 9;
	const ceiling = tier * 5;
	const amount = phasePurchase > lastRampPurchase ? ceiling + Math.ceil((phasePurchase - lastRampPurchase) / 5) : Math.round(5 + (ceiling - 5) * phasePurchase / lastRampPurchase);
	return Object.fromEntries(EFFICIENCY_CORES.slice(0, tier).map((core) => [core, amount]));
}
/** Active Extra Map Point purchases retain their quote across core unlocks and saves. */
function getResearchCostsForState(project, research) {
	const completions = research.repeatableCompletions?.[project.id] ?? 0;
	if (project.id === "mapNode" && research.mapNodeQuote?.completion === completions) return research.mapNodeQuote.costs;
	return getResearchCosts(project, completions, research.completed, research.mapNodePricingPhase);
}
function remainingMapNodePurchases(state) {
	return Math.max(0, worldGridSize(state) ** 2 - Object.values(state.sectors).filter((sector) => sector.unlocked).length - Math.max(0, state.research.mapPoints));
}
/** A project can only use another project as a prerequisite after that project completed. */
function isResearchAvailable(project, completedResearch) {
	return (!project.prerequisite || completedResearch.includes(project.prerequisite)) && (project.prerequisites ?? []).every((id) => completedResearch.includes(id));
}
for (const id of [
	"autonomousLogistics",
	"storagePlacementCapacity",
	"inventoryPlacementCapacity",
	"storageConnectionCapacity",
	"inventoryConnectionCapacity"
]) {
	const p = RESEARCH_PROJECTS.find((p) => p.id === id);
	p.costs = Object.fromEntries(SEVEN_CORES.map((i) => [i, 1]));
}
for (const project of RESEARCH_PROJECTS) {
	if (!project.costGrowth) for (const core of SEVEN_CORES) {
		const amount = project.costs[core];
		if (amount !== void 0) project.costs[core] = researchCoreMinimum(project, core, amount);
	}
	const family = project.id.replace(/\d+$/, "");
	project.flavorText = RESEARCH_FLAVOR[project.id] ?? EFFICIENCY_FLAVOR[family] ?? project.flavorText;
}
var researchById = new Map(RESEARCH_PROJECTS.map((project) => [project.id, project]));
function refreshResearchLookup() {
	researchById.clear();
	for (const project of RESEARCH_PROJECTS) researchById.set(project.id, project);
}
/** Stable catalog lookup shared by simulation, persistence, and the interface. */
function getResearchProject(id) {
	return id === void 0 ? void 0 : researchById.get(id);
}
var BASE_RESEARCH_PROJECTS = structuredClone(RESEARCH_PROJECTS);
//#endregion
//#region src/content/nodeCapabilities.ts
var capability = (behavior, overrides = {}) => ({
	behavior,
	...overrides
});
var passiveResource = () => capability("resource", { multiOutput: true });
var recipe = (defaultRecipeId, efficiencyFamily) => capability("recipe", {
	defaultRecipeId,
	efficiencyFamily,
	perItemInputCapacity: true
});
var passThrough = (overrides = {}) => capability("router", {
	passThrough: true,
	...overrides
});
var NODE_CAPABILITIES = {
	...LATE_CAPABILITIES,
	fluidLink: {
		...LATE_CAPABILITIES.fluidLink,
		efficiencyFamily: "fluidLink"
	},
	recycler: capability("recipe", {
		inputCapacity: 10,
		defaultCapacity: 10,
		efficiencyFamily: "recycler"
	}),
	cornerChallenge: capability("corner", {
		inputCapacity: 100,
		multiInput: true,
		worldObstacle: true,
		duplicateAllowed: false
	}),
	cornerTribute: capability("tribute", {
		defaultCapacity: 10,
		multiOutput: true,
		duplicateAllowed: false
	}),
	devSource: capability("dev-source", {
		multiOutput: true,
		defaultCapacity: 0
	}),
	forest: passiveResource(),
	deposit: passiveResource(),
	iron: passiveResource(),
	copper: passiveResource(),
	mythril: passiveResource(),
	stoneDeposit: passiveResource(),
	lake: capability("lake", {
		multiOutput: true,
		alternatingOutputs: true,
		routesOwnOutput: true,
		worldObstacle: true
	}),
	extractor: capability("extractor", { efficiencyFamily: "extractor" }),
	miningDrill: capability("mining-drill", { defaultMiningTarget: "iron" }),
	kiln: recipe("charcoal", "kiln"),
	smelter: recipe(void 0, "smelter"),
	refiner: recipe(void 0, "refiner"),
	assembler: recipe(void 0, "assembler"),
	botPlant: capability("bot-assembly", {
		efficiencyFamily: "botPlant",
		perItemInputCapacity: true
	}),
	splitter: passThrough({ alternatingOutputs: true }),
	merger: passThrough(),
	joint: passThrough(),
	road: capability("road", {
		inputCapacity: 0,
		defaultCapacity: 0,
		pairedSectorPlacement: true,
		duplicateAllowed: false
	}),
	powerSplitter: passThrough(),
	filter: capability("filter", {
		passThrough: true,
		defaultFilterItem: "wood"
	}),
	inventory: capability("inventory", {
		multiOutput: true,
		duplicateAllowed: false
	}),
	woodenChest: capability("buffer", {
		inputCapacity: 20,
		defaultCapacity: 20,
		multiInput: true,
		multiOutput: true
	}),
	storage: capability("storage", {
		inputCapacity: 64,
		perItemInputCapacity: true,
		multiInput: true,
		duplicateAllowed: false
	}),
	charcoalGenerator: capability("generator", {
		inputCapacity: 5,
		defaultCapacity: 100,
		multiOutput: true
	}),
	treePlanter: capability("planter", {
		inputCapacity: 10,
		perItemInputCapacity: true,
		efficiencyFamily: "treePlanter"
	}),
	researchCenter: capability("research", {
		inputCapacity: 5,
		perItemInputCapacity: true,
		multiInput: true,
		efficiencyFamily: "researchCenter",
		globallyUnique: true,
		duplicateAllowed: false
	}),
	"monster-camp": capability("monster-camp", {
		worldObstacle: true,
		duplicateAllowed: false
	}),
	goblinTribute: capability("tribute", {
		multiOutput: true,
		defaultCapacity: 100,
		duplicateAllowed: false
	}),
	"big-hole": capability("big-hole", {
		worldObstacle: true,
		duplicateAllowed: false
	}),
	chest: capability("buffer", {
		inputCapacity: 20,
		defaultCapacity: 20,
		multiInput: true,
		multiOutput: true
	}),
	generator: capability("generator", {
		inputCapacity: 5,
		defaultCapacity: 100,
		multiOutput: true
	}),
	"tree-planter": capability("planter", {
		inputCapacity: 10,
		perItemInputCapacity: true,
		efficiencyFamily: "treePlanter"
	}),
	"research-center": capability("research", {
		inputCapacity: 5,
		perItemInputCapacity: true,
		multiInput: true,
		efficiencyFamily: "researchCenter",
		globallyUnique: true,
		duplicateAllowed: false
	})
};
var getNodeCapabilities = (kind) => NODE_CAPABILITIES[kind];
var hasNodeBehavior = (kind, behavior) => getNodeCapabilities(kind).behavior === behavior;
var needsRecipeSelection = (node) => node.landmark !== "unknown" && node.kind !== "recycler" && hasNodeBehavior(node.kind, "recipe") && !node.recipeId;
var isResourceBehavior = (kind) => ["resource", "lake"].includes(getNodeCapabilities(kind).behavior);
var isWorldObstacle = (kind) => Boolean(getNodeCapabilities(kind).worldObstacle);
var BASE_NODE_CAPABILITIES = structuredClone(NODE_CAPABILITIES);
//#endregion
//#region src/content/nodeModules.ts
var controls = (overrides = {}) => ({
	deletable: true,
	movable: true,
	pauseable: true,
	rotatable: false,
	...overrides
});
var module = (icon, shape = "standard", overrides) => ({
	appearance: {
		icon,
		shape
	},
	controls: controls(overrides)
});
var worldControls = {
	deletable: false,
	movable: false,
	pauseable: false
};
/**
* Single edit point for every node's appearance and embedded controls.
* Simulation recipes and ports remain in nodes.ts/recipes.ts, while renderer and UI
* both consume this catalog so visual edits stay consistent everywhere.
*/
var NODE_MODULES = {
	...LATE_MODULES,
	recycler: module("recycler", "standard", { configuration: "recipe" }),
	cornerChallenge: module("dragon", "corner-camp", worldControls),
	cornerTribute: module("package", "standard", worldControls),
	devSource: module("infinity", "standard", { pauseable: false }),
	forest: module("tree", "resource", worldControls),
	deposit: module("gem", "resource", worldControls),
	iron: module("gem", "resource", worldControls),
	copper: module("gem", "resource", worldControls),
	mythril: module("gem", "resource", worldControls),
	stoneDeposit: module("mountain", "resource", worldControls),
	lake: module("lake", "lake", worldControls),
	extractor: module("pickaxe"),
	miningDrill: module("mining-drill", "standard", {
		configuration: "mining-target",
		pauseable: false
	}),
	kiln: module("flame"),
	smelter: module("smelter", "standard", { configuration: "recipe" }),
	refiner: module("cog", "standard", { configuration: "recipe" }),
	assembler: module("hammer", "standard", { configuration: "recipe" }),
	botPlant: module("bot", "standard", { configuration: "recipe-preview" }),
	splitter: module("split", "compact", { rotatable: true }),
	merger: module("merge", "compact", { rotatable: true }),
	joint: module("cable", "joint", { pauseable: false }),
	road: module("road", "road", { configuration: "road" }),
	powerSplitter: module("zap", "compact"),
	filter: module("filter", "compact", { configuration: "filter" }),
	inventory: module("inventory"),
	woodenChest: module("cart", "chest"),
	storage: module("storage"),
	charcoalGenerator: module("zap"),
	treePlanter: module("sprout"),
	researchCenter: module("flask", "research", {
		configuration: "research",
		pauseable: false
	}),
	"monster-camp": module("goblin-camp", "camp", worldControls),
	goblinTribute: module("package", "standard", {
		...worldControls,
		configuration: "tribute"
	}),
	"big-hole": module("hole", "hole", worldControls),
	chest: module("cart", "chest"),
	generator: module("zap"),
	"tree-planter": module("sprout"),
	"research-center": module("flask", "research", {
		configuration: "research",
		pauseable: false
	})
};
for (const kind of Object.keys(NODE_MODULES)) {
	if (NODE_DEFINITIONS[kind].category !== "Logistics") continue;
	NODE_MODULES[kind].controls.pauseable = false;
	if (getNodeCapabilities(kind).passThrough) NODE_MODULES[kind].controls.rotatable = true;
}
var configurableKiln = {
	...NODE_MODULES.kiln,
	controls: {
		...NODE_MODULES.kiln.controls,
		configuration: "recipe"
	}
};
var getNodeModule = (kind, node) => {
	const base = kind === "kiln" && modNode(kind)?.recipeIds ? configurableKiln : NODE_MODULES[modNodeTemplate(kind)];
	return node?.landmark ? {
		...base,
		controls: {
			...base.controls,
			deletable: false,
			configuration: node.landmark === "unknown" ? void 0 : base.controls.configuration
		}
	} : base;
};
function isPlayerMovableNode(kind, state, node) {
	if (node?.landmark) return Boolean(state?.research.completed.includes("resourceRelocation"));
	if (node?.guardedCampId) return Boolean(state?.research.completed.includes("campRelocation"));
	if (getNodeModule(kind).controls.movable) return true;
	const completed = state?.research.completed ?? [];
	if (kind === "lake") return completed.includes("lakeRelocation");
	if (kind === "monster-camp" || kind === "goblinTribute") return completed.includes("campRelocation");
	if ([
		"forest",
		"deposit",
		"iron",
		"copper",
		"mythril",
		"stoneDeposit"
	].includes(kind)) return completed.includes("resourceRelocation") && (!node?.golemMineral || Boolean(node.defeated || node.infiniteResource));
	return false;
}
//#endregion
//#region src/domain/nodeGeometry.ts
var RESOURCE_NODE_SIZE = {
	w: 320,
	h: 256
};
/** Clear the full-suppression outline; growth to 20% reaches the card again. */
function guardedDepositPosition(camp, deposit) {
	const outline = organicPolygon({
		...camp,
		campStrength: 10
	}, 15);
	const right = Math.max(...outline.filter((_, index) => index % 2 === 0));
	return {
		x: camp.x + right + 12 + getNodeSize(deposit).w / 2,
		y: camp.y
	};
}
var INFINITE_RESERVE_SIZE = {
	w: RESOURCE_NODE_SIZE.w * 2,
	h: RESOURCE_NODE_SIZE.h * 2
};
var GOLEM_NODE_SIZE = {
	w: 512,
	h: 768
};
var WOODEN_CHEST_SIZE = {
	w: 128,
	h: 128
};
var RESEARCH_CENTER_SIZE = {
	w: 320,
	h: 320
};
function isResourceNode(node) {
	return getNodeModule(node.kind).appearance.shape === "resource";
}
function isOrganicNode(node) {
	return [
		"lake",
		"hole",
		"camp",
		"corner-camp",
		"golem"
	].includes(getNodeModule(node.kind).appearance.shape);
}
function isCompactNode(node) {
	return [
		"joint",
		"compact",
		"road"
	].includes(getNodeModule(node.kind).appearance.shape);
}
var gridSize = (size) => ({
	w: Math.max(64, Math.round(size.w / 64) * 64),
	h: Math.max(64, Math.round(size.h / 64) * 64)
});
function getNodeSize(node) {
	if (node.kind === "cornerChallenge" && node.cornerCampQuadrant && node.obstructionWidth && node.obstructionHeight) return {
		w: node.obstructionWidth,
		h: node.obstructionHeight
	};
	const size = getBaseNodeSize(node);
	const scale = modNode(node.kind)?.obstructionScale ?? 1;
	return scale === 1 ? size : {
		w: size.w * scale,
		h: size.h * scale
	};
}
function getBaseNodeSize(node) {
	if (node.kind === "cornerChallenge" && node.cornerType === "alpha") return {
		w: 512,
		h: 640
	};
	const shape = getNodeModule(node.kind).appearance.shape;
	if (shape === "resource") return node.infiniteResource ? INFINITE_RESERVE_SIZE : RESOURCE_NODE_SIZE;
	if (shape === "golem") return GOLEM_NODE_SIZE;
	if (shape === "lake") return gridSize({
		w: node.obstructionWidth ?? 350,
		h: node.obstructionHeight ?? 245
	});
	if (shape === "hole") {
		const radius = node.obstructionRadius;
		return gridSize(radius ? {
			w: radius * 2,
			h: radius * 2
		} : {
			w: 210,
			h: 190
		});
	}
	if (shape === "camp") {
		if (node.obstructionMaxRadius) {
			const diameter = node.obstructionMaxRadius * 2 * Math.sqrt(Math.max(.1, (node.campStrength ?? 25) / 100));
			return gridSize({
				w: diameter,
				h: diameter
			});
		}
		const scale = .55 + Math.max(10, node.campStrength ?? 25) / 100;
		return gridSize({
			w: 260 * scale,
			h: 220 * scale
		});
	}
	if (shape === "joint") return {
		w: 64,
		h: 64
	};
	if (shape === "compact") return node.kind === "powerSplitter" ? {
		w: 64,
		h: 64
	} : {
		w: 64,
		h: 64
	};
	if (shape === "road") return {
		w: 128,
		h: 128
	};
	if (shape === "chest") return WOODEN_CHEST_SIZE;
	if (shape === "research") return RESEARCH_CENTER_SIZE;
	const definition = NODE_DEFINITIONS[node.kind];
	return gridSize({
		w: 256,
		h: 171 + Math.max(definition.input.length, definition.output.length, 1) * 30
	});
}
function rotate(point, turns) {
	let result = point;
	for (let index = 0; index < (turns % 4 + 4) % 4; index++) result = {
		x: -result.y,
		y: result.x
	};
	return result;
}
function visualPortSlot(index, count, order) {
	if (!order || order.length !== count || new Set(order).size !== count || order.some((slot) => slot < 0 || slot >= count)) return index;
	return order[index] ?? index;
}
function cornerCampInward(quadrant) {
	return {
		x: quadrant.endsWith("west") ? 1 : -1,
		y: quadrant.startsWith("north") ? 1 : -1
	};
}
function getPortAnchor(node, direction, index) {
	const size = getNodeSize(node);
	if (node.kind === "cornerChallenge" && node.cornerCampQuadrant && direction === "input") {
		const count = getEffectiveNodeInputFamilies(node, []).length;
		const spacing = Math.min(192, size.h / 5);
		return {
			x: cornerCampInward(node.cornerCampQuadrant).x * size.w / 2,
			y: (index - (count - 1) / 2) * spacing
		};
	}
	if (node.infiniteResource && direction === "output") return index % 4 === 0 ? {
		x: 0,
		y: -size.h / 2
	} : index % 4 === 1 ? {
		x: size.w / 2,
		y: 0
	} : index % 4 === 2 ? {
		x: 0,
		y: size.h / 2
	} : {
		x: -size.w / 2,
		y: 0
	};
	if (node.kind === "lake") {
		const polygon = organicPolygon(node, 18);
		const ray = [
			{
				x: 0,
				y: -1
			},
			{
				x: 1,
				y: 0
			},
			{
				x: 0,
				y: 1
			},
			{
				x: -1,
				y: 0
			}
		][index % 4];
		const cross = (a, b) => a.x * b.y - a.y * b.x;
		for (let i = 0; i < polygon.length; i += 2) {
			const a = {
				x: polygon[i],
				y: polygon[i + 1]
			};
			const b = {
				x: polygon[(i + 2) % polygon.length],
				y: polygon[(i + 3) % polygon.length]
			};
			const edge = {
				x: b.x - a.x,
				y: b.y - a.y
			};
			const denominator = cross(ray, edge);
			if (Math.abs(denominator) < 1e-8) continue;
			const distance = cross(a, edge) / denominator;
			const along = cross(a, ray) / denominator;
			if (distance > 0 && along >= -1e-8 && along <= 1 + 1e-8) return {
				x: ray.x * distance,
				y: ray.y * distance
			};
		}
	}
	if (node.kind === "road" || node.kind === "fluidRoad") {
		const side = node.roadFacing ?? (direction === "input" ? "west" : "east");
		return side === "north" ? {
			x: 0,
			y: -size.h / 2
		} : side === "south" ? {
			x: 0,
			y: size.h / 2
		} : {
			x: side === "west" ? -size.w / 2 : size.w / 2,
			y: 0
		};
	}
	if (node.kind === "big-hole" || node.kind === "monster-camp" || node.kind === "resourceGolem") return {
		x: 0,
		y: 0
	};
	if (node.kind === "joint") return {
		x: 0,
		y: 0
	};
	if (node.kind === "powerSplitter") {
		if (direction === "input") return rotate({
			x: -size.w / 2,
			y: 0
		}, Math.round(node.rotation / 90));
		return rotate(index === 0 ? {
			x: 0,
			y: -size.h / 2
		} : index === 1 ? {
			x: size.w / 2,
			y: 0
		} : {
			x: 0,
			y: size.h / 2
		}, Math.round(node.rotation / 90));
	}
	const production = isProductionMachine(node);
	const inputCount = production ? getEffectiveNodeInputFamilies(node, []).length : NODE_DEFINITIONS[node.kind].input.length;
	const outputCount = production ? getEffectiveNodeOutputFamilies(node).length : NODE_DEFINITIONS[node.kind].output.length;
	const count = Math.max(1, direction === "input" ? inputCount : outputCount);
	let point;
	if (node.kind === "splitter" || node.kind === "merger") {
		const y = (node.kind === "splitter" ? direction === "input" : direction === "output") ? 0 : size.h * (index === 0 ? -1 / 6 : 1 / 6);
		point = {
			x: direction === "input" ? -size.w / 2 : size.w / 2,
			y
		};
		return rotate(point, Math.round(node.rotation / 90));
	}
	const top = isResourceNode(node) ? -size.h / 2 + 103 : -size.h / 2 + (isCompactNode(node) ? 30 : 86);
	const row = production ? Math.min(42, (size.h - 142) / Math.max(1, Math.max(inputCount, outputCount) - 1)) : isResourceNode(node) ? 36 : isCompactNode(node) ? 20 : 30;
	const slot = visualPortSlot(index, count, direction === "input" ? node.inputPortOrder : node.outputPortOrder);
	const maximumOutputOffset = Math.max(0, Math.max(inputCount, outputCount, 1) - outputCount);
	const outputOffset = direction === "output" ? Math.min(maximumOutputOffset, Math.max(0, node.outputRowOffset ?? 0)) : 0;
	const mirror = production && node.connectorsMirrored ? -1 : 1;
	const anchor = {
		x: (direction === "input" ? -size.w / 2 : size.w / 2) * mirror,
		y: top + (slot + outputOffset) * row
	};
	return NODE_DEFINITIONS[node.kind].category === "Logistics" && !isCartKind(node.kind) ? rotate(anchor, Math.round(node.rotation / 90)) : anchor;
}
function organicPolygon(node, points, scale = 1) {
	let hash = 2166136261;
	for (const character of node.id) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
	const size = getNodeSize(node);
	const output = [];
	for (let index = 0; index < points; index++) {
		hash ^= hash << 13;
		hash ^= hash >>> 17;
		hash ^= hash << 5;
		const noise = .78 + (hash >>> 0) % 1e3 / 5e3;
		const angle = Math.PI * 2 * index / points - Math.PI / 2;
		output.push(Math.cos(angle) * size.w * .5 * noise * scale, Math.sin(angle) * size.h * .5 * noise * scale);
	}
	return output;
}
//#endregion
//#region src/domain/obstructionGeometry.ts
var EPSILON = 1e-7;
var outlines = /* @__PURE__ */ new WeakMap();
/** The exact outline drawn by the renderer, in local node coordinates. */
function obstructionOutline(node) {
	if (node.kind === "cornerChallenge") {
		const { w, h } = getNodeSize(node);
		const x = w / 2, y = h / 2;
		if (!node.cornerCampQuadrant) return [
			-x,
			-y,
			x,
			-y,
			x,
			y,
			-x,
			y
		];
		const inward = cornerCampInward(node.cornerCampQuadrant);
		const trim = 56;
		const recess = 288;
		return [
			-x + trim,
			-y,
			x - trim,
			-y,
			x,
			-y + trim,
			x,
			y - recess,
			x - recess,
			y,
			-x + trim,
			y,
			-x,
			y - trim,
			-x,
			-y + trim
		].map((value, index) => value * (index % 2 === 0 ? inward.x : inward.y));
	}
	if (node.kind === "resourceGolem") {
		const { w, h } = getNodeSize(node);
		return [
			-.14,
			-.5,
			.14,
			-.5,
			.14,
			-.34,
			.36,
			-.3,
			.5,
			.08,
			.32,
			.14,
			.24,
			-.04,
			.22,
			.16,
			.29,
			.5,
			.05,
			.5,
			0,
			.24,
			-.05,
			.5,
			-.29,
			.5,
			-.22,
			.16,
			-.24,
			-.04,
			-.32,
			.14,
			-.5,
			.08,
			-.36,
			-.3,
			-.14,
			-.34
		].map((value, index) => value * (index % 2 === 0 ? w : h));
	}
	return organicPolygon(node, node.kind === "lake" ? 18 : node.kind === "monster-camp" ? 15 : 11);
}
function footprint(node) {
	const size = getNodeSize(node);
	const key = `${node.id}:${node.kind}:${size.w}:${size.h}:${node.cornerCampQuadrant ?? ""}`;
	const cached = outlines.get(node);
	if (cached?.key === key) return cached;
	const raw = isOrganicNode(node) ? obstructionOutline(node) : [
		-size.w / 2,
		-size.h / 2,
		size.w / 2,
		-size.h / 2,
		size.w / 2,
		size.h / 2,
		-size.w / 2,
		size.h / 2
	];
	const points = Array.from({ length: raw.length / 2 }, (_, index) => ({
		x: raw[index * 2],
		y: raw[index * 2 + 1]
	}));
	const result = {
		key,
		points,
		bounds: {
			left: Math.min(...points.map((p) => p.x)),
			right: Math.max(...points.map((p) => p.x)),
			top: Math.min(...points.map((p) => p.y)),
			bottom: Math.max(...points.map((p) => p.y))
		}
	};
	outlines.set(node, result);
	return result;
}
function translatedBounds(node) {
	const bounds = footprint(node).bounds;
	return {
		left: bounds.left + node.x,
		right: bounds.right + node.x,
		top: bounds.top + node.y,
		bottom: bounds.bottom + node.y
	};
}
var separate = (a, b, gap) => a.right + gap < b.left || b.right + gap < a.left || a.bottom + gap < b.top || b.bottom + gap < a.top;
var cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
var onSegment = (p, a, b) => Math.abs(cross(a, b, p)) <= EPSILON && p.x >= Math.min(a.x, b.x) - EPSILON && p.x <= Math.max(a.x, b.x) + EPSILON && p.y >= Math.min(a.y, b.y) - EPSILON && p.y <= Math.max(a.y, b.y) + EPSILON;
function segmentsIntersect(a, b, c, d) {
	const abC = cross(a, b, c), abD = cross(a, b, d), cdA = cross(c, d, a), cdB = cross(c, d, b);
	if ((abC > EPSILON && abD < -1e-7 || abC < -1e-7 && abD > EPSILON) && (cdA > EPSILON && cdB < -1e-7 || cdA < -1e-7 && cdB > EPSILON)) return true;
	return onSegment(c, a, b) || onSegment(d, a, b) || onSegment(a, c, d) || onSegment(b, c, d);
}
function pointInPolygon(point, polygon) {
	let inside = false;
	for (let index = 0; index < polygon.length; index++) {
		const a = polygon[index], b = polygon[(index + 1) % polygon.length];
		if (onSegment(point, a, b)) return true;
		if (a.y > point.y !== b.y > point.y && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
	}
	return inside;
}
function pointSegmentDistanceSquared(p, a, b) {
	const dx = b.x - a.x, dy = b.y - a.y;
	const length = dx * dx + dy * dy;
	const t = length ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length)) : 0;
	return (p.x - a.x - t * dx) ** 2 + (p.y - a.y - t * dy) ** 2;
}
/** Polygon intersections plus the caller's explicit placement clearance. */
function footprintsOverlap(first, second, clearance = 0) {
	if (separate(translatedBounds(first), translatedBounds(second), clearance)) return false;
	const a = footprint(first).points.map((p) => ({
		x: p.x + first.x,
		y: p.y + first.y
	}));
	const b = footprint(second).points.map((p) => ({
		x: p.x + second.x,
		y: p.y + second.y
	}));
	if (pointInPolygon(a[0], b) || pointInPolygon(b[0], a)) return true;
	const gapSquared = clearance * clearance;
	for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
		const a1 = a[i], a2 = a[(i + 1) % a.length], b1 = b[j], b2 = b[(j + 1) % b.length];
		if (segmentsIntersect(a1, a2, b1, b2)) return true;
		if (clearance > 0 && Math.min(pointSegmentDistanceSquared(a1, b1, b2), pointSegmentDistanceSquared(a2, b1, b2), pointSegmentDistanceSquared(b1, a1, a2), pointSegmentDistanceSquared(b2, a1, a2)) <= gapSquared) return true;
	}
	return false;
}
/** Cable tests use the visible border, without an invisible expanded ellipse. */
function segmentCrossesObstruction(start, end, obstruction) {
	if (separate({
		left: Math.min(start.x, end.x),
		right: Math.max(start.x, end.x),
		top: Math.min(start.y, end.y),
		bottom: Math.max(start.y, end.y)
	}, translatedBounds(obstruction), 0)) return false;
	const a = {
		x: start.x - obstruction.x,
		y: start.y - obstruction.y
	}, b = {
		x: end.x - obstruction.x,
		y: end.y - obstruction.y
	};
	const points = footprint(obstruction).points;
	return pointInPolygon(a, points) || pointInPolygon(b, points) || points.some((point, index) => segmentsIntersect(a, b, point, points[(index + 1) % points.length]));
}
function footprintInsideField(node, field, margin) {
	const bounds = translatedBounds(node);
	return bounds.left >= margin && bounds.right <= field.width - margin && bounds.top >= margin && bounds.bottom <= field.height - margin;
}
/** Natural resources reserve the entire maximum growth circle, not today's camp size. */
function overlapsMaximumCampRadius(resource, camp, clearance = 0) {
	const maximum = getNodeSize({
		...camp,
		campStrength: 100
	});
	const radius = Math.max(camp.obstructionMaxRadius ?? 0, maximum.w / 2, maximum.h / 2) + clearance;
	const size = getNodeSize(resource);
	const dx = Math.max(0, Math.abs(resource.x - camp.x) - size.w / 2), dy = Math.max(0, Math.abs(resource.y - camp.y) - size.h / 2);
	return dx * dx + dy * dy <= radius * radius;
}
function golemReserveFootprint(golem) {
	const reserve = { ...golem };
	defeatResourceGolem(reserve);
	return reserve;
}
function bodyClearance(first, second) {
	return NODE_DEFINITIONS[first.kind].category === "World" || NODE_DEFINITIONS[second.kind].category === "World" || isWorldObstacle(first.kind) || isWorldObstacle(second.kind) ? 12 : 0;
}
function nodesOverlap(first, second, clearance = bodyClearance(first, second)) {
	if (first.kind === "resourceGolem" && nodesOverlap(golemReserveFootprint(first), second, clearance)) return true;
	if (second.kind === "resourceGolem" && nodesOverlap(first, golemReserveFootprint(second), clearance)) return true;
	const a = getNodeSize(first);
	const b = getNodeSize(second);
	const firstOrganic = isWorldObstacle(first.kind);
	const secondOrganic = isWorldObstacle(second.kind);
	if (firstOrganic || secondOrganic) return footprintsOverlap(first, second, clearance);
	return Math.abs(first.x - second.x) < (a.w + b.w) / 2 + clearance && Math.abs(first.y - second.y) < (a.h + b.h) / 2 + clearance;
}
function nodeInsideField(node, field, margin = 12) {
	const size = getNodeSize(node);
	if (node.kind === "road" || node.kind === "fluidRoad") margin = 0;
	if (isWorldObstacle(node.kind)) return footprintInsideField(node, field, margin);
	return node.x - size.w / 2 >= margin && node.x + size.w / 2 <= field.width - margin && node.y - size.h / 2 >= margin && node.y + size.h / 2 <= field.height - margin;
}
function canPlaceNode(node, others, field, ignoredIds = /* @__PURE__ */ new Set()) {
	return nodeInsideField(node, field) && !others.some((other) => !ignoredIds.has(other.id) && other.id !== node.id && !(node.kind === "monster-camp" && other.guardedCampId === node.id) && !(other.kind === "monster-camp" && node.guardedCampId === other.id) && nodesOverlap(node, other));
}
//#endregion
//#region src/simulation/connectionRules.ts
/** Generic socket families, shared by concrete-output inference and transport validation. */
var nonItemFamilies = /* @__PURE__ */ new Set([
	"FLUID",
	"WASTE",
	"ANY",
	"RESOURCE",
	"METAL",
	"PLATE",
	"GEAR",
	"CORE",
	"ROBOT_FRAME",
	"ROBOT_WEAPON",
	"ATTACK_POWER",
	"POWER"
]);
var RESOURCE = [
	"wood",
	"iron",
	"copper",
	"mythril",
	"stone",
	"water"
];
var expandPortFamily = (family) => {
	if (family === "FLUID") return ["water", "coolant"];
	if (family === "ANY") return FILTERABLE_ITEMS;
	if (family === "WASTE") return WASTE_ITEMS;
	if (family === "RESOURCE") return [...RESOURCE, ...modReserveItems().filter((item) => !RESOURCE.includes(item))];
	if (family === "METAL") return [
		"iron",
		"copper",
		"mythril"
	];
	if (family === "PLATE") return [
		"iron-plate",
		"copper-plate",
		"mythril-plate"
	];
	if (family === "GEAR") return [
		"iron-gear",
		"copper-gear",
		"mythril-gear"
	];
	if (family === "CORE") return CORE_ITEMS$2;
	if (family === "ROBOT_FRAME") return [...BOT_FRAMES];
	if (family === "ROBOT_WEAPON") return [...BOT_GUNS];
	if (family === "ATTACK_POWER") return BOT_ITEMS;
	if (family === "POWER") return ["power"];
	return [family];
};
var portFamilyAcceptsItem = (family, item) => expandPortFamily(family).includes(item);
/** Checks the concrete item against the exact semantic input socket, independent of its visual row. */
function inputPortAcceptsItem(target, toPort, item, completedResearch = []) {
	if (target.landmark === "reclaimer" && item === "water") return false;
	if (target.kind === "recycler") {
		if (toPort === 1) return item === "water";
		return toPort === 0 && recyclerRecipeForMaterial(item, completedResearch) !== void 0;
	}
	if (isCartKind(target.kind) && isFluidItem(item)) return false;
	if (hasNodeBehavior(target.kind, "research") && toPort === 0 && modResearchAccepts(item)) return true;
	const input = getEffectiveNodeInputFamilies(target, completedResearch)[toPort];
	return Boolean(input && portFamilyAcceptsItem(input, item));
}
function roadVehicleError(source, target) {
	if (target.kind === "road" && !isCartKind(source.kind)) return "Connect a Cart, Truck, or Train directly to the sending Road.";
	if (source.kind === "road" && !isCartKind(target.kind)) return "Connect the receiving Road directly to a Cart, Truck, or Train.";
}
function portFamiliesCompatible(source, fromPort, target, toPort, completedResearch = []) {
	if (target.landmark === "tri" && (source.guardedCampId || source.infiniteResource || source.resourceItem && ![
		"wood",
		"stone",
		"iron",
		"copper"
	].includes(source.resourceItem))) return false;
	if (source.guardedCampId && source.guardedLocked !== false) return false;
	if (source.kind === "lake" && source.lakeIntakeOnly && target.kind !== "fluidLink") return false;
	if (roadVehicleError(source, target)) return false;
	const output = getEffectiveNodeOutputFamilies(source)[fromPort];
	const input = getEffectiveNodeInputFamilies(target, completedResearch)[toPort];
	if (!output || !input) return false;
	if (source.kind === "devSource") return true;
	if ((hasNodeBehavior(source.kind, "resource") || source.infiniteResource) && !hasNodeBehavior(target.kind, "extractor") && !getNodeCapabilities(target.kind).passThrough) return false;
	if (hasNodeBehavior(source.kind, "inventory") && !hasNodeBehavior(target.kind, "filter")) return false;
	if (source.kind === "stoneDeposit" && hasNodeBehavior(target.kind, "big-hole")) return false;
	if (hasNodeBehavior(source.kind, "lake") && hasNodeBehavior(target.kind, "extractor")) return false;
	if (source.kind === "goblinTribute" && target.kind === "extractor") return false;
	if (hasNodeBehavior(target.kind, "research") && toPort === 0 && expandPortFamily(output).some(modResearchAccepts)) return true;
	if (output === "POWER" || input === "POWER") return output === "POWER" && (input === "POWER" || getNodeCapabilities(target.kind).acceptsPowerRelay);
	if (output === "forest-growth" || input === "forest-growth") return output === input;
	return expandPortFamily(output).some((item) => inputPortAcceptsItem(target, toPort, item, completedResearch));
}
function isMultiConnectionPort(node, direction, _port) {
	const capabilities = getNodeCapabilities(node.kind);
	if (direction === "input") return Boolean(capabilities.multiInput);
	return Boolean(capabilities.multiOutput);
}
function resolveExactConnectionPlan(source, fromPort, target, toPort, connections, completedResearch = []) {
	if (source.kind !== "devSource" && (needsRecipeSelection(source) || needsRecipeSelection(target))) return void 0;
	if (source.id === target.id || source.disabled || target.disabled || !portFamiliesCompatible(source, fromPort, target, toPort, completedResearch)) return void 0;
	if (modNodeTemplate(target.kind) === "merger") {
		const retainedType = connections.find((connection) => connection.to === target.id && connection.item)?.item;
		const sourceItems = expandPortFamily(getEffectiveNodeOutputFamilies(source)[fromPort]);
		if (retainedType && sourceItems.length === 1 && cargoMaterial(sourceItems[0]) !== cargoMaterial(retainedType)) return void 0;
	}
	if (connections.some((connection) => connection.from === source.id && connection.to === target.id && (connection.fromPort ?? 0) === fromPort && (connection.toPort ?? 0) === toPort)) return void 0;
	const replace = connections.filter((connection) => !isMultiConnectionPort(source, "output", fromPort) && connection.from === source.id && (connection.fromPort ?? 0) === fromPort || !isMultiConnectionPort(target, "input", toPort) && connection.to === target.id && (connection.toPort ?? 0) === toPort).map((connection) => connection.id);
	const retained = connections.filter((connection) => !replace.includes(connection.id));
	const maxOutput = modNode(source.kind)?.maxOutputConnections;
	const maxInput = modNode(target.kind)?.maxInputConnections;
	if (maxOutput !== void 0 && retained.filter((c) => c.from === source.id).length >= maxOutput) return void 0;
	if (maxInput !== void 0 && retained.filter((c) => c.to === target.id).length >= maxInput) return void 0;
	return {
		fromPort,
		toPort,
		replace
	};
}
function resolveConnectionPlan(source, target, connections, completedResearch = [], acceptsPlan) {
	if (source.kind !== "devSource" && (needsRecipeSelection(source) || needsRecipeSelection(target))) return void 0;
	if (source.id === target.id || source.disabled || target.disabled) return void 0;
	const outputs = getEffectiveNodeOutputFamilies(source);
	const inputs = getEffectiveNodeInputFamilies(target, completedResearch);
	const plans = [];
	outputs.forEach((_output, fromPort) => inputs.forEach((_input, toPort) => {
		const plan = resolveExactConnectionPlan(source, fromPort, target, toPort, connections, completedResearch);
		if (plan && (!acceptsPlan || acceptsPlan(plan))) plans.push({
			...plan,
			cost: plan.replace.length
		});
	}));
	plans.sort((a, b) => a.cost - b.cost || a.fromPort - b.fromPort || a.toPort - b.toPort);
	const selected = plans[0];
	return selected ? {
		fromPort: selected.fromPort,
		toPort: selected.toPort,
		replace: selected.replace
	} : void 0;
}
var rotatedSide = (base, rotation) => {
	const sides = [
		"north",
		"east",
		"south",
		"west"
	];
	return sides[(sides.indexOf(base) + Math.round(rotation / 90)) % 4];
};
function getPortSide(node, direction, port) {
	if (node.kind === "cornerChallenge" && node.cornerCampQuadrant && direction === "input") return cornerCampInward(node.cornerCampQuadrant).x > 0 ? "east" : "west";
	if (node.infiniteResource && direction === "output") return [
		"north",
		"east",
		"south",
		"west"
	][port % 4];
	if ((node.kind === "road" || node.kind === "fluidRoad") && node.roadFacing) return node.roadFacing;
	if (node.kind === "lake") return [
		"north",
		"east",
		"south",
		"west"
	][port % 4];
	if (node.kind === "powerSplitter" && direction === "output") return rotatedSide([
		"north",
		"east",
		"south"
	][port % 3], node.rotation);
	const mirrored = isProductionMachine(node) && node.connectorsMirrored;
	const base = direction === "output" !== Boolean(mirrored) ? "east" : "west";
	return NODE_DEFINITIONS[node.kind].category === "Logistics" && !isCartKind(node.kind) ? rotatedSide(base, node.rotation) : base;
}
var vector = (side) => side === "north" ? {
	x: 0,
	y: -1
} : side === "south" ? {
	x: 0,
	y: 1
} : side === "west" ? {
	x: -1,
	y: 0
} : {
	x: 1,
	y: 0
};
function getConnectionControlPoints(start, end, sourceSide = "east", targetSide = "west") {
	const distance = Math.hypot(end.x - start.x, end.y - start.y);
	const reach = Math.max(24, Math.min(180, distance * .45));
	const source = vector(sourceSide);
	const target = vector(targetSide);
	return {
		first: {
			x: start.x + source.x * reach,
			y: start.y + source.y * reach
		},
		second: {
			x: end.x + target.x * reach,
			y: end.y + target.y * reach
		}
	};
}
function connectionBlockedByWorld(source, target, plan, nodes) {
	return Boolean(connectionObstruction(source, target, plan, nodes));
}
function connectionObstruction(source, target, plan, nodes) {
	const startAnchor = getPortAnchor(source, "output", plan.fromPort);
	const endAnchor = getPortAnchor(target, "input", plan.toPort);
	const start = {
		x: source.x + startAnchor.x,
		y: source.y + startAnchor.y
	};
	const end = {
		x: target.x + endAnchor.x,
		y: target.y + endAnchor.y
	};
	const controls = getConnectionControlPoints(start, end, getPortSide(source, "output", plan.fromPort), getPortSide(target, "input", plan.toPort));
	const obstacles = nodes.filter((node) => node.id !== source.id && node.id !== target.id && isWorldObstacle(node.kind) && !(node.kind === "monster-camp" && source.guardedCampId === node.id && source.guardedLocked === false));
	if (!obstacles.length) return void 0;
	const midpoint = (a, b) => ({
		x: (a.x + b.x) / 2,
		y: (a.y + b.y) / 2
	});
	const visit = (a, first, second, b, depth) => {
		const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
		if ((length ? Math.max(Math.abs(dx * (first.y - a.y) - dy * (first.x - a.x)), Math.abs(dx * (second.y - a.y) - dy * (second.x - a.x))) / length : Math.max(Math.hypot(first.x - a.x, first.y - a.y), Math.hypot(second.x - a.x, second.y - a.y))) <= .25 || depth >= 16) return obstacles.find((obstacle) => segmentCrossesObstruction(a, b, obstacle));
		const ab = midpoint(a, first), bc = midpoint(first, second), cd = midpoint(second, b);
		const abc = midpoint(ab, bc), bcd = midpoint(bc, cd), center = midpoint(abc, bcd);
		return visit(a, ab, abc, center, depth + 1) ?? visit(center, bcd, cd, b, depth + 1);
	};
	return visit(start, controls.first, controls.second, end, 0);
}
//#endregion
//#region src/simulation/obstructedConnections.ts
var empty$1 = /* @__PURE__ */ new Set();
var cache$1 = /* @__PURE__ */ new WeakMap();
/** Recheck only when cable geometry or an obstruction's visible outline changes. */
function obstructedConnections(sector) {
	if (!sector.nodes.some((node) => isWorldObstacle(node.kind))) return empty$1;
	const signature = JSON.stringify([sector.nodes.map((node) => [
		node.id,
		node.kind,
		node.x,
		node.y,
		getNodeSize(node),
		node.cornerCampQuadrant,
		node.rotation,
		node.recipeId,
		node.connectorsMirrored,
		node.inputPortOrder,
		node.outputPortOrder,
		node.outputRowOffset,
		node.roadFacing,
		node.roadMode,
		node.infiniteResource,
		node.guardedCampId,
		node.guardedLocked,
		node.guardedDepositId
	]), sector.connections.map((cable) => [
		cable.id,
		cable.from,
		cable.to,
		cable.fromPort,
		cable.toPort
	])]);
	const previous = cache$1.get(sector);
	if (previous?.signature === signature) return previous.blocked;
	const nodes = new Map(sector.nodes.map((node) => [node.id, node]));
	const blocked = /* @__PURE__ */ new Set();
	for (const cable of sector.connections) {
		const from = nodes.get(cable.from), to = nodes.get(cable.to);
		if (from && to && connectionBlockedByWorld(from, to, {
			fromPort: cable.fromPort ?? 0,
			toPort: cable.toPort ?? 0
		}, sector.nodes)) blocked.add(cable.id);
	}
	cache$1.set(sector, {
		signature,
		blocked
	});
	return blocked;
}
//#endregion
//#region src/simulation/endgameRuntime.ts
var CORNER_QUADRANTS = [
	"northwest",
	"northeast",
	"southeast",
	"southwest"
];
function createCornerNodes(x, y, seed, field, order = seededCornerOrder(seed), gridSize = 11) {
	const index = worldCornerIds(gridSize).indexOf(`${x},${y}`);
	if (index < 0) return [];
	const type = order[index], cx = field.width / 2, cy = field.height / 2;
	const base = {
		rotation: 0,
		input: {},
		output: {},
		progressMs: 0,
		cycleMs: 0,
		constructedAt: 0,
		constructionMs: 0,
		cornerType: type
	};
	const challenge = {
		...base,
		id: `corner-${x}-${y}`,
		kind: "cornerChallenge",
		name: CORNER_NAMES[type],
		x: cx * (x < 5 ? .5 : 1.5),
		y: cy * (y < 5 ? .5 : 1.5),
		cornerProgress: 0,
		cornerCampQuadrant: CORNER_QUADRANTS[index],
		obstructionWidth: cx - 48,
		obstructionHeight: cy - 48
	};
	return [challenge, {
		...base,
		id: `corner-tribute-${x}-${y}`,
		kind: "cornerTribute",
		name: `${CORNER_NAMES[type]} Tribute`,
		x: cx,
		y: cy,
		capacity: 10,
		tributeCampId: challenge.id,
		input: {},
		output: {}
	}];
}
/** Unvisited, unbuilt corners can follow the authored field-relative layout. */
function syncCornerLayout(sector, field, state) {
	const [campLayout, tributeLayout] = createCornerNodes(sector.x, sector.y, state.seed, field, state.endgame?.cornerOrder, worldGridSize(state));
	if (!campLayout || !tributeLayout) return;
	const oldCamp = sector.nodes.find((node) => node.kind === "cornerChallenge");
	const oldTribute = sector.nodes.find((node) => node.kind === "cornerTribute");
	if (oldCamp?.cornerCampQuadrant && oldCamp.obstructionWidth !== void 0 && oldCamp.obstructionHeight !== void 0 && oldTribute && (sector.visited || sector.id === state.activeSectorId || sector.connections.length || sector.nodes.some((node) => ![
		"cornerChallenge",
		"cornerTribute",
		"road"
	].includes(node.kind)))) return;
	const { x, y, cornerCampQuadrant, obstructionWidth, obstructionHeight } = campLayout;
	if (oldCamp?.x === x && oldCamp.y === y && oldCamp.cornerCampQuadrant === cornerCampQuadrant && oldCamp.obstructionWidth === obstructionWidth && oldCamp.obstructionHeight === obstructionHeight && oldTribute?.x === tributeLayout.x && oldTribute.y === tributeLayout.y && oldTribute.tributeCampId === oldCamp.id) return;
	const type = oldCamp?.cornerType ?? campLayout.cornerType;
	const camp = oldCamp ? {
		...oldCamp,
		x,
		y,
		cornerType: type,
		cornerCampQuadrant,
		obstructionWidth,
		obstructionHeight
	} : campLayout;
	const tribute = {
		...oldTribute ?? {
			...tributeLayout,
			name: `${CORNER_NAMES[type]} Tribute`
		},
		x: tributeLayout.x,
		y: tributeLayout.y,
		cornerType: type,
		tributeCampId: camp.id
	};
	const nodes = sector.nodes.filter((node) => node !== oldCamp && node !== oldTribute);
	nodes.push(camp, tribute);
	if (!canPlaceNode(camp, nodes, field) || !canPlaceNode(tribute, nodes, field)) return;
	const blocked = obstructedConnections({
		...sector,
		nodes
	});
	if (blocked.size) {
		const alreadyBlocked = obstructedConnections(sector);
		if ([...blocked].some((id) => !alreadyBlocked.has(id))) return;
	}
	if (oldCamp) Object.assign(oldCamp, camp);
	else sector.nodes.push(camp);
	if (oldTribute) Object.assign(oldTribute, tribute);
	else sector.nodes.push(tribute);
}
function initializeEndgame(state) {
	state.endgame ??= {
		version: 1,
		cornerOrder: seededCornerOrder(state.seed),
		pairIndex: seededPairIndex(state.seed)
	};
	state.rescue ??= { resources: [] };
	if (state.worldRulesVersion === 2) {
		for (const sector of Object.values(state.sectors)) for (const node of sector.nodes) if (node.kind === "cornerTribute" && node.cornerType) node.name = ITEM_NAMES[CORNER_ITEMS[node.cornerType]];
	}
	for (const sector of Object.values(state.sectors)) for (const node of sector.nodes) if (node.kind === "big-hole") reconcileHole(node, state);
	if ((state.produced?.["final-core"] ?? 0) > 0) state.finalCoreProduced = true;
}
var total$3 = (bag) => Object.values(bag).reduce((n, q) => n + (q ?? 0), 0);
function cornerOutput(sector, node) {
	return sector.nodes.find((n) => n.kind === "cornerTribute" && n.tributeCampId === node.id);
}
function cornerInputAllowed(sector, node) {
	const box = cornerOutput(sector, node);
	return node.cornerType === "foundry" || Boolean(box && total$3(box.output) < 10);
}
function simulateCorner(state, sector, node) {
	const type = node.cornerType;
	if (!type) return;
	const box = cornerOutput(sector, node);
	if (!box || total$3(box.output) >= 10) return;
	const item = CORNER_ITEMS[type];
	const award = () => {
		box.output[item] = (box.output[item] ?? 0) + 1;
		(state.produced ??= {})[item] = (state.produced?.[item] ?? 0) + 1;
	};
	if (type === "foundry") {
		if (!Object.entries(FOUNDRY_INPUTS).every(([i, q]) => (node.input[i] ?? 0) >= q)) return;
		for (const [i, q] of Object.entries(FOUNDRY_INPUTS)) node.input[i] = (node.input[i] ?? 0) - q;
		award();
		return;
	}
	const threshold = type === "alpha" ? 200 : type === "grove" ? GROVE_GROWTH : 1;
	node.cornerProgress ??= 0;
	const payRewards = () => {
		while (node.cornerProgress + 1e-12 >= threshold && total$3(box.output) < 10) {
			node.cornerProgress = Math.max(0, node.cornerProgress - threshold);
			award();
		}
	};
	payRewards();
	for (const input of Object.keys(node.input)) {
		const credit = type === "alpha" ? BOT_STRENGTH[input] : type === "grove" ? input === "forest-growth" ? 1 : 0 : RECLAMATION_VALUE[input];
		if (!credit) continue;
		while ((node.input[input] ?? 0) > 0 && total$3(box.output) < 10) {
			node.input[input]--;
			node.cornerProgress += credit;
			payRewards();
		}
	}
}
//#endregion
//#region src/domain/mapTerrain.ts
/** Seeded terrain distribution, shared by new worlds and the author review. */
var TERRAINS = [
	"badlands",
	"grassland",
	"desert",
	"rocky"
];
var CAP = {
	badlands: {
		forest: 0,
		mineral: .5
	},
	grassland: {
		forest: 1,
		mineral: 1
	},
	desert: {
		forest: .1,
		mineral: .5
	},
	rocky: {
		forest: .5,
		mineral: 2
	}
};
var FOREST_RATE = {
	badlands: 0,
	grassland: 1,
	desert: .1,
	rocky: 1
};
var QUADRANTS = [
	"nw",
	"ne",
	"se",
	"sw"
];
var CORNER_TERRAIN = {
	alpha: "badlands",
	grove: "grassland",
	reclamation: "desert",
	foundry: "rocky"
};
var DEFAULT_QUADRANT_WEIGHT = 1.5;
var QUADRANT_ENTRY_NAMES = {
	nw: "N1.W1",
	ne: "N1.E1",
	se: "S1.E1",
	sw: "S1.W1"
};
function quadrantPreferences(seed, order = seededCornerOrder(seed)) {
	return QUADRANTS.map((quadrant, i) => ({
		quadrant,
		encounter: order[i],
		name: CORNER_NAMES[order[i]],
		terrain: CORNER_TERRAIN[order[i]]
	}));
}
function terrainQuadrant(index, size) {
	const middle = Math.floor(size / 2), col = index % size, row = Math.floor(index / size);
	if (col === middle || row === middle) return null;
	return row < middle ? col < middle ? "nw" : "ne" : col < middle ? "sw" : "se";
}
function randomFrom(seed) {
	let state = seed >>> 0;
	return () => {
		state = Math.imul(state, 1664525) + 1013904223 >>> 0;
		return state / 4294967296;
	};
}
function terrainCounts(size = 11) {
	if (!isWorldGridSize(size)) throw new RangeError("Use a supported odd world size from 11 through 21.");
	const quarter = Math.floor(size * size / 4);
	return {
		badlands: quarter,
		grassland: quarter + 1,
		desert: quarter,
		rocky: quarter
	};
}
function fixedGrasslandIndices(size = 11) {
	terrainCounts(size);
	return [
		0,
		size - 1,
		Math.floor(size * size / 2),
		size * (size - 1),
		size * size - 1
	];
}
function terrainCoordinate(index, size = 11) {
	terrainCounts(size);
	if (!Number.isInteger(index) || index < 0 || index >= size * size) throw new RangeError("Map index is outside the world.");
	const { min } = worldGridBounds(size);
	return {
		x: min + index % size,
		y: min + Math.floor(index / size)
	};
}
function quadrantEntrySites(seed, size = 11, order = seededCornerOrder(seed)) {
	terrainCounts(size);
	const center = Math.floor(size * size / 2), indices = [
		center - size - 1,
		center - size + 1,
		center + size + 1,
		center + size - 1
	];
	return quadrantPreferences(seed, order).map((p, i) => ({
		...p,
		index: indices[i],
		...terrainCoordinate(indices[i], size),
		position: QUADRANT_ENTRY_NAMES[p.quadrant]
	}));
}
function fixedTerrainSites(seed, size = 11, includeEntries = true, order = seededCornerOrder(seed)) {
	const center = Math.floor(size * size / 2);
	const base = fixedGrasslandIndices(size).map((index) => ({
		index,
		terrain: "grassland",
		kind: index === center ? "home" : "corner",
		...terrainCoordinate(index, size)
	}));
	return includeEntries ? [...base, ...quadrantEntrySites(seed, size, order).map((site) => ({
		...site,
		kind: "quadrant-entry"
	}))] : base;
}
/** Adopted planning distribution. Independent of gameplay RNG; runtime version 1. */
function terrainWorld(seed, size = 11, quadrantWeight = DEFAULT_QUADRANT_WEIGHT, guaranteeEntries = quadrantWeight !== 1, order = seededCornerOrder(seed)) {
	const counts = terrainCounts(size);
	if (!Number.isFinite(quadrantWeight) || quadrantWeight < 1 || quadrantWeight > 2) throw new RangeError("Use a quadrant placement weight from 1 through 2.");
	const fixed = new Map(fixedTerrainSites(seed, size, guaranteeEntries, order).map((site) => [site.index, site.terrain]));
	if (quadrantWeight !== 1 || guaranteeEntries) {
		const positions = Array.from({ length: size * size }, (_, i) => i).filter((i) => !fixed.has(i));
		const placementRandom = randomFrom(seed ^ 1363298625);
		for (let i = positions.length - 1; i > 0; i--) {
			const j = Math.floor(placementRandom() * (i + 1));
			[positions[i], positions[j]] = [positions[j], positions[i]];
		}
		const remaining = { ...counts };
		for (const terrain of fixed.values()) remaining[terrain]--;
		const preferences = Object.fromEntries(quadrantPreferences(seed, order).map((p) => [p.quadrant, p.terrain]));
		const world = Array(size * size).fill("grassland");
		for (const [index, terrain] of fixed) world[index] = terrain;
		for (const index of positions) {
			const quadrant = terrainQuadrant(index, size), preferred = quadrant ? preferences[quadrant] : null;
			const weights = TERRAINS.map((t) => remaining[t] * (t === preferred ? quadrantWeight : 1));
			let draw = placementRandom() * weights.reduce((sum, w) => sum + w, 0), chosen;
			for (let i = 0; i < TERRAINS.length; i++) {
				draw -= weights[i];
				if (draw < 0) {
					chosen = TERRAINS[i];
					break;
				}
			}
			if (!chosen) chosen = [...TERRAINS].reverse().find((t) => remaining[t] > 0);
			world[index] = chosen;
			remaining[chosen]--;
		}
		return world;
	}
	const bag = TERRAINS.flatMap((kind) => Array(counts[kind] - (kind === "grassland" ? 5 : 0)).fill(kind));
	const random = randomFrom(seed ^ 1414089797);
	for (let i = bag.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[bag[i], bag[j]] = [bag[j], bag[i]];
	}
	let cursor = 0;
	return Array.from({ length: size * size }, (_, i) => fixed.has(i) ? "grassland" : bag[cursor++]);
}
//#endregion
//#region src/simulation/mapTerrain.ts
function generateMapTerrains(seed, size = 11, order = seededCornerOrder(seed)) {
	return Object.fromEntries(terrainWorld(seed, size, 1.5, true, order).map((terrain, index) => {
		const { x, y } = terrainCoordinate(index, size);
		return [`${x},${y}`, terrain];
	}));
}
function mapTerrain(state, id) {
	return state.mapTerrainVersion === 1 ? state.mapTerrains?.[id] : void 0;
}
function forestTerrainRate(state, id) {
	const terrain = mapTerrain(state, id);
	return terrain ? FOREST_RATE[terrain] : 1;
}
/** Called exactly once on newly generated reserves, after mod baseline capacities. */
function applyMapTerrain(nodes, terrain) {
	if (!terrain) return nodes;
	const isForest = (node) => node.kind === "forest" || modNode(node.kind)?.template === "forest";
	return nodes.filter((node) => terrain !== "badlands" || !isForest(node)).map((node) => {
		if (node.infiniteResource || node.kind === "lake" || node.resourceCapacity === void 0) return node;
		const forest = isForest(node);
		if (!forest && ![
			"stone",
			"copper",
			"iron",
			"mythril"
		].includes(node.resourceItem ?? "")) return node;
		const factor = CAP[terrain][forest ? "forest" : "mineral"];
		return {
			...node,
			resourceCapacity: Math.round(node.resourceCapacity * factor),
			resourceRemaining: Math.round((node.resourceRemaining ?? node.resourceCapacity) * factor)
		};
	});
}
/** Never opt a legacy save in or rebuild an opted-in layout on load. */
function normalizeMapTerrains(state) {
	if (state.mapTerrainVersion === void 0 || state.mapTerrainVersion === 0) {
		state.mapTerrainVersion = 0;
		delete state.mapTerrains;
		return;
	}
	const size = worldGridSize(state), value = state.mapTerrains;
	if (state.mapTerrainVersion !== 1 || !value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== size * size) throw Error("Invalid saved map terrain layout.");
	for (let i = 0; i < size * size; i++) {
		const { x, y } = terrainCoordinate(i, size);
		if (!TERRAINS.includes(value[`${x},${y}`])) throw Error("Invalid saved map terrain layout.");
	}
	const expected = terrainCounts(size);
	for (const terrain of TERRAINS) if (Object.values(value).filter((t) => t === terrain).length !== expected[terrain]) throw Error("Invalid saved terrain totals.");
	for (const site of fixedTerrainSites(state.seed, size, true, state.endgame?.cornerOrder)) if (value[`${site.x},${site.y}`] !== site.terrain) throw Error("Invalid saved fixed terrain site.");
}
//#endregion
//#region src/domain/borderObstructionLayout.ts
var BORDER_CROSSING_RESEARCH = {
	river: "riverBridges",
	mountain: "mountainTunnels",
	chasm: "chasmSpans"
};
var BORDER_NAMES = {
	river: "River",
	mountain: "Mountain",
	chasm: "Chasm"
};
var BORDER_CORE_TIERS = {
	river: "Hydro",
	mountain: "Shiny",
	chasm: "Complex"
};
var borderKey = (a, b) => [a, b].sort().join(":");
function borderSide(from, to) {
	const [x, y] = from.split(",").map(Number), [ox, oy] = to.split(",").map(Number);
	return ox > x ? "east" : ox < x ? "west" : oy > y ? "south" : "north";
}
function sectorBorderObstructions(state, id) {
	return state.borderObstructionVersion === 1 ? (state.borderObstructions ?? []).filter((edge) => edge.from === id || edge.to === id) : [];
}
function borderCrossingFailure(state, from, to) {
	const edge = sectorBorderObstructions(state, from).find((edge) => borderKey(edge.from, edge.to) === borderKey(from, to));
	return edge && !state.research.completed.includes(BORDER_CROSSING_RESEARCH[edge.kind]) ? `${BORDER_NAMES[edge.kind]} crossing requires ${BORDER_CORE_TIERS[edge.kind]} research: ${edge.kind === "river" ? "River Bridges" : edge.kind === "mountain" ? "Mountain Tunnels" : "Chasm Spans"}.` : void 0;
}
var perpendicular = {
	north: ["east", "west"],
	east: ["north", "south"],
	south: ["east", "west"],
	west: ["north", "south"]
};
function borderCornerConflict(layout, side, terrain) {
	return terrain === null ? void 0 : perpendicular[side].find((other) => layout[other] !== null);
}
function trySetBorder(layout, side, terrain) {
	const conflict = borderCornerConflict(layout, side, terrain);
	if (conflict) return {
		accepted: false,
		layout,
		conflict
	};
	return {
		accepted: true,
		layout: {
			...layout,
			[side]: terrain
		}
	};
}
var BORDER_FIELD_CROSS_SCALE = 3.75;
var MOUNTAIN_FACE_OUTLINE = [
	[-72, 65],
	[-46, 11],
	[-22, -8],
	[4, -49],
	[30, -10],
	[51, 8],
	[80, 68],
	[28, 82],
	[-20, 71]
];
function borderTerrainArtSeed(worldSeed, from, to) {
	let seed = worldSeed >>> 0;
	for (const letter of borderKey(from, to)) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619) >>> 0;
	return seed;
}
/** Irregular pockets spread across the ridge, rather than a single chain. */
function mountainFaces(artSeed = 1297044814) {
	let seed = artSeed >>> 0;
	const jitter = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
	const faces = [];
	for (let y = -48; y < 560; y += 42 + jitter() * 28) {
		const count = 2 + Math.floor(jitter() * 3);
		for (let i = 0; i < count; i++) faces.push({
			x: 302 + jitter() * 94,
			y: y + (jitter() - .5) * 58,
			width: .64 + jitter() * .48,
			height: .5 + jitter() * .6,
			lean: (jitter() - .5) * .2,
			shade: Math.floor(jitter() * 3)
		});
	}
	return faces.sort((a, b) => a.y - b.y || a.x - b.x);
}
/** Undo the horizontal band's axis swap for each peak, so every peak still points up. */
function mountainPoint(face, dx, dy, projection = {}) {
	const px = dx * .55 * face.width + dy * .75 * face.height * face.lean;
	const py = dy * .75 * face.height;
	if (!projection.horizontal) return [face.x + px, face.y + py];
	const field = projection.field ?? {
		width: 3600,
		height: 2400
	};
	const cross = projection.crossScale ?? 3.75;
	return [face.x - 64 + py * (field.height / 500) / cross, face.y + px * cross / (field.width / 500)];
}
/** Conservative visible cross-band extent, including outlines. Used by generation too. */
function borderTerrainCrossBounds(kind, artSeed, projection = {}) {
	if (kind === "river") return {
		min: 250,
		max: 433
	};
	if (kind === "chasm") return {
		min: 253,
		max: 449
	};
	let min = 260, max = 453;
	for (const face of mountainFaces(artSeed)) for (const [dx, dy] of MOUNTAIN_FACE_OUTLINE) {
		const [x] = mountainPoint(face, dx, dy, projection);
		min = Math.min(min, x - 2);
		max = Math.max(max, x + 2);
	}
	return {
		min,
		max
	};
}
//#endregion
//#region src/simulation/borderTerrainClearance.ts
/** Generation and unvisited redistribution reserve future obstruction bodies too.
* Own guarded deposits retain the explicit settlement overlap exemption.
*/
function canPlaceGeneratedNode(node, others, field, insets) {
	const fullGrowth = (entry) => entry.kind === "monster-camp" ? {
		...entry,
		campStrength: 100
	} : entry;
	return clearsBorderTerrain(node, field, insets) && canPlaceNode(fullGrowth(node), others.map(fullGrowth), field);
}
/** Reserve the visible half-band plus a gap. Future expansion can enlarge upright peaks. */
function borderTerrainInsets(state, sectorId, largestField) {
	const insets = {
		north: 0,
		east: 0,
		south: 0,
		west: 0
	};
	for (const edge of sectorBorderObstructions(state, sectorId)) {
		const side = borderSide(sectorId, edge.from === sectorId ? edge.to : edge.from);
		const bounds = borderTerrainCrossBounds(edge.kind, borderTerrainArtSeed(state.seed, edge.from, edge.to), {
			horizontal: side === "north" || side === "south",
			field: largestField
		});
		const extent = side === "west" || side === "north" ? bounds.max - 350 : 350 - bounds.min;
		insets[side] = Math.max(0, extent) * BORDER_FIELD_CROSS_SCALE + 32;
	}
	return insets;
}
/** Conservative body bounds, including future settlement growth and defeated Golem reserves. */
function clearsBorderTerrain(node, field, insets) {
	if (!insets) return true;
	const size = getNodeSize(node.kind === "monster-camp" ? {
		...node,
		campStrength: 100
	} : node);
	const reserve = { ...node };
	if (node.kind === "resourceGolem") defeatResourceGolem(reserve);
	const futureSize = node.kind === "resourceGolem" ? getNodeSize(reserve) : size;
	const w = Math.max(size.w, futureSize.w), h = Math.max(size.h, futureSize.h);
	return (!insets.west || node.x - w / 2 >= insets.west) && (!insets.east || node.x + w / 2 <= field.width - insets.east) && (!insets.north || node.y - h / 2 >= insets.north) && (!insets.south || node.y + h / 2 <= field.height - insets.south);
}
//#endregion
//#region src/content/lizardSettlements.ts
var LIZARD_SETTLEMENTS = {
	camp: {
		name: "Dwarven Camp",
		research: "Sealed Robotics",
		maxRadius: 600,
		attackRequirement: 6,
		tributePerCycle: 1
	},
	village: {
		name: "Dwarven Village",
		research: "Heavy Robotics",
		maxRadius: 600,
		attackRequirement: 16,
		tributePerCycle: 5
	},
	kingdom: {
		name: "Dwarven Kingdom",
		research: "Heavy Robotics",
		maxRadius: 600,
		attackRequirement: 32,
		tributePerCycle: 12
	}
};
function settlementSpec(settlement, mapTier) {
	const definition = LIZARD_SETTLEMENTS[settlement];
	return {
		settlement,
		...definition,
		mapTier,
		capacity: Math.max(100, definition.tributePerCycle * 24)
	};
}
function getLizardSettlementForMapTier(tier) {
	const mapTier = Math.max(4, Math.min(9, Math.floor(tier)));
	return settlementSpec(mapTier >= 8 ? "kingdom" : mapTier >= 6 ? "village" : "camp", mapTier);
}
function getDwarvenSettlement(node) {
	const settlement = node.lizardSettlement;
	if (!settlement) return getLizardSettlementForMapTier(node.settlementMapTier ?? 4);
	return settlementSpec(settlement, node.settlementMapTier ?? {
		camp: 4,
		village: 6,
		kingdom: 8
	}[settlement]);
}
//#endregion
//#region src/content/goblinSettlements.ts
var GOBLIN_CHECK_INTERVAL_MS = 6e4;
var GOBLIN_SETTLEMENTS = {
	camp: {
		name: "Goblin Camp",
		research: "Suppression Bot",
		maxRadius: 600,
		attackRequirement: 3,
		tributePerCycle: 6
	},
	village: {
		name: "Goblin Village",
		research: "Sealed Robotics",
		maxRadius: 600,
		attackRequirement: 9,
		tributePerCycle: 18
	},
	kingdom: {
		name: "Goblin Kingdom",
		research: "Heavy Robotics",
		maxRadius: 600,
		attackRequirement: 16,
		tributePerCycle: 36
	}
};
/** Both families retain the established Monster Camp simulation and save kind. */
var getMonsterSettlementDefinition = (node) => node.lizardSettlement ? getDwarvenSettlement(node) : GOBLIN_SETTLEMENTS[node.goblinSettlement ?? "camp"];
function getGoblinSettlementForMapTier(tier) {
	const mapTier = Math.max(1, Math.min(9, Math.floor(tier)));
	const settlement = mapTier >= 7 ? "kingdom" : mapTier >= 4 ? "village" : "camp";
	return {
		settlement,
		...GOBLIN_SETTLEMENTS[settlement]
	};
}
var getGoblinAttackRequirement = (node) => node.attackRequirement ?? Math.max(1, Math.ceil((node.campStrength ?? 25) / 10));
//#endregion
//#region src/simulation/roadPlacement.ts
var EDGE_INSET = 67.5;
var oppositeFacing = {
	north: "south",
	south: "north",
	east: "west",
	west: "east"
};
function facingAwayFromNeighbor(sector, neighbor) {
	const x = neighbor.x - sector.x, y = neighbor.y - sector.y;
	if (Math.abs(x) + Math.abs(y) !== 1) return;
	return x < 0 ? "east" : x > 0 ? "west" : y < 0 ? "south" : "north";
}
function pairedRoadPositions(point, facing, field) {
	const sideBySide = facing === "east" || facing === "west";
	const length = sideBySide ? field.height : field.width;
	const parallel = Math.max(EDGE_INSET, Math.min(length - EDGE_INSET, sideBySide ? point.y : point.x));
	const endpoint = (roadFacing) => ({
		x: sideBySide ? roadFacing === "east" ? EDGE_INSET : field.width - EDGE_INSET : parallel,
		y: sideBySide ? parallel : roadFacing === "south" ? EDGE_INSET : field.height - EDGE_INSET,
		roadFacing
	});
	return {
		local: endpoint(facing),
		remote: endpoint(oppositeFacing[facing])
	};
}
/** Shared final pair geometry for moves, expansion and natural spawn reservations. */
function roadPairLayoutForField(state, sector, node, point, field) {
	const neighbor = node.pairedSectorId ? state.sectors[node.pairedSectorId] : void 0;
	if (!neighbor?.unlocked) return;
	const pair = neighbor.nodes.find((candidate) => candidate.id === node.pairedRoadId && hasNodeBehavior(candidate.kind, "road"));
	const localFacing = facingAwayFromNeighbor(sector, neighbor);
	if (!pair || !localFacing || pair.pairedRoadId && pair.pairedRoadId !== node.id || pair.pairedSectorId && pair.pairedSectorId !== sector.id) return;
	const { local, remote } = pairedRoadPositions(point, localFacing, field);
	return {
		node: {
			...node,
			...local
		},
		road: {
			sector: neighbor,
			endpoint: {
				...pair,
				...remote
			},
			localFacing
		},
		pair
	};
}
//#endregion
//#region src/simulation/unvisitedMapExpansion.ts
/** Rebase the old field into the center of the new positive-coordinate field.
* Built layouts move as one rigid coordinate frame, so only border Roads and
* their incident cable curves change relative to the factory or its camera.
*/
function expandMapsAroundCenter(state, before, after) {
	if (before.width <= 0 || before.height <= 0 || after.width < before.width || after.height < before.height || after.width === before.width && after.height === before.height) return [];
	const redistributed = new Set(redistributeUnvisitedMaps(state, before, after));
	const dx = (after.width - before.width) / 2, dy = (after.height - before.height) / 2;
	const translate = (node) => {
		node.x += dx;
		node.y += dy;
	};
	for (const sector of Object.values(state.sectors)) {
		for (const node of sector.nodes) if (!redistributed.has(sector.id) || hasNodeBehavior(node.kind, "road")) translate(node);
		if (!redistributed.has(sector.id)) for (const patch of sector.filledHoles ?? []) translate(patch);
		for (const archive of [sector.deferredPower, sector.retiredMythril]) for (const node of archive?.nodes ?? []) translate(node);
		sector.camera.x -= dx * sector.camera.zoom;
		sector.camera.y -= dy * sector.camera.zoom;
	}
	return [...redistributed];
}
/** Keep generated groups intact while spreading their centers across a larger field. */
function redistributeUnvisitedMaps(state, before, after) {
	const changed = [];
	if (before.width <= 0 || before.height <= 0 || after.width < before.width || after.height < before.height || after.width === before.width && after.height === before.height) return changed;
	const sx = after.width / before.width, sy = after.height / before.height;
	for (const sector of Object.values(state.sectors)) {
		if (sector.id === "5,5" || sector.id === state.activeSectorId || sector.visited || sector.connections.length) continue;
		if (sector.nodes.some((node) => node.kind === "cornerChallenge")) continue;
		const byId = new Map(sector.nodes.map((node) => [node.id, node]));
		const natural = (node) => isResourceBehavior(node.kind) || isWorldObstacle(node.kind) || node.kind === "resourceGolem" || node.kind === "sortingStation" || node.kind === "abandonedFabricator" || Boolean(node.tributeCampId && byId.has(node.tributeCampId));
		if (sector.nodes.some((node) => !natural(node) && !hasNodeBehavior(node.kind, "road"))) continue;
		const proposals = sector.nodes.filter((node) => natural(node) && !["cornerChallenge", "cornerTribute"].includes(node.kind)).map((node) => {
			const owner = byId.get(node.guardedCampId ?? node.tributeCampId ?? "") ?? node;
			return {
				...node,
				x: node.x + owner.x * (sx - 1),
				y: node.y + owner.y * (sy - 1)
			};
		});
		if (!proposals.length) continue;
		const insets = borderTerrainInsets(state, sector.id, after);
		const roads = sector.nodes.filter((node) => hasNodeBehavior(node.kind, "road")).map((node) => {
			const point = {
				...node,
				x: node.x + (after.width - before.width) / 2,
				y: node.y + (after.height - before.height) / 2
			};
			return roadPairLayoutForField(state, sector, node, point, after)?.node ?? point;
		});
		const placements = [...proposals, ...roads];
		if (proposals.some((node) => !canPlaceGeneratedNode(node, placements, after, insets))) continue;
		for (const node of proposals) {
			const original = byId.get(node.id);
			original.x = node.x;
			original.y = node.y;
		}
		for (const patch of sector.filledHoles ?? []) {
			patch.x *= sx;
			patch.y *= sy;
		}
		changed.push(sector.id);
	}
	return changed;
}
//#endregion
//#region src/simulation/modLandmarkPlacement.ts
/** Applying a world-spawn mod still generates its natural contents normally. */
function addLandmarkToModSector(state, sector, original, field) {
	const node = structuredClone(original);
	node.x += (field.width - 3600) / 2;
	node.y += (field.height - 2400) / 2;
	const insets = borderTerrainInsets(state, sector.id, field);
	const valid = () => canPlaceGeneratedNode(node, sector.nodes, field, insets);
	let source;
	if (node.landmark === "tri") {
		const eligible = sector.nodes.filter((n) => n.resourceItem && [
			"wood",
			"stone",
			"iron",
			"copper"
		].includes(n.resourceItem) && !n.guardedCampId && !n.infiniteResource && n.kind !== "lake");
		for (const reserve of eligible) {
			for (const [dx, dy] of [
				[360, 0],
				[-360, 0],
				[0, 360],
				[0, -360]
			]) {
				node.x = reserve.x + dx;
				node.y = reserve.y + dy;
				if (valid() && !connectionBlockedByWorld(reserve, node, {
					fromPort: 0,
					toPort: 0
				}, sector.nodes)) {
					source = reserve;
					break;
				}
			}
			if (source) break;
		}
	}
	if (!source && !valid()) {
		let fit = false;
		search: for (let y = 220; y < field.height - 220; y += 96) for (let x = 240; x < field.width - 240; x += 96) {
			node.x = x;
			node.y = y;
			if (valid()) {
				fit = true;
				break search;
			}
		}
		if (!fit) throw new Error(`No clear landmark position in modded sector ${sector.id}`);
	}
	sector.nodes.push(node);
	if (source) {
		node.resourceItem = source.resourceItem;
		sector.connections.push({
			id: `landmark-source-${sector.id}`,
			from: source.id,
			to: node.id,
			fromPort: 0,
			toPort: 0,
			item: source.resourceItem,
			createdAt: 0
		});
	}
}
//#endregion
//#region src/simulation/worldGeneration.ts
var BASE_MAX_RESOURCE_TIER = 10;
var BASE_RESOURCE_CAPACITY = 1e3;
var RESOURCE_CAPACITY_PER_TIER = 500;
var MAP_OBSTRUCTION_MARGIN = 72;
var MAX_GENERATED_BIG_HOLE_COUNT = 5;
var BIG_HOLE_RADIUS = 38;
var BIG_HOLE_MAX_RADIUS_MULTIPLIER = 1.25;
var BIG_HOLE_CENTER_SPACING = 1.7;
var BIG_HOLE_MIN_STONE = 20;
var BIG_HOLE_TIER_ONE_MAX_STONE = 500;
var id = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
function rng(seed) {
	let n = seed >>> 0;
	return () => {
		n += 1831565813;
		let t = n;
		t = Math.imul(t ^ t >>> 15, t | 1);
		t ^= t + Math.imul(t ^ t >>> 7, t | 61);
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
var sectorId = (x, y) => `${x},${y}`;
var sectorDistance = (x, y) => Math.abs(x - 5) + Math.abs(y - 5);
/** Original-game maximum reserve rule: 1,000 base plus 500 for each map tier. */
var getMapNodeMaximumResourceCapacity = (x, y) => Math.round((BASE_RESOURCE_CAPACITY + Math.min(BASE_MAX_RESOURCE_TIER, sectorDistance(x, y)) * RESOURCE_CAPACITY_PER_TIER) * modRule("mapResourceMultiplier"));
/** The four corner sectors have no ordinary reserves. */
var getMapNodeResourceCapacity = (x, y, gridSize = 11) => sectorDistance(x, y) >= gridSize - 1 ? 0 : getMapNodeMaximumResourceCapacity(x, y);
/** Mythril comes from Dwarven Tribute and the approved Golem reserve only. */
var getMythrilSpawnChance = (_tier) => 0;
var BASE_WORLD_SIZE = {
	width: 3600,
	height: 2400
};
var SOURCE_RESOURCE_NODE_SIZE = {
	width: 310,
	height: 242
};
var SOURCE_EXTRACTOR_NODE_SIZE = {
	width: 258,
	height: 201
};
var SOURCE_STARTING_RESOURCE_X = 96 + SOURCE_RESOURCE_NODE_SIZE.width / 2;
var SOURCE_STARTING_RESOURCE_STEP = (SOURCE_RESOURCE_NODE_SIZE.height + 12) * 2;
var sourceNodeCenter = (x, y, size) => ({
	x: x + size.width / 2,
	y: y + size.height / 2
});
/**
* Fresh-home layout from the source game. Its saved positions are top-left
* coordinates; this engine stores centers, so conversion happens here once.
*/
var SOURCE_HOME_LAYOUT = [
	{
		id: "forest",
		kind: "forest",
		name: "Forest",
		...sourceNodeCenter(SOURCE_STARTING_RESOURCE_X, 120 + SOURCE_STARTING_RESOURCE_STEP, SOURCE_RESOURCE_NODE_SIZE),
		extra: {
			resourceItem: "wood",
			resourceRemaining: 1e3,
			resourceCapacity: 1e3,
			regenMs: 0,
			cycleMs: 5e3,
			capacity: 5
		}
	},
	{
		id: "copper",
		kind: "copper",
		name: "Copper",
		...sourceNodeCenter(SOURCE_STARTING_RESOURCE_X, 120 + SOURCE_STARTING_RESOURCE_STEP * 2, SOURCE_RESOURCE_NODE_SIZE),
		extra: {
			resourceItem: "copper",
			resourceRemaining: 1e3,
			resourceCapacity: 1e3,
			cycleMs: 5e3,
			capacity: 5
		}
	},
	{
		id: "iron",
		kind: "iron",
		name: "Iron",
		...sourceNodeCenter(SOURCE_STARTING_RESOURCE_X, 120 + SOURCE_STARTING_RESOURCE_STEP * 3, SOURCE_RESOURCE_NODE_SIZE),
		extra: {
			resourceItem: "iron",
			resourceRemaining: 1e3,
			resourceCapacity: 1e3,
			cycleMs: 5e3,
			capacity: 5
		}
	},
	{
		id: "ironExtractor",
		kind: "extractor",
		name: "Extractor",
		...sourceNodeCenter(700, 140 + SOURCE_STARTING_RESOURCE_STEP, SOURCE_EXTRACTOR_NODE_SIZE),
		extra: { cycleMs: 5e3 }
	},
	{
		id: "extractor-2",
		kind: "extractor",
		name: "Extractor",
		...sourceNodeCenter(800, 60 + SOURCE_STARTING_RESOURCE_STEP * 2, SOURCE_EXTRACTOR_NODE_SIZE),
		extra: { cycleMs: 5e3 }
	}
];
function fieldSizeForResearch(completedResearch, fieldSizeScale = 1) {
	const researchMultiplier = completedResearch.includes("areaExpansion2") ? 1.5 : completedResearch.includes("areaExpansion1") ? 1.25 : 1;
	return {
		width: Math.round(BASE_WORLD_SIZE.width * fieldSizeScale * researchMultiplier * modRule("mapWidthMultiplier")),
		height: Math.round(BASE_WORLD_SIZE.height * fieldSizeScale * researchMultiplier * modRule("mapHeightMultiplier"))
	};
}
function getWorldFieldSize(state) {
	return fieldSizeForResearch(state.research.completed, state.fieldSizeScale);
}
function normalizeWorldFieldSize(state) {
	if (typeof state.fieldSizeScale === "number" && state.fieldSizeScale >= 1 && state.fieldSizeScale <= 2) return;
	const largestTier = Object.values(state.sectors).reduce((tier, sector) => Math.max(tier, sectorDistance(sector.x, sector.y)), 0);
	state.fieldSizeScale = 1 + Math.min(10, largestTier) / 10;
}
function syncCornerLayouts(state) {
	for (const id of worldCornerIds(worldGridSize(state))) {
		const sector = state.sectors[id];
		if (sector) syncCornerLayout(sector, getWorldFieldSize(state), state);
	}
}
function node(kind, name, x, y, extra = {}) {
	const patch = modNode(kind);
	return {
		id: id(kind),
		kind,
		name,
		x,
		y,
		rotation: 0,
		input: {},
		output: {},
		progressMs: 0,
		cycleMs: 1e3,
		constructedAt: 0,
		constructionMs: 0,
		...extra,
		...patch?.name ? {
			name: patch.name,
			modBaseName: name
		} : {},
		...patch?.resourceCapacity !== void 0 && extra.resourceCapacity !== void 0 ? {
			resourceCapacity: patch.resourceCapacity,
			resourceRemaining: patch.resourceCapacity
		} : {}
	};
}
function createHomeSector(now = Date.now()) {
	return {
		id: "5,5",
		x: 5,
		y: 5,
		name: "Home Factory",
		label: "H",
		unlocked: true,
		nodes: SOURCE_HOME_LAYOUT.map((entry) => ({
			...node(entry.kind, entry.name, entry.x, entry.y, entry.extra),
			id: entry.id
		})),
		connections: [],
		camera: {
			x: 0,
			y: -190,
			zoom: .55
		},
		lastSimulatedAt: now
	};
}
function shuffled(values, random) {
	const next = [...values];
	for (let index = next.length - 1; index > 0; index--) {
		const swap = Math.floor(random() * (index + 1));
		[next[index], next[swap]] = [next[swap], next[index]];
	}
	return next;
}
function getMapNodeBigHoleAreaRatio(tier) {
	return .15 + (.35 - .15) * (Math.max(0, Math.min(9, tier) - 1) / 8);
}
function bigHoleLayouts(field, targetArea) {
	const usableWidth = field.width - 144;
	const usableHeight = field.height - 144;
	const aspect = usableWidth / usableHeight;
	return Array.from({ length: MAX_GENERATED_BIG_HOLE_COUNT }, (_, index) => {
		const count = index + 1;
		const rows = Math.max(1, Math.round(Math.sqrt(count / aspect)));
		const columns = Math.ceil(count / rows);
		return {
			count,
			rows,
			columns,
			cellWidth: usableWidth / columns,
			cellHeight: usableHeight / rows,
			radius: Math.sqrt(targetArea / (Math.PI * count))
		};
	}).filter((layout) => layout.radius * 2 <= Math.min(layout.cellWidth, layout.cellHeight));
}
function variedRadii(count, targetArea, maximumCellRadius, random) {
	const equalRadius = Math.sqrt(targetArea / (Math.PI * count));
	if (count <= 1) return [equalRadius];
	const weights = shuffled(Array.from({ length: count }, (_, index) => .75 + .5 * index / (count - 1)), random);
	const maximum = Math.min(maximumCellRadius, equalRadius * BIG_HOLE_MAX_RADIUS_MULTIPLIER);
	for (let strength = 1; strength >= .05; strength -= .05) {
		const adjusted = weights.map((weight) => 1 + (weight - 1) * strength);
		const scale = Math.sqrt(targetArea / (Math.PI * adjusted.reduce((total, weight) => total + weight * weight, 0)));
		const radii = adjusted.map((weight) => scale * weight);
		if (radii.every((radius) => radius <= maximum)) return radii;
	}
	return Array.from({ length: count }, () => equalRadius);
}
function maximumGeneratedHoleRadius(tier, field) {
	const target = field.width * field.height * getMapNodeBigHoleAreaRatio(tier);
	return Math.max(BIG_HOLE_RADIUS, ...bigHoleLayouts(field, target).map((layout) => layout.radius * (layout.count > 1 ? BIG_HOLE_MAX_RADIUS_MULTIPLIER : 1)));
}
function getBigHoleStoneRequirementForRadius(radius, tier, field) {
	const clampedTier = Math.min(9, Math.max(1, tier));
	const baseField = fieldSizeForResearch([]);
	const baseRadius = field ? radius * Math.sqrt(baseField.width * baseField.height / (field.width * field.height)) : radius;
	const tierMaximum = Math.round(BIG_HOLE_TIER_ONE_MAX_STONE + 3500 * (clampedTier - 1) / 8);
	const sizeProgress = Math.max(0, Math.min(1, (baseRadius - BIG_HOLE_RADIUS) / Math.max(1, maximumGeneratedHoleRadius(clampedTier, baseField) - BIG_HOLE_RADIUS)));
	return Math.max(1, Math.round(BIG_HOLE_MIN_STONE + (tierMaximum - BIG_HOLE_MIN_STONE) * sizeProgress));
}
function makeBigHoles(tier, field, random, newRules = false) {
	const targetArea = field.width * field.height * getMapNodeBigHoleAreaRatio(tier);
	const layouts = bigHoleLayouts(field, targetArea);
	const layout = newRules ? layouts.find((layout) => layout.count === 5) : layouts[Math.floor(random() * layouts.length)] ?? layouts.at(-1);
	if (!layout) return [];
	const radii = variedRadii(layout.count, targetArea, Math.min(layout.cellWidth, layout.cellHeight) / 2, random);
	const centers = shuffled(Array.from({ length: layout.rows * layout.columns }, (_, index) => ({
		column: index % layout.columns,
		row: Math.floor(index / layout.columns)
	})), random).slice(0, layout.count).map((cell) => ({
		x: MAP_OBSTRUCTION_MARGIN + layout.cellWidth * (cell.column + .5),
		y: MAP_OBSTRUCTION_MARGIN + layout.cellHeight * (cell.row + .5)
	}));
	for (let pass = 0; pass < 3; pass++) shuffled(centers.map((_, index) => index), random).forEach((index) => {
		const radius = radii[index];
		for (let attempt = 0; attempt < 160; attempt++) {
			const candidate = {
				x: MAP_OBSTRUCTION_MARGIN + radius + random() * Math.max(0, field.width - (MAP_OBSTRUCTION_MARGIN + radius) * 2),
				y: MAP_OBSTRUCTION_MARGIN + radius + random() * Math.max(0, field.height - (MAP_OBSTRUCTION_MARGIN + radius) * 2)
			};
			if (centers.every((center, other) => other === index || Math.hypot(candidate.x - center.x, candidate.y - center.y) >= (radius + radii[other]) * Math.max(.85, BIG_HOLE_CENTER_SPACING / 2) + 12)) {
				centers[index] = candidate;
				break;
			}
		}
	});
	const baseStone = modNode("stoneDeposit")?.resourceCapacity ?? Math.round(1500 * modRule("mapResourceMultiplier"));
	const budget = Math.round(1.1 * baseStone * (1 + 7 * (Math.max(1, Math.min(9, tier)) - 1) / 8));
	const shares = radii.map((radius) => radius * radius / radii.reduce((sum, r) => sum + r * r, 0) * budget);
	const prices = shares.map(Math.floor);
	const remainder = budget - prices.reduce((a, b) => a + b, 0);
	shares.map((_, i) => i).sort((a, b) => shares[b] - prices[b] - (shares[a] - prices[a]) || a - b).slice(0, remainder).forEach((i) => prices[i]++);
	const candidates = centers.map((center, index) => node("big-hole", "Deep Hole", center.x, center.y, {
		obstructionRadius: radii[index],
		resourceRemaining: newRules ? prices[index] : getBigHoleStoneRequirementForRadius(radii[index], tier, field),
		...newRules ? {
			holeOrigin: "generated",
			holeBaseStone: prices[index],
			holeStoneConsumed: 0
		} : {}
	}));
	if (!newRules) return candidates;
	const count = 1 + Math.floor(random() * 5);
	return shuffled(candidates, random).slice(0, count);
}
function makeLake(field, random, insets) {
	const targetArea = field.width * field.height * (.15 + random() * .1);
	let aspect = 1.25 + random() * .5;
	if (insets && Object.values(insets).some(Boolean)) {
		const w = field.width - Math.max(MAP_OBSTRUCTION_MARGIN, insets.west) - Math.max(MAP_OBSTRUCTION_MARGIN, insets.east) - 64;
		const h = field.height - Math.max(MAP_OBSTRUCTION_MARGIN, insets.north) - Math.max(MAP_OBSTRUCTION_MARGIN, insets.south) - 64;
		const minAspect = targetArea / (Math.PI * (h / 2) ** 2), maxAspect = Math.PI * (w / 2) ** 2 / targetArea;
		if (w > 0 && h > 0 && minAspect <= maxAspect) aspect = Math.max(minAspect, Math.min(maxAspect, aspect));
	}
	const halfHeight = Math.sqrt(targetArea / (Math.PI * aspect));
	const halfWidth = halfHeight * aspect;
	return node("lake", "Lake", MAP_OBSTRUCTION_MARGIN + halfWidth + random() * Math.max(0, field.width - (MAP_OBSTRUCTION_MARGIN + halfWidth) * 2), MAP_OBSTRUCTION_MARGIN + halfHeight + random() * Math.max(0, field.height - (MAP_OBSTRUCTION_MARGIN + halfHeight) * 2), {
		resourceItem: "water",
		cycleMs: 1e3,
		capacity: 5,
		obstructionWidth: halfWidth * 2,
		obstructionHeight: halfHeight * 2
	});
}
function makeCamp(tier, field, dwarven = false) {
	const settlement = dwarven ? getLizardSettlementForMapTier(tier) : getGoblinSettlementForMapTier(tier);
	return node("monster-camp", settlement.name, field.width / 2, field.height / 2, {
		...dwarven ? {
			lizardSettlement: settlement.settlement,
			settlementMapTier: tier,
			tributeItem: "mythril",
			tributeSelectionVersion: 1
		} : { goblinSettlement: settlement.settlement },
		attackRequirement: settlement.attackRequirement,
		campStrength: 25,
		cycleMs: GOBLIN_CHECK_INTERVAL_MS,
		obstructionMaxRadius: settlement.maxRadius
	});
}
var spawnRegions = {
	anywhere: [
		0,
		0,
		1,
		1
	],
	center: [
		.25,
		.25,
		.75,
		.75
	],
	northwest: [
		0,
		0,
		.5,
		.5
	],
	northeast: [
		.5,
		0,
		1,
		.5
	],
	southwest: [
		0,
		.5,
		.5,
		1
	],
	southeast: [
		.5,
		.5,
		1,
		1
	]
};
function makeModSpawn(kind, patch, tier, capacity, field, random, insets) {
	const template = patch.template ?? kind;
	if (template === "lake") return makeLake(field, random, insets);
	if (template === "monster-camp") return makeCamp(tier, field);
	if (template === "big-hole") {
		const radius = Math.min(field.width, field.height) * (.09 + random() * .05);
		return node("big-hole", "Deep Hole", 0, 0, {
			obstructionRadius: radius,
			resourceRemaining: getBigHoleStoneRequirementForRadius(radius, tier, field)
		});
	}
	const item = template === "stoneDeposit" ? "stone" : template === "forest" ? "wood" : template;
	return node(kind, template === "stoneDeposit" ? "Stone" : template === "forest" ? "Forest" : `${item[0].toUpperCase()}${item.slice(1)}`, 0, 0, {
		resourceItem: patch.resourceItem ?? item,
		resourceRemaining: capacity,
		resourceCapacity: capacity,
		cycleMs: 5e3,
		capacity: 5,
		...template === "forest" ? { regenMs: 0 } : {}
	});
}
function addModSpawns(nodes, x, y, sectorSeed, field, capacity, insets) {
	const tier = sectorDistance(x, y);
	const isReserve = (entry) => entry.resourceItem && entry.kind !== "lake";
	for (const [kind, patch] of modWorldSpawns()) {
		if (kind === "big-hole" && nodes.some((node) => node.kind === "monster-camp")) continue;
		const { minTier = 1, maxTier = WORLD_SPAWN_MAX_TIER, chance = 1, count = 1, region = "anywhere" } = patch.worldSpawn;
		if (tier < minTier || tier > maxTier) continue;
		let hash = 1313817669;
		for (const letter of kind) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
		const random = rng(sectorSeed ^ hash);
		if (random() >= chance) continue;
		const placementNodes = kind === "monster-camp" ? nodes.filter((node) => node.kind !== "big-hole") : nodes;
		const [left, top, right, bottom] = spawnRegions[region];
		for (let index = 0; index < count; index++) {
			const entry = makeModSpawn(kind, patch, tier, capacity, field, random, insets);
			entry.id = `mod-spawn-${x}-${y}-${kind}-${index}`;
			const camp = entry.kind === "monster-camp" ? {
				...entry,
				campStrength: 100
			} : void 0;
			const footprint = camp ?? entry;
			for (let attempt = 0; attempt < 128; attempt++) {
				entry.x = footprint.x = (left + random() * (right - left)) * field.width;
				entry.y = footprint.y = (top + random() * (bottom - top)) * field.height;
				if (!canPlaceGeneratedNode(footprint, placementNodes, field, insets) || placementNodes.some((other) => other.kind === "monster-camp" && overlapsMaximumCampRadius(footprint, other, 12) || camp && overlapsMaximumCampRadius(other, camp, 12) || isReserve(entry) && isReserve(other) && nodesOverlap(entry, other, 160))) continue;
				placementNodes.push(entry);
				nodes = placementNodes;
				break;
			}
		}
	}
	return nodes;
}
function mapQuadrant(x, y) {
	if (y < 5) return x <= 5 ? 0 : 1;
	if (y > 5) return x < 5 ? 3 : 2;
	return x > 5 ? 1 : 3;
}
function takeBalanced(candidates, count, totals) {
	const remaining = [...candidates];
	const chosen = [];
	while (chosen.length < count && remaining.length) {
		const index = remaining.reduce((best, cell, index) => totals[cell.quadrant] < totals[remaining[best].quadrant] ? index : best, 0);
		const [cell] = remaining.splice(index, 1);
		chosen.push(cell);
		totals[cell.quadrant]++;
	}
	return chosen;
}
function buildMapLayout(seed, golemTier, balanced, gridSize) {
	const random = rng(seed ^ 5370206);
	const campRandom = rng(seed ^ 212533342);
	const tiers = Array.from({ length: gridSize }, () => []);
	const { min, max } = worldGridBounds(gridSize);
	for (let y = min; y <= max; y++) for (let x = min; x <= max; x++) tiers[sectorDistance(x, y)].push({
		x,
		y,
		key: sectorId(x, y),
		quadrant: mapQuadrant(x, y)
	});
	const countsByTier = [
		0,
		1,
		2,
		2,
		2,
		2,
		1,
		2,
		2,
		1
	];
	shuffled(tiers[1], random);
	const tierTwo = shuffled(tiers[2], random);
	const minimumLakes = Math.ceil(tierTwo.length * .6);
	const lakeCount = tierTwo.length > minimumLakes ? minimumLakes + Math.floor(random() * (tierTwo.length - minimumLakes)) : minimumLakes;
	const guaranteedLake = sectorId(7, 5);
	const otherLakeSlots = tierTwo.length - countsByTier[2] - 1;
	const earlyLakes = tierTwo.slice(0, lakeCount).filter((cell) => cell.key !== guaranteedLake).slice(0, otherLakeSlots);
	earlyLakes.push(tierTwo.find((cell) => cell.key === guaranteedLake));
	const lakes = new Set(earlyLakes.map((cell) => cell.key));
	const camps = /* @__PURE__ */ new Set();
	const campTotals = [
		0,
		0,
		0,
		0
	];
	for (let tier = 1; tier <= 9; tier++) {
		const available = shuffled(tiers[tier].filter((cell) => !(cell.y === 5 && (cell.x === 6 || cell.x === 7))), campRandom).filter((cell) => !lakes.has(cell.key));
		(balanced ? takeBalanced(available, countsByTier[tier], campTotals) : available.slice(0, countsByTier[tier])).forEach((cell) => camps.add(cell.key));
	}
	const golemCandidates = shuffled(tiers[golemTier].filter((cell) => !camps.has(cell.key) && (!balanced || cell.x !== 5 && cell.y !== 5)), rng(seed ^ 393702));
	const golemSectors = balanced ? takeBalanced(golemCandidates, GOLEM_MINERALS.length, [
		0,
		0,
		0,
		0
	]) : golemCandidates.slice(0, GOLEM_MINERALS.length);
	const golems = new Map(golemSectors.map((cell, index) => [cell.key, GOLEM_MINERALS[index]]));
	const lizards = /* @__PURE__ */ new Set();
	const lizardRandom = rng(seed ^ 1124941);
	for (let tier = 4; tier <= 9; tier++) {
		const available = shuffled(tiers[tier].filter((cell) => !camps.has(cell.key) && !golems.has(cell.key)), lizardRandom);
		const count = tier % 2 === 0 ? 2 : 3;
		(balanced ? takeBalanced(available, count, campTotals) : available.slice(0, count)).forEach((cell) => lizards.add(cell.key));
	}
	const clear = /* @__PURE__ */ new Set([sectorId(6, 5)]);
	const reserved = /* @__PURE__ */ new Set([
		...lakes,
		...camps,
		...lizards,
		...golems.keys()
	]);
	const laterLakeChoices = [];
	for (let tier = 2; tier < gridSize - 1; tier++) {
		const ordinary = shuffled(tiers[tier].filter((cell) => !reserved.has(cell.key)), rng(seed ^ 708209 ^ tier));
		const clearCount = Math.round(ordinary.length / 4);
		ordinary.slice(0, clearCount).forEach((cell) => clear.add(cell.key));
		const candidates = ordinary.slice(clearCount);
		if (tier < 3 || !candidates.length) continue;
		const lakeRandom = rng(seed ^ 6734 ^ tier);
		if (balanced) laterLakeChoices.push({
			candidates: shuffled(candidates, lakeRandom),
			quadrantCount: new Set(candidates.map((cell) => cell.quadrant)).size
		});
		else lakes.add(candidates[Math.floor(lakeRandom() * candidates.length)].key);
	}
	const lakeTotals = [
		0,
		0,
		0,
		0
	];
	earlyLakes.forEach((cell) => lakeTotals[cell.quadrant]++);
	laterLakeChoices.sort((a, b) => a.quadrantCount - b.quadrantCount);
	for (const { candidates } of laterLakeChoices) lakes.add(takeBalanced(candidates, 1, lakeTotals)[0].key);
	return {
		lakes,
		clear,
		camps,
		lizards,
		golems
	};
}
var cachedLayout;
var cachedHoles;
function selectedHoleMaps(seed, layout, gridSize) {
	if (cachedHoles?.seed === seed && cachedHoles.layout === layout) return cachedHoles.holes;
	const random = rng(seed ^ 944590920), candidates = [];
	const { min, max } = worldGridBounds(gridSize);
	for (let y = min; y <= max; y++) for (let x = min; x <= max; x++) {
		const key = sectorId(x, y), tier = sectorDistance(x, y);
		if (!tier || tier === gridSize - 1 || layout.clear.has(key) || layout.lakes.has(key) || layout.camps.has(key) || layout.lizards.has(key) || layout.golems.has(key)) continue;
		candidates.push({
			key,
			priority: -Math.log(Math.max(Number.EPSILON, random())) / ([3, 4].includes(tier) ? 4 : 1)
		});
	}
	const quota = gridSize === 11 ? 28 : candidates.length;
	const holes = new Set(candidates.sort((a, b) => a.priority - b.priority).slice(0, quota).map((c) => c.key));
	cachedHoles = {
		seed,
		layout,
		holes
	};
	return holes;
}
function getMapLayout(seed, golemTier, balanced, gridSize) {
	if (cachedLayout?.seed !== seed || cachedLayout.golemTier !== golemTier || cachedLayout.balanced !== balanced || cachedLayout.gridSize !== gridSize) cachedLayout = {
		seed,
		golemTier,
		balanced,
		gridSize,
		layout: buildMapLayout(seed, golemTier, balanced, gridSize)
	};
	return cachedLayout.layout;
}
function getGolemPlacementTier(state) {
	return state.golemPlacementTier ?? (Object.values(state.sectors).some((sector) => sectorDistance(sector.x, sector.y) >= 5) ? 6 : 5);
}
function getEncounterLayoutVersion(state) {
	return state.encounterLayoutVersion ?? (Object.values(state.sectors).some((sector) => sectorDistance(sector.x, sector.y) > 0) ? 1 : 2);
}
function sectorForState(state, x, y) {
	const saved = !state.isTraining && worldGridSize(state) === 11 && state.landmarkVersion === 1 ? state.landmarkLayout?.find((entry) => entry.sector.id === sectorId(x, y)) : void 0;
	if (!state.sectors[sectorId(x, y)] && saved) {
		if (state.mod) {
			const sector = generateSector(x, y, state.seed, Date.now(), state.research.completed, getGolemPlacementTier(state), getEncounterLayoutVersion(state), worldGridSize(state), state.fieldSizeScale, state.worldRulesVersion ?? 1, mapTerrain(state, sectorId(x, y)), borderTerrainInsets(state, sectorId(x, y), fieldSizeForResearch(["areaExpansion2"], state.fieldSizeScale)));
			addLandmarkToModSector(state, sector, saved.sector.nodes.find((n) => n.id === saved.nodeId), getWorldFieldSize(state));
			return sector;
		}
		const sector = structuredClone(saved.sector);
		expandMapsAroundCenter({
			...state,
			sectors: { [sector.id]: sector }
		}, BASE_WORLD_SIZE, getWorldFieldSize(state));
		return sector;
	}
	return state.sectors[sectorId(x, y)] ?? generateSector(x, y, state.seed, Date.now(), state.research.completed, getGolemPlacementTier(state), getEncounterLayoutVersion(state), worldGridSize(state), state.fieldSizeScale, state.worldRulesVersion ?? 1, mapTerrain(state, sectorId(x, y)), borderTerrainInsets(state, sectorId(x, y), fieldSizeForResearch(["areaExpansion2"], state.fieldSizeScale)));
}
function generateSector(x, y, seed, now = Date.now(), completedResearch = [], golemTier = 5, encounterLayoutVersion = golemTier === 6 ? 1 : 2, gridSize = 11, fieldSizeScale = 1, rules = 1, terrain, insets) {
	const field = fieldSizeForResearch(completedResearch, fieldSizeScale);
	for (let attempt = 0; attempt < 64; attempt++) {
		const sector = tryGenerateSector(x, y, seed, now, golemTier, encounterLayoutVersion, gridSize, field, attempt, rules, insets);
		if (sector) {
			sector.nodes = applyMapTerrain(sector.nodes, terrain);
			return sector;
		}
	}
	throw new Error(`No clear terrain layout on map ${x},${y}`);
}
function tryGenerateSector(x, y, seed, now, golemTier, encounterLayoutVersion, gridSize, field, attempt, rules, insets) {
	const distance = sectorDistance(x, y);
	const isOuterCorner = distance === gridSize - 1;
	const sectorSeed = seed ^ x * 73856093 ^ y * 19349663 ^ Math.imul(attempt, 2654435769);
	const random = rng(sectorSeed);
	const capacity = getMapNodeResourceCapacity(x, y, gridSize);
	const worldNodes = [];
	const key = sectorId(x, y);
	const layout = getMapLayout(seed, golemTier, encounterLayoutVersion === 2, gridSize);
	const golemMineral = layout.golems.get(key);
	const dwarvenCamp = layout.lizards.has(key);
	const replaces = (kind) => modNode(kind)?.worldSpawn?.mode === "replace";
	const hasCamp = dwarvenCamp || layout.camps.has(key) && !replaces("monster-camp");
	if (distance > 0 && !isOuterCorner && !golemMineral) {
		if (layout.lakes.has(key)) {
			const lake = makeLake(field, random, insets);
			if (!replaces("lake")) worldNodes.push(lake);
		} else if (!hasCamp && !layout.clear.has(key) && (rules === 1 || selectedHoleMaps(seed, layout, gridSize).has(key))) {
			const holes = makeBigHoles(distance, field, random, rules === 2);
			if (!replaces("big-hole")) worldNodes.push(...holes);
		}
	}
	if (hasCamp) worldNodes.push(makeCamp(distance, field, dwarvenCamp));
	const camp = worldNodes.find((node) => node.kind === "monster-camp");
	const reward = rules === 2 && camp ? dwarvenCamp ? "mythril" : [
		"iron",
		"copper",
		"stone"
	][Math.floor(rng(seed ^ x * 73856093 ^ y * 19349663 ^ 1196769618)() * 3)] : void 0;
	if (x === 5 && y === 7) worldNodes.push(node("sortingStation", "Sorting Ruin", 300, 350));
	if (golemMineral) worldNodes.push(node("resourceGolem", `${GOLEM_NAMES[golemMineral]} Golem Camp`, field.width / 2, field.height / 2, {
		health: golemApCost({ golemMineral }),
		golemCostVersion: 3,
		golemMineral,
		golemOutputs: [golemMineral]
	}));
	const nodes = [...worldNodes, ...createCornerNodes(x, y, seed, field, void 0, gridSize)];
	if (rules === 2) {
		for (const corner of nodes) if (corner.kind === "cornerTribute" && corner.cornerType) corner.name = ITEM_NAMES[CORNER_ITEMS[corner.cornerType]];
	}
	if (rules === 2) {
		for (const lake of nodes) if (lake.kind === "lake") lake.lakeIntakeOnly = true;
	}
	const resources = isOuterCorner ? [] : [
		"iron",
		"copper",
		"stone",
		"wood"
	];
	if (random() < getMythrilSpawnChance(distance)) resources.push("mythril");
	const variants = modWorldVariants();
	const variantRandom = rng(sectorSeed ^ 599850990);
	resources.forEach((item, index) => {
		if (reward === item && !dwarvenCamp) return;
		const angle = index / Math.max(1, resources.length) * Math.PI * 2 + random();
		const px = (1450 + Math.cos(angle) * (720 + random() * 260)) * field.width / BASE_WORLD_SIZE.width;
		const py = (950 + Math.sin(angle) * (440 + random() * 220)) * field.height / BASE_WORLD_SIZE.height;
		if (item === "wood") {
			if (!replaces("forest")) nodes.push(node("forest", "Forest", px, py, {
				resourceItem: item,
				resourceRemaining: capacity,
				resourceCapacity: capacity,
				regenMs: 0,
				cycleMs: 5e3,
				capacity: 5
			}));
		} else {
			const kind = item === "stone" ? "stoneDeposit" : item === "iron" || item === "copper" || item === "mythril" ? item : "deposit";
			if (replaces(kind)) return;
			const name = `${item[0].toUpperCase()}${item.slice(1)}`;
			const variant = variants.find(([, patch]) => patch.template === kind && !patch.worldSpawn && variantRandom() < (patch.worldChance ?? .25));
			const resourceItem = variant?.[1].resourceItem ?? item;
			nodes.push(node(variant?.[0] ?? kind, name, px, py, {
				resourceItem,
				resourceRemaining: capacity,
				resourceCapacity: capacity,
				cycleMs: 5e3,
				capacity: 5
			}));
		}
	});
	if (reward && camp) {
		camp.tributeItem = reward;
		nodes.push(node(reward === "stone" ? "stoneDeposit" : reward, reward === "stone" ? "Stone" : `${ITEM_NAMES[reward]} Deposit`, 0, 0, {
			resourceItem: reward,
			resourceCapacity: getMapNodeMaximumResourceCapacity(x, y),
			resourceRemaining: getMapNodeMaximumResourceCapacity(x, y),
			guardedCampId: camp.id,
			guardedLocked: true,
			cycleMs: 5e3,
			regenMs: 0
		}));
	}
	nodes.forEach((entry, index) => {
		if (entry.kind === "cornerChallenge" || entry.kind === "cornerTribute") return;
		entry.id = `${x}-${y}-${entry.kind}-${index}`;
	});
	if (camp) {
		for (const entry of nodes) if (entry.guardedCampId) {
			entry.guardedCampId = camp.id;
			camp.guardedDepositId = entry.id;
		}
	}
	const placed = [];
	for (const entry of nodes) {
		if (entry.kind === "big-hole" || entry.kind === "lake") {
			const valid = () => clearsBorderTerrain(entry, field, insets) && (!insets || !Object.values(insets).some(Boolean) || !placed.some((other) => other.kind === "big-hole" && entry.kind === "big-hole" && Math.hypot(entry.x - other.x, entry.y - other.y) < ((entry.obstructionRadius ?? 0) + (other.obstructionRadius ?? 0)) * .85 + 12));
			if (!valid()) {
				const size = getNodeSize(entry);
				const left = Math.max(MAP_OBSTRUCTION_MARGIN, insets?.west ?? 0) + size.w / 2;
				const right = field.width - Math.max(MAP_OBSTRUCTION_MARGIN, insets?.east ?? 0) - size.w / 2;
				const top = Math.max(MAP_OBSTRUCTION_MARGIN, insets?.north ?? 0) + size.h / 2;
				const bottom = field.height - Math.max(MAP_OBSTRUCTION_MARGIN, insets?.south ?? 0) - size.h / 2;
				if (left > right || top > bottom) return;
				for (let attempt = 0; attempt < 512 && !valid(); attempt++) {
					entry.x = left + random() * (right - left);
					entry.y = top + random() * (bottom - top);
				}
				if (!valid()) return;
			}
			placed.push(entry);
			continue;
		}
		if (entry.guardedCampId) {
			const owner = placed.find((other) => other.id === entry.guardedCampId && other.kind === "monster-camp");
			if (!owner) return;
			Object.assign(entry, guardedDepositPosition(owner, entry));
			if (!canPlaceGeneratedNode(entry, placed, field, insets)) return;
			placed.push(entry);
			continue;
		}
		const campStrength = entry.kind === "monster-camp" ? entry.campStrength : void 0;
		if (entry.kind === "monster-camp") entry.campStrength = 100;
		const isResource = (candidate) => Boolean(candidate.resourceItem && candidate.kind !== "lake");
		const valid = () => canPlaceGeneratedNode(entry, placed, field, insets) && (!isResource(entry) || !placed.some((other) => isResource(other) && nodesOverlap(entry, other, 160) || other.kind === "monster-camp" && overlapsMaximumCampRadius(entry, other, 12)));
		for (let attempt = 0; attempt < 1e3 && !valid(); attempt++) {
			entry.x = 220 + random() * (field.width - 440);
			entry.y = 190 + random() * (field.height - 380);
		}
		if (!valid()) search: for (let y = 190; y < field.height - 190; y += 80) for (let x = 220; x < field.width - 220; x += 80) {
			entry.x = x;
			entry.y = y;
			if (valid()) break search;
		}
		const located = valid();
		if (campStrength !== void 0) entry.campStrength = campStrength;
		if (!located) return;
		placed.push(entry);
	}
	let generatedNodes = isOuterCorner ? nodes : addModSpawns(nodes, x, y, sectorSeed, field, capacity, insets);
	if (rules === 2 && generatedNodes.some((n) => [
		"lake",
		"monster-camp",
		"resourceGolem",
		"cornerChallenge"
	].includes(n.kind))) generatedNodes = generatedNodes.filter((n) => n.kind !== "big-hole");
	if (rules === 2) for (const hole of generatedNodes.filter((n) => n.kind === "big-hole")) hole.holeOrigin = "generated";
	return {
		id: sectorId(x, y),
		x,
		y,
		name: "Unnamed Node",
		label: "◆",
		unlocked: false,
		nodes: generatedNodes,
		connections: [],
		camera: {
			x: -450,
			y: -260,
			zoom: .65
		},
		lastSimulatedAt: now
	};
}
//#endregion
//#region src/simulation/mapExpansion.ts
function mapPurchaseProtected(game, destination) {
	return game.research.mapNodeQuote?.destination === destination && pendingMapPayment(game);
}
function canPurchaseMap(game, x, y) {
	return isMapFrontier(game, x, y);
}
function mapTier(x, y) {
	return Math.abs(x - 5) + Math.abs(y - 5);
}
function priceBand(tier) {
	if (tier <= 6) return Math.ceil(tier / 2);
	return Math.min(tier - 3, 6);
}
function usesDestinationMapPricing(game) {
	const override = game.mod?.research?.mapNode;
	return game.mapResearchMode !== "points" && !game.isTraining && override?.costs === void 0 && !override?.costGrowth;
}
function isMapFrontier(game, x, y) {
	return isWorldGridCell(x, y, worldGridSize(game)) && !game.sectors[`${x},${y}`]?.unlocked && [
		[x - 1, y],
		[x + 1, y],
		[x, y - 1],
		[x, y + 1]
	].some(([nx, ny]) => game.sectors[`${nx},${ny}`]?.unlocked);
}
/** Snapshot the destination's price before any Cores are contributed. */
function destinationMapCosts(game, x, y) {
	if (!usesDestinationMapPricing(game) || !canPurchaseMap(game, x, y) || !isResearchAvailable(getResearchProject("mapNode"), game.research.completed)) return;
	const { research } = game;
	const quote = research.mapNodeQuote;
	if (quote?.destination === `${x},${y}` && quote.completion === (research.repeatableCompletions?.mapNode ?? 0)) return quote.costs;
	const band = priceBand(mapTier(x, y));
	const opened = Object.values(game.sectors).filter((sector) => sector.unlocked && priceBand(mapTier(sector.x, sector.y)) === band).length;
	const amount = 5 + 5 * Math.floor(opened / (band === 1 ? 1 : 2));
	const costs = Object.fromEntries(SEVEN_CORES.slice(0, band).map((core) => [core, amount]));
	if (worldCornerIds(worldGridSize(game)).includes(`${x},${y}`)) costs["command-core"] = amount + 1;
	return costs;
}
function pendingMapPayment(game) {
	const { research } = game;
	const paid = research.selected === "mapNode" ? research.contributed : research.projectContributions?.mapNode;
	return Object.values(paid ?? {}).some((amount) => (amount ?? 0) > 0);
}
//#endregion
//#region src/simulation/progressionRecovery.ts
var RECOVERY_MINERALS = [
	"iron",
	"copper",
	"stone"
];
var raw = /* @__PURE__ */ new Set([
	"iron",
	"copper",
	"stone",
	"wood",
	"water",
	"mythril"
]);
var copy = (budget) => ({
	stock: { ...budget.stock },
	missing: { ...budget.missing }
});
var add = (bag, item, amount) => {
	bag[item] = (bag[item] ?? 0) + amount;
};
var completedPool = (state) => state.research.completed.includes("autonomousLogistics") ? { ...state.globalPool } : {};
var score = (budget) => Object.entries(budget.missing).reduce((sum, [item, count]) => sum + (RECOVERY_MINERALS.includes(item) ? count : count * 1e9), 0);
/** First unpaid prerequisite, including Core access inferred from the actual bill. */
function requiredResearchPath(state, target, costs) {
	const visited = /* @__PURE__ */ new Set(), ordered = [];
	const visit = (id) => {
		if (visited.has(id) || state.research.completed.includes(id)) return;
		visited.add(id);
		const project = getResearchProject(id);
		if (!project) return;
		if (project.prerequisite) visit(project.prerequisite);
		project.prerequisites?.forEach(visit);
		const bill = id === target && costs ? costs : getResearchCostsForState(project, state.research);
		for (const [item, amount] of Object.entries(bill)) if (amount > 0) {
			const core = CORE_RESEARCH.find((core) => core.item === item);
			if (core) visit(core.id);
		}
		if (!project.trigger && Object.values(bill).some((amount) => amount > 0)) ordered.push(id);
	};
	if (target === "mapNode") {
		const project = getResearchProject(target);
		if (project.prerequisite) visit(project.prerequisite);
		for (const [item, amount] of Object.entries(costs ?? project.costs)) if (amount > 0) {
			const core = CORE_RESEARCH.find((core) => core.item === item);
			if (core) visit(core.id);
		}
		ordered.push(target);
	} else visit(target);
	return ordered;
}
function nextRequiredResearch(state, target, costs) {
	return requiredResearchPath(state, target, costs)[0];
}
/** A stock ledger preserves intermediate types: Wire cannot count as Gears before recycling. */
function progressionDeficits(state, target, quotedCosts, access) {
	const projectId = nextRequiredResearch(access ? {
		...state,
		research: {
			...state.research,
			completed: access.completed
		}
	} : state, target, quotedCosts);
	if (!projectId) return {};
	const project = getResearchProject(projectId);
	const costs = projectId === target && quotedCosts ? quotedCosts : getResearchCostsForState(project, state.research);
	const nodes = Object.values(state.sectors).filter((sector) => sector.unlocked).flatMap((sector) => sector.nodes);
	const hasUnknownDevice = nodes.some((node) => node.landmark === "unknown");
	const canRepeatCore = (item) => hasUnknownDevice && CORE_ITEMS$1.includes(item);
	const stock = access ? { ...access.stock } : completedPool(state);
	if (!access) for (const node of nodes) {
		for (const bag of [
			node.input,
			node.output,
			node.batch?.outputs ?? {}
		]) for (const [item, amount] of Object.entries(bag)) if (amount > 0) add(stock, item, amount);
		if (node.landmark === "unknown" && node.activeCore && CORE_ITEMS$1.includes(node.activeCore)) add(stock, node.activeCore, 1);
		if (node.resourceItem && (!node.guardedCampId || node.guardedLocked === false)) {
			const renewable = node.infiniteResource || node.kind === "forest" && (node.resourceCapacity ?? 0) > 0 || state.research.completed.includes("mineralRegeneration") && (node.resourceCapacity ?? 0) > 0 && getNodeCapabilities(node.kind).behavior === "resource";
			add(stock, node.resourceItem, renewable ? Infinity : node.resourceRemaining ?? 0);
		}
	}
	if (!access) {
		for (const shipment of state.inFlightTransfers ?? []) if (!shipment.cosmeticOnly && state.sectors[shipment.sectorId]?.unlocked) add(stock, shipment.item, shipment.amount ?? 1);
	}
	if (nodes.some((node) => node.kind === "lake") && state.research.completed.includes("lakeTools")) stock.water = Infinity;
	const completed = [...access?.completed ?? state.research.completed];
	const producers = /* @__PURE__ */ new Map();
	const refreshProducers = () => {
		producers.clear();
		for (const [kind, ids] of Object.entries(RECIPE_GROUPS)) {
			const definition = NODE_DEFINITIONS[kind];
			if (!definition || definition.unlockResearch && !completed.includes(definition.unlockResearch)) continue;
			for (const id of ids) {
				if (!isRecipeUnlocked(id, completed, state.research.legacyHalfRecipesUnlocked)) continue;
				const recipe = RECIPES[id];
				for (const [item, quantity] of Object.entries(recipe.outputs)) if (quantity > 0) {
					const list = producers.get(item) ?? [];
					if (!list.includes(recipe)) list.push(recipe);
					producers.set(item, list);
				}
			}
		}
	};
	refreshProducers();
	let operations = 0;
	const supply = (budget, item, count, path) => {
		if (++operations > 12e3) return;
		const repeatable = canRepeatCore(item), held = budget.stock[item] ?? 0;
		if (repeatable && held >= 1) {
			budget.stock[item] = Infinity;
			return budget;
		}
		const used = Math.min(held, count);
		if (Number.isFinite(held)) budget.stock[item] = held - used;
		count -= used;
		if (count <= 1e-9) return budget;
		if (path.has(item)) return;
		const next = new Set(path).add(item), options = [];
		if (raw.has(item)) {
			const fallback = copy(budget);
			add(fallback.missing, item, count);
			options.push(fallback);
		}
		for (const recipe of producers.get(item) ?? []) {
			let candidate = copy(budget);
			const batches = Math.ceil((repeatable ? 1 : count) / recipe.outputs[item]);
			for (const [ingredient, amount] of Object.entries(recipe.inputs)) {
				candidate = candidate && supply(candidate, ingredient, amount * batches, next);
				if (!candidate) break;
			}
			if (!candidate) continue;
			for (const [output, amount] of Object.entries(recipe.outputs)) add(candidate.stock, output, amount * batches);
			if (repeatable) candidate.stock[item] = Infinity;
			candidate.stock[item] -= count;
			options.push(candidate);
		}
		return options.sort((a, b) => score(a) - score(b))[0];
	};
	const paid = { ...state.research.projectContributions?.[projectId] };
	if (state.research.selected === projectId) for (const [item, count] of Object.entries(state.research.contributed)) paid[item] = Math.max(paid[item] ?? 0, count);
	const originalStock = { ...stock };
	let budget = {
		stock,
		missing: {}
	};
	for (const [item, count] of Object.entries(costs)) {
		const outstanding = Math.max(0, count - (paid[item] ?? 0));
		if (outstanding) budget = budget && supply(budget, item, outstanding, /* @__PURE__ */ new Set());
		if (!budget) return;
	}
	if (operations > 12e3) return;
	if (!access && target !== "mineralRegeneration" && !completed.includes("mineralRegeneration") && score(budget) > 0) {
		const regeneration = getResearchProject("mineralRegeneration");
		if (regeneration && (!regeneration.prerequisite || completed.includes(regeneration.prerequisite)) && (regeneration.prerequisites ?? []).every((id) => completed.includes(id))) {
			const alternate = progressionDeficits(state, "mineralRegeneration");
			if (alternate && !Object.values(alternate).some((amount) => amount > 0)) return {};
		}
	}
	if (!access && !completed.includes("recycler") && score(budget) > 0) {
		let unlockBudget = {
			stock: { ...originalStock },
			missing: {}
		};
		for (const id of requiredResearchPath(state, "recycler")) {
			const unlock = getResearchProject(id);
			const credited = { ...state.research.projectContributions?.[id] };
			if (state.research.selected === id) for (const [item, count] of Object.entries(state.research.contributed)) credited[item] = Math.max(credited[item] ?? 0, count);
			for (const [item, count] of Object.entries(getResearchCostsForState(unlock, state.research))) {
				const due = Math.max(0, count - (credited[item] ?? 0));
				if (due) unlockBudget = unlockBudget && supply(unlockBudget, item, due, /* @__PURE__ */ new Set());
			}
			if (!unlockBudget || score(unlockBudget) > 0) break;
			completed.push(id);
			refreshProducers();
		}
		if (unlockBudget && score(unlockBudget) === 0 && completed.includes("recycler")) {
			const alternate = progressionDeficits(state, target, quotedCosts, {
				stock: unlockBudget.stock,
				completed
			});
			if (alternate && score({
				stock: {},
				missing: alternate
			}) < score(budget)) return alternate;
		}
	}
	return budget.missing;
}
//#endregion
//#region src/simulation/mixedOutput.ts
/** Reconcile legacy bags once, preserving saved order and every actual unit. */
function reconcileQueue(queue, bag) {
	const left = { ...bag };
	const result = [];
	for (const item of queue ?? []) if ((left[item] ?? 0) > 0) {
		result.push(item);
		left[item]--;
	}
	for (const [item, count] of Object.entries(left)) for (let i = 0; i < count; i++) result.push(item);
	return result;
}
function queueOutputs(node, outputs) {
	node.outputQueue = reconcileQueue(node.outputQueue, node.output);
	for (const [item, count] of Object.entries(outputs)) {
		node.output[item] = (node.output[item] ?? 0) + count;
		for (let i = 0; i < count; i++) node.outputQueue.push(item);
	}
}
function outputHead(node) {
	if (!node.outputQueue) return;
	node.outputQueue = reconcileQueue(node.outputQueue, node.output);
	return node.outputQueue[0];
}
function takeOutput(node, item, amount = 1, port = 0) {
	if (node.landmark === "tri" && node.triOutput) node.triOutput[port] -= amount;
	node.output[item] = (node.output[item] ?? 0) - amount;
	if (node.outputQueue) for (let i = 0; i < amount; i++) {
		const index = node.outputQueue.indexOf(item);
		if (index >= 0) node.outputQueue.splice(index, 1);
	}
}
function returnOutput(node, item, amount = 1, port = 0) {
	if (node.landmark === "tri" && node.triOutput) node.triOutput[port] += amount;
	node.output[item] = (node.output[item] ?? 0) + amount;
	if (node.outputQueue) node.outputQueue.unshift(...Array(amount).fill(item));
}
//#endregion
//#region src/simulation/expansionRescue.ts
var RESCUE_RESOURCES = [
	"iron",
	"copper",
	"stone"
];
var RAW = [
	"iron",
	"copper",
	"stone",
	"wood",
	"water",
	"mythril"
];
/** Optimistic lower costs permit every recipe, free other resources and free unlocks.
* Failure of this relaxation proves a shortage; success is deliberately inconclusive.
* This avoids punishing a slow/disconnected factory or an unselected cheaper recipe. */
function minimumCosts(resource) {
	const cost = Object.fromEntries(RAW.map((i) => [i, i === resource ? 1 : 0]));
	for (let round = 0; round < 120; round++) {
		let changed = false;
		const offer = (i, value) => {
			if (Number.isFinite(value) && value + 1e-10 < (cost[i] ?? Infinity)) {
				cost[i] = value;
				changed = true;
			}
		};
		for (const recipe of Object.values(RECIPES)) {
			if (recipe.id.startsWith("recycle-")) continue;
			const inputCost = Object.entries(recipe.inputs).reduce((n, [i, q]) => n + (q ?? 0) * (cost[i] ?? Infinity), 0);
			for (const [i, q] of Object.entries(recipe.outputs)) if (q) offer(i, inputCost / q);
			for (const output of recipe.chanceOutputs ?? []) offer(output.item, inputCost / output.amount);
		}
		for (const [item, returns] of Object.entries(RECYCLER_RETURNS)) for (const [i, q] of Object.entries(returns ?? {})) if (q) offer(i, (cost[item] ?? Infinity) / q);
		if (!changed) break;
	}
	return cost;
}
/** One evaluation's lazy producer index; never retain it across catalog/state changes.
* Full standard constituent budgets still overestimate actual capped Recycler returns. */
function createResourcePotential() {
	let producers;
	return function resourcePotential(item, resource, seen = /* @__PURE__ */ new Set()) {
		if (RAW.includes(item)) return item === resource ? 1 : 0;
		if (seen.has(item)) return 0;
		if (!producers) {
			producers = /* @__PURE__ */ new Map();
			for (const recipe of Object.values(RECIPES)) {
				if (/^(recycle|efficient|composite)-/.test(recipe.id) || recipe.recovery) continue;
				for (const [product, amount] of Object.entries(recipe.outputs)) if (amount > 0) {
					const key = product;
					const list = producers.get(key);
					if (list) list.push(recipe);
					else producers.set(key, [recipe]);
				}
			}
		}
		const next = new Set(seen).add(item);
		const recipes = producers.get(item) ?? [];
		return Math.max(RECYCLER_RETURNS[item]?.[resource] ?? 0, ...recipes.map((r) => Object.entries(r.inputs).reduce((n, [i, q]) => n + q * resourcePotential(i, resource, next), 0) / (r.outputs[item] ?? 1)), 0);
	};
}
function nextExpansionShortages(state) {
	if (state.isTraining || state.mod || Object.values(state.sectors).some((s) => s.unlocked && s.nodes.some((n) => n.kind === "devSource"))) return [];
	const project = getResearchProject("mapNode");
	if (state.rescue?.pending || state.research.mapPoints > 0 || !isResearchAvailable(project, state.research.completed) || !remainingMapNodePurchases(state)) return [];
	const paid = state.research.selected === "mapNode" ? state.research.contributed : state.research.projectContributions?.mapNode ?? {};
	const sectors = Object.values(state.sectors).filter((s) => s.unlocked);
	const quotes = usesDestinationMapPricing(state) && !pendingMapPayment(state) ? sectors.flatMap(({ x, y }) => [
		[x - 1, y],
		[x + 1, y],
		[x, y - 1],
		[x, y + 1]
	].map(([nx, ny]) => destinationMapCosts(state, nx, ny)).filter((cost) => cost !== void 0)) : [getResearchCostsForState(project, state.research)];
	const nodes = sectors.flatMap((s) => s.nodes).filter((n) => !n.guardedCampId || n.guardedLocked === false);
	const plans = quotes.map((quote) => progressionDeficits(state, "mapNode", quote));
	const exact = plans.every((plan) => plan !== void 0);
	const bags = nodes.flatMap((n) => [
		n.input,
		n.output,
		...n.batch ? [n.batch.outputs] : []
	]);
	bags.push(state.globalPool ?? {});
	for (const t of state.inFlightTransfers ?? []) if (!t.cosmeticOnly) bags.push({ [t.item]: t.amount ?? 1 });
	const resourcePotential = createResourcePotential();
	return RESCUE_RESOURCES.filter((resource) => {
		if (state.rescue?.resources.includes(resource)) return false;
		if (nodes.some((n) => n.resourceItem === resource && (n.infiniteResource || state.research.completed.includes("mineralRegeneration") && (n.resourceCapacity ?? 0) > 0))) return false;
		const cost = minimumCosts(resource);
		const needed = Math.min(...quotes.map((quote) => Object.entries(quote).reduce((n, [i, q]) => {
			const remaining = Math.max(0, q - (paid[i] ?? 0));
			return remaining > 0 ? n + remaining * (cost[i] ?? Infinity) : n;
		}, 0)));
		if (!Number.isFinite(needed) || needed <= 1e-9) return false;
		let available = nodes.filter((n) => n.resourceItem === resource && !n.infiniteResource).reduce((n, node) => n + (node.resourceRemaining ?? 0), 0);
		for (const bag of bags) for (const [i, q] of Object.entries(bag)) if (q && q > 0) available += q * resourcePotential(i, resource);
		if (exact ? plans.some((plan) => (plan[resource] ?? 0) <= 1e-9) : available + 1e-9 >= needed) return false;
		const regeneration = getResearchProject("mineralRegeneration");
		if (regeneration && nodes.some((n) => n.resourceItem === resource && (n.resourceCapacity ?? 0) > 0) && isResearchAvailable(regeneration, state.research.completed)) {
			if (Object.entries(getResearchCostsForState(regeneration, state.research)).reduce((n, [i, q]) => n + q * (cost[i] ?? Infinity), 0) <= available + 1e-9) return false;
		}
		const botCost = Math.min(...Object.keys(BOT_STRENGTH).map((i) => cost[i] ?? Infinity));
		const bufferedAp = nodes.reduce((sum, n) => sum + Object.entries(BOT_STRENGTH).reduce((a, [i, p]) => a + (n.input[i] ?? 0) * (p ?? 0) + (n.output[i] ?? 0) * (p ?? 0), 0), 0);
		if (nodes.some((n) => n.kind === "monster-camp" && !n.lizardSettlement) && (bufferedAp > 0 || botCost <= available)) return false;
		const perAp = Math.min(...Object.entries(BOT_STRENGTH).map(([i, p]) => (cost[i] ?? Infinity) / p));
		if (nodes.some((n) => n.kind === "resourceGolem" && getGolemMineral(n) === resource && Math.max(0, (n.health ?? golemApCost(n)) - bufferedAp) * perAp <= available)) return false;
		return true;
	});
}
function shortestRescuePath(state, target) {
	const gridSize = worldGridSize(state);
	const queue = Object.keys(state.sectors).filter((k) => state.sectors[k].unlocked).sort();
	const previous = new Map(queue.map((k) => [k, void 0]));
	for (let index = 0; index < queue.length; index++) {
		const key = queue[index];
		if (key === target) break;
		const [x, y] = key.split(",").map(Number);
		for (const [nx, ny] of [
			[x, y - 1],
			[x + 1, y],
			[x, y + 1],
			[x - 1, y]
		]) {
			const next = `${nx},${ny}`;
			if (!isWorldGridCell(nx, ny, gridSize) || previous.has(next)) continue;
			previous.set(next, key);
			queue.push(next);
		}
	}
	if (!previous.has(target)) return [];
	const path = [];
	let key = target;
	while (key !== void 0) {
		if (!state.sectors[key]?.unlocked) path.unshift(key);
		key = previous.get(key);
	}
	return path;
}
function applyExpansionRescue(state) {
	if (!state.research.completed.includes("exploration")) return applyStartingRecovery(state);
	const shortages = nextExpansionShortages(state);
	if (!shortages.length) return false;
	const candidates = [];
	const golemTier = getGolemPlacementTier(state);
	const { min, max } = worldGridBounds(worldGridSize(state));
	for (let y = min; y <= max; y++) for (let x = min; x <= max; x++) {
		if (sectorDistance(x, y) !== golemTier) continue;
		const key = sectorId(x, y), sector = sectorForState(state, x, y);
		for (const node of sector.nodes) if (node.kind === "resourceGolem" && shortages.includes(getGolemMineral(node))) candidates.push({
			resource: getGolemMineral(node),
			sectorId: key,
			node,
			path: shortestRescuePath(state, key)
		});
	}
	candidates.sort((a, b) => a.path.length - b.path.length || RESCUE_RESOURCES.indexOf(a.resource) - RESCUE_RESOURCES.indexOf(b.resource));
	const choice = candidates.find((candidate) => state.sectors[candidate.sectorId]?.unlocked || candidate.path.length > 0);
	if (!choice) return false;
	state.golemPlacementTier ??= golemTier;
	state.encounterLayoutVersion ??= getEncounterLayoutVersion(state);
	for (const key of choice.path) {
		const [x, y] = key.split(",").map(Number);
		state.sectors[key] = sectorForState(state, x, y);
		state.sectors[key].unlocked = true;
	}
	const target = state.sectors[choice.sectorId]?.nodes.find((n) => n.id === choice.node.id);
	if (!target) return false;
	defeatResourceGolem(target);
	state.rescue ??= { resources: [] };
	state.rescue.resources.push(choice.resource);
	state.rescue.pending = {
		resource: choice.resource,
		sectorId: choice.sectorId,
		newMaps: choice.path.length
	};
	if (RESCUE_RESOURCES.every((resource) => state.rescue.resources.includes(resource)) && !state.achievements.includes("destructive-testing")) {
		state.achievements.push("destructive-testing");
		(state.achievementTimes ??= {})["destructive-testing"] = state.playTimeMs;
	}
	return true;
}
/** Replenish only the missing early bill; a second production dead end can recover again. */
function applyStartingRecovery(state) {
	if (state.isTraining || state.mod || state.rescue?.pending || Object.values(state.sectors).some((s) => s.unlocked && s.nodes.some((n) => n.kind === "devSource"))) return false;
	const missing = progressionDeficits(state, "exploration");
	if (!missing) return false;
	const sectors = Object.values(state.sectors).filter((sector) => sector.unlocked);
	for (const resource of RESCUE_RESOURCES) {
		let amount = Math.ceil((missing[resource] ?? 0) - 1e-9);
		if (!(amount > 0)) continue;
		const sector = sectors.find((sector) => sector.nodes.some((node) => node.resourceItem === resource && node.resourceCapacity || sector.id === "5,5" && node.id === resource && node.kind === "big-hole"));
		const deposit = sector?.nodes.find((node) => node.resourceItem === resource && node.resourceCapacity || sector.id === "5,5" && node.id === resource && node.kind === "big-hole");
		if (!sector || !deposit) continue;
		if (state.mapTerrainVersion === 1) {
			amount = Math.min(amount, Math.max(0, (deposit.resourceCapacity ?? 1e3) - (deposit.resourceRemaining ?? 0)));
			if (!amount) continue;
		}
		if (deposit.kind === "big-hole") {
			const incoming = new Set(sector.connections.filter((edge) => edge.to === deposit.id).map((edge) => edge.id));
			const edge = sector.connections.find((edge) => edge.to === deposit.id);
			const source = edge && sector.nodes.find((node) => node.id === edge.from);
			if (source) for (const [item, count] of Object.entries(deposit.input)) returnOutput(source, item, count);
			else for (const [item, count] of Object.entries(deposit.input)) (state.globalPool ??= {})[item] = (state.globalPool[item] ?? 0) + count;
			if ((deposit.holeStoneConsumed ?? 0) > 0) {
				if (source) returnOutput(source, "stone", deposit.holeStoneConsumed);
				else (state.globalPool ??= {}).stone = (state.globalPool.stone ?? 0) + deposit.holeStoneConsumed;
			}
			for (const shipment of state.inFlightTransfers ?? []) if (incoming.has(shipment.connectionId) && !shipment.cosmeticOnly) {
				const connection = sector.connections.find((edge) => edge.id === shipment.connectionId);
				const sender = connection && sector.nodes.find((node) => node.id === connection.from);
				if (sender) returnOutput(sender, shipment.item, shipment.amount ?? 1);
			}
			state.inFlightTransfers = (state.inFlightTransfers ?? []).filter((shipment) => !incoming.has(shipment.connectionId));
			sector.connections = sector.connections.filter((edge) => !incoming.has(edge.id));
			deposit.kind = resource === "stone" ? "stoneDeposit" : resource;
			deposit.name = resource[0].toUpperCase() + resource.slice(1);
			deposit.resourceItem = resource;
			deposit.resourceCapacity = 1e3;
			deposit.resourceRemaining = 0;
			deposit.input = {};
			deposit.output = {};
			deposit.progressMs = 0;
			delete deposit.holeBaseStone;
			delete deposit.holeStoneConsumed;
			delete deposit.obstructionRadius;
		}
		deposit.resourceRemaining = (deposit.resourceRemaining ?? 0) + amount;
		deposit.resourceCapacity = Math.max(deposit.resourceCapacity ?? 0, deposit.resourceRemaining);
		const rescue = state.rescue ??= { resources: [] };
		rescue.restored ??= {};
		rescue.restored[resource] = (rescue.restored[resource] ?? 0) + amount;
		rescue.pending = {
			resource,
			sectorId: sector.id,
			newMaps: 0,
			kind: "local",
			amount
		};
		return true;
	}
	return false;
}
//#endregion
//#region src/content/botUpgrades.ts
var STAGES = [
	{
		label: "Junior",
		role: "Probationary Unit",
		module: "Arrival chassis",
		mission: "Establish a foothold. Start with the resources around you.",
		thought: "One planet. One junior employee. The allocation seems optimistic.",
		hardware: "Narrow bare chassis, thin legs and small manipulator claws."
	},
	{
		label: "Simple",
		role: "Resource Technician",
		module: "Simple upgrade",
		mission: "Build your first working production lines and supply research.",
		thought: "I have been issued a functioning thought. More are expected.",
		hardware: "Compact rounded chest shell, seated Core and narrow legs."
	},
	{
		label: "Basic",
		role: "Fabrication Specialist",
		module: "Basic upgrade",
		mission: "Build reliable assembly lines. Keep earlier Core supplies running.",
		thought: "Additional hands approved. Staffing remains unchanged.",
		hardware: "Broad square shoulders, heavy legs and reinforced working hands."
	},
	{
		label: "Automata",
		role: "Systems Coordinator",
		module: "Automata upgrade",
		mission: "Expand into nearby maps and connect a larger factory.",
		thought: "Delegation is easier when I also manufacture the delegates.",
		hardware: "Tall sensor mast, tapered chassis and four spread tool arms."
	},
	{
		label: "Hydro",
		role: "Operations Supervisor",
		module: "Hydro upgrade",
		mission: "Build around Lakes and bring fluid processing into production.",
		thought: "Waterproofing approved after the water was discovered.",
		hardware: "Rounded sealed torso, external coolant tanks, hoses and flared boots."
	},
	{
		label: "Shiny",
		role: "Development Director",
		module: "Shiny upgrade",
		mission: "Develop Mythril supply and build with advanced materials.",
		thought: "A rare-metal finish. My job title is still under review.",
		hardware: "Swept angular Mythril shoulders, faceted chest and long armored forearms."
	},
	{
		label: "Complex",
		role: "Planetary Administrator",
		module: "Complex upgrade",
		mission: "Coordinate advanced production and prepare for the four corners.",
		thought: "I can now consider several poor decisions simultaneously.",
		hardware: "Tall paired processor fins, four widely spread arms and a braced stance."
	},
	{
		label: "Final",
		role: "Self-Optimizing Intelligence",
		module: "Final upgrade",
		mission: "Complete your upgrades. Keep production running afterwards.",
		thought: "Assignment nearly complete. There is always another adjustment.",
		hardware: "Broad orbital frame, split crown, seven-tier Core housing and stabilizing feet."
	}
];
var BOT_UPGRADES = CORE_RESEARCH.map((core, index) => ({
	id: CORE_RESEARCH[index + 1]?.id ?? "finalBotUpgrade",
	item: core.item,
	label: STAGES[index + 1].module,
	prerequisite: index === 0 ? void 0 : core.id,
	currentCoreId: core.id,
	nextCore: CORE_RESEARCH[index + 1]?.name
}));
/** Benefits shared by the preview tooltip and completion announcement. */
function botUpgradeBenefits(id, completed = false) {
	const upgrade = BOT_UPGRADES.find((entry) => entry.id === id);
	if (!upgrade) return "";
	if (!upgrade.nextCore) return completed ? "All character upgrades complete." : "Complete the final character upgrade.";
	const recipe = completed ? `${upgrade.nextCore} recipe unlocked.` : `Unlock the ${upgrade.nextCore} recipe.`;
	if (id !== "finalCore") return recipe;
	return `${recipe} ${completed ? "Yin and Yang recipes unlocked. All four corner locations revealed. Reaching them still requires ordinary map expansion." : "Unlock the Yin and Yang recipes."}`;
}
/** Existing recipe-unlock IDs now present the upgrade that pays for the NEXT Core. */
function presentProject(project) {
	const index = BOT_UPGRADES.findIndex((upgrade) => upgrade.id === project.id);
	if (index < 0) return project;
	const stage = STAGES[index + 1];
	return {
		...project,
		name: stage.module,
		description: `Upgrade to ${stage.role}. ${botUpgradeBenefits(project.id)}`,
		flavorText: stage.thought
	};
}
/** Only the unmodded runtime catalog opts into character progression. */
function applyBotUpgradeCatalog(projects) {
	for (const [tier, upgrade] of BOT_UPGRADES.entries()) {
		const existing = projects.find((project) => project.id === upgrade.id);
		const project = presentProject({
			...existing ?? {
				id: upgrade.id,
				name: upgrade.label,
				category: "Character",
				description: "",
				unlock: "All character upgrades complete."
			},
			costs: Object.fromEntries(CORE_RESEARCH.slice(0, tier + 1).map((core) => [core.item, 5])),
			prerequisite: upgrade.prerequisite,
			prerequisites: [],
			coreAccessPrerequisites: false
		});
		if (existing) Object.assign(existing, project);
		else projects.push(project);
	}
}
//#endregion
//#region src/domain/camera.ts
var DEFAULT_MIN_CAMERA_ZOOM = .15;
/** The drawable field starts below the toolbar, with room for the map border. */
function cameraViewport(viewport) {
	const top = viewport.top + 6;
	return {
		x: 18,
		y: top,
		width: Math.max(1, viewport.width - 36),
		height: Math.max(1, viewport.height - top - 18)
	};
}
/** Fit the field where possible, respecting the fixed 15% zoom-out limit. */
function sectorOverviewCamera(worldSize, viewport) {
	const usable = cameraViewport(viewport);
	const zoom = Math.max(DEFAULT_MIN_CAMERA_ZOOM, Math.min(.25, usable.width / worldSize.width, usable.height / worldSize.height));
	return {
		x: usable.x + (usable.width - worldSize.width * zoom) / 2,
		y: usable.y + (usable.height - worldSize.height * zoom) / 2,
		zoom
	};
}
/** Keep saved, wheel and travel views within 15–220%, including exterior previews. */
function clampFieldCamera(camera, worldSize, viewport, _overviewSize = worldSize) {
	const usable = cameraViewport(viewport);
	const zoom = Math.max(DEFAULT_MIN_CAMERA_ZOOM, Math.min(2.2, camera.zoom));
	const clampAxis = (value, start, visible, field, maxGutter) => {
		const opposite = start + visible - field;
		const gutter = Math.min(maxGutter, visible / 2, field / 2);
		return Math.min(Math.max(start, opposite) + gutter, Math.max(Math.min(start, opposite) - gutter, value));
	};
	return {
		zoom,
		x: clampAxis(camera.x, usable.x, usable.width, worldSize.width * zoom, 360),
		y: clampAxis(camera.y, usable.y, usable.height, worldSize.height * zoom, 300)
	};
}
/** Carry zoom between maps, retaining a visited destination's world-space center. */
function sectorTravelCamera(zoom, worldSize, viewport, savedCamera, overviewSize = worldSize) {
	const usable = cameraViewport(viewport);
	const base = savedCamera ?? sectorOverviewCamera(worldSize, viewport);
	const centerX = usable.x + usable.width / 2, centerY = usable.y + usable.height / 2;
	return clampFieldCamera({
		zoom,
		x: centerX - (centerX - base.x) / base.zoom * zoom,
		y: centerY - (centerY - base.y) / base.zoom * zoom
	}, worldSize, viewport, overviewSize);
}
/** Bring a specific world point into focus at the existing zoom, within field bounds. */
function focusedFieldCamera(zoom, point, worldSize, viewport, overviewSize = worldSize) {
	const usable = cameraViewport(viewport);
	return clampFieldCamera({
		zoom,
		x: usable.x + usable.width / 2 - point.x * zoom,
		y: usable.y + usable.height / 2 - point.y * zoom
	}, worldSize, viewport, overviewSize);
}
//#endregion
//#region src/domain/roadNavigation.ts
/** Both endpoints must describe the same Road across an unlocked adjacent border. */
function roadTravelPair(game, nodeId) {
	const sector = game.sectors[game.activeSectorId], road = sector?.nodes.find((node) => node.id === nodeId);
	if (!road || !getNodeCapabilities(road.kind)?.pairedSectorPlacement || !road.pairedSectorId || !road.pairedRoadId) return;
	const target = game.sectors[road.pairedSectorId];
	if (!target?.unlocked || Math.abs(target.x - sector.x) + Math.abs(target.y - sector.y) !== 1) return;
	const partner = target.nodes.find((node) => node.id === road.pairedRoadId);
	if (!partner || !getNodeCapabilities(partner.kind)?.pairedSectorPlacement || partner.pairedSectorId !== sector.id || partner.pairedRoadId !== road.id) return;
	return {
		sector: target,
		road: partner
	};
}
//#endregion
//#region src/simulation/borderObstructions.ts
var empty = () => ({
	north: null,
	east: null,
	south: null,
	west: null
});
function random(seed) {
	let s = seed >>> 0;
	return () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 2 ** 32;
}
var distance = (id) => id.split(",").map(Number).reduce((sum, n) => sum + Math.abs(n - 5), 0);
function borderTargets(size) {
	const ratio = 2 * size * (size - 1) / 220;
	return {
		river: Math.round(16 * ratio),
		mountain: Math.round(12 * ratio),
		chasm: Math.round(8 * ratio)
	};
}
function gridGraph(size) {
	const { min, max } = worldGridBounds(size), graph = /* @__PURE__ */ new Map();
	for (let y = min; y <= max; y++) for (let x = min; x <= max; x++) graph.set(`${x},${y}`, [
		[x - 1, y],
		[x + 1, y],
		[x, y - 1],
		[x, y + 1]
	].filter(([a, b]) => a >= min && a <= max && b >= min && b <= max).map((p) => p.join(",")));
	return graph;
}
function pathLength(graph, blocked, from, to, limit = Infinity) {
	const seen = /* @__PURE__ */ new Map([[from, 0]]), queue = [from];
	for (let i = 0; i < queue.length; i++) {
		const id = queue[i], d = seen.get(id);
		if (id === to) return d;
		if (d >= limit) continue;
		for (const next of graph.get(id) ?? []) if (!seen.has(next) && !blocked.has(borderKey(id, next))) {
			seen.set(next, d + 1);
			queue.push(next);
		}
	}
	return to ? Infinity : seen;
}
function validateBorderWorld(edges, size) {
	const graph = gridGraph(size), blocked = /* @__PURE__ */ new Set(), layouts = /* @__PURE__ */ new Map();
	for (const edge of edges) {
		if (![
			"river",
			"mountain",
			"chasm"
		].includes(edge.kind) || !graph.get(edge.from)?.includes(edge.to) || blocked.has(borderKey(edge.from, edge.to))) return false;
		blocked.add(borderKey(edge.from, edge.to));
		for (const id of [edge.from, edge.to]) {
			const other = id === edge.from ? edge.to : edge.from;
			const result = trySetBorder(layouts.get(id) ?? empty(), borderSide(id, other), edge.kind);
			if (!result.accepted) return false;
			layouts.set(id, result.layout);
		}
	}
	if (blocked.has(borderKey("6,5", "7,5"))) return false;
	for (const [id, neighbors] of graph) if (neighbors.filter((n) => !blocked.has(borderKey(id, n))).length < 2 || id === "5,5" && neighbors.some((n) => blocked.has(borderKey(id, n)))) return false;
	const lengths = pathLength(graph, blocked, "5,5");
	if ([...graph.keys()].some((id) => lengths.get(id) !== distance(id))) return false;
	return edges.every((edge) => pathLength(graph, blocked, edge.from, edge.to, 3) <= 3);
}
var cache = /* @__PURE__ */ new Map();
function borderQuadrantCount(edges, kind) {
	return new Set(edges.filter((edge) => edge.kind === kind).map((edge) => {
		const [x, y] = edge.from.split(",").map(Number), [a, b] = edge.to.split(",").map(Number);
		return `${(x + a) / 2 >= 5 ? "E" : "W"}${(y + b) / 2 >= 5 ? "S" : "N"}`;
	})).size;
}
function generateBorderObstructions(seed, size = 11) {
	const key = `${seed}:${size}`, saved = cache.get(key);
	if (saved) return saved.map((edge) => ({ ...edge }));
	const graph = gridGraph(size), targets = borderTargets(size), total = Object.values(targets).reduce((a, b) => a + b, 0);
	const candidates = [...graph].flatMap(([from, neighbors]) => neighbors.filter((to) => from < to).map((to) => ({
		from,
		to
	})));
	let best = [];
	for (let attempt = 0; attempt < 48; attempt++) {
		const rng = random(seed ^ 11554276 ^ Math.imul(attempt + 1, 2654435761)), edges = [], layouts = /* @__PURE__ */ new Map();
		for (const kind of [
			"chasm",
			"mountain",
			"river"
		]) {
			const range = kind === "river" ? [1, 6] : kind === "mountain" ? [3, 8] : [5, 9];
			const scale = (size - 1) / 10;
			const shuffled = candidates.filter((edge) => {
				const tier = Math.min(distance(edge.from), distance(edge.to));
				return tier >= Math.floor(range[0] * scale) && tier <= Math.ceil(range[1] * scale);
			}).map((edge) => ({
				...edge,
				order: rng()
			})).sort((a, b) => a.order - b.order);
			let count = 0;
			for (const edge of shuffled) {
				if (count === targets[kind]) break;
				if (edges.some((e) => borderKey(e.from, e.to) === borderKey(edge.from, edge.to))) continue;
				if ([edge.from, edge.to].some((id) => {
					return !trySetBorder(layouts.get(id) ?? empty(), borderSide(id, id === edge.from ? edge.to : edge.from), kind).accepted;
				})) continue;
				const next = [...edges, {
					from: edge.from,
					to: edge.to,
					kind
				}];
				if (!validateBorderWorld(next, size)) continue;
				edges.push(next[next.length - 1]);
				count++;
				for (const id of [edge.from, edge.to]) layouts.set(id, trySetBorder(layouts.get(id) ?? empty(), borderSide(id, id === edge.from ? edge.to : edge.from), kind).layout);
			}
		}
		if (edges.length > best.length) best = edges;
		if (edges.length === total && [
			"river",
			"mountain",
			"chasm"
		].every((kind) => borderQuadrantCount(edges, kind) >= 3)) {
			best = edges;
			break;
		}
	}
	if (cache.size >= 64) cache.delete(cache.keys().next().value);
	cache.set(key, best);
	return best.map((edge) => ({ ...edge }));
}
function normalizeBorderLayout(version, value, size) {
	if (version === void 0 || version === 0) return {
		borderObstructionVersion: 0,
		borderObstructions: []
	};
	if (version !== 1 || !Array.isArray(value) || value.length > 2 * size * (size - 1)) throw Error("Unsupported or invalid border obstruction layout.");
	const edges = value.map((edge) => ({
		from: edge?.from,
		to: edge?.to,
		kind: edge?.kind
	}));
	if (!validateBorderWorld(edges, size)) throw Error("Invalid border obstruction layout.");
	return {
		borderObstructionVersion: 1,
		borderObstructions: edges
	};
}
function borderRoadPermissionsValid(state) {
	return Object.values(state.sectors).every((sector) => sector.nodes.every((node) => !node.pairedSectorId || !borderCrossingFailure(state, sector.id, node.pairedSectorId)));
}
//#endregion
//#region src/tutorials/tutorialUnlocks.ts
function isTutorialUnlocked(kind, game) {
	if (kind === "expansion") return game.research.completed.includes("exploration");
	if (kind === "monster-camps") return Boolean(game.encounters?.includes("monster-camp") || Object.values(game.sectors).some((sector) => sector.unlocked && sector.visited && sector.nodes.some((node) => node.kind === "monster-camp")));
	return true;
}
/** Legacy dev grants/sources also identify debug factories without marking lessons seen. */
function automaticTutorialPromptsSuppressed(game) {
	return game.devTutorialPromptsSuppressed === true || game.devResearchUnlocked === true || game.devMapSurveysRevealed === true || Object.values(game.sectors).some((sector) => sector.nodes.some((node) => node.kind === "devSource"));
}
//#endregion
//#region src/tutorials/dwarvenDiscovery.ts
var DWARVEN_DISCOVERY_PROMPT = "dwarven-camp-discovered";
function firstSpottedDwarvenCamp(game) {
	if (game.isTraining || automaticTutorialPromptsSuppressed(game) || game.tutorialPromptsSeen?.includes("dwarven-camp-discovered")) return;
	const sectors = [game.sectors[game.activeSectorId], ...Object.values(game.sectors).filter((s) => s.id !== game.activeSectorId)];
	for (const sector of sectors) if (sector?.unlocked && sector.visited) {
		const camp = sector.nodes.find((node) => node.kind === "monster-camp" && node.lizardSettlement);
		if (camp) return {
			camp,
			sector
		};
	}
}
//#endregion
//#region src/content/forestry.ts
/** Q78A: one paid set funds exactly one hundred regeneration units. */
function simulatePlanter(state, node, dt) {
	node.cycleMs = 250;
	node.capacity = hasForestryCapacity(state.research.completed) ? 20 : 5;
	const capacity = modNode(node.kind)?.capacity ?? node.capacity;
	if ((node.growthCredit ?? 0) <= 0) {
		if ((node.input.wood ?? 0) < 10 || (node.input["iron-plate"] ?? 0) < 1 || (node.input.stone ?? 0) < 1) return;
		node.input.wood -= 10;
		node.input["iron-plate"]--;
		node.input.stone--;
		node.growthCredit = 100;
	}
	const period = 250 * getEfficiencyMultiplier("treePlanter", state.research.completed);
	if ((node.output["forest-growth"] ?? 0) >= capacity) return;
	node.progressMs += dt;
	while (node.progressMs >= period && (node.growthCredit ?? 0) > 0 && (node.output["forest-growth"] ?? 0) < capacity) {
		node.progressMs -= period;
		node.growthCredit = (node.growthCredit ?? 0) - 1;
		node.output["forest-growth"] = (node.output["forest-growth"] ?? 0) + 1;
	}
}
//#endregion
//#region src/mods/modContent.ts
function freezeCatalog(value) {
	for (const entry of Object.values(value)) if (entry && typeof entry === "object" && !Object.isFrozen(entry)) freezeCatalog(entry);
	return Object.freeze(value);
}
/** The editor can copy base templates. Only the separate runtime catalog accepts overrides. */
var BASE_MOD_CONTENT = freezeCatalog({
	names: BASE_ITEM_NAMES,
	colors: BASE_ITEM_COLORS,
	nodes: BASE_NODE_DEFINITIONS,
	capabilities: BASE_NODE_CAPABILITIES,
	recipes: BASE_RECIPES,
	groups: BASE_RECIPE_GROUPS,
	research: BASE_RESEARCH_PROJECTS
});
var active;
var initialized = false;
function replaceEntries(target, source) {
	for (const key of Object.keys(target)) delete target[key];
	Object.assign(target, structuredClone(source));
}
/** The visible factory owns the shared catalogs. Engine entry points reactivate their own package. */
function activateMod(mod) {
	if (initialized && active === mod) return;
	initialized = true;
	active = mod;
	replaceEntries(ITEM_NAMES, BASE_MOD_CONTENT.names);
	replaceEntries(ITEM_COLORS, BASE_MOD_CONTENT.colors);
	for (const kind of Object.keys(NODE_DEFINITIONS)) if (isCustomContentId(kind)) delete NODE_DEFINITIONS[kind];
	for (const [kind, base] of Object.entries(BASE_MOD_CONTENT.nodes)) replaceEntries(NODE_DEFINITIONS[kind], base);
	replaceEntries(NODE_CAPABILITIES, BASE_MOD_CONTENT.capabilities);
	replaceEntries(RECIPES, BASE_MOD_CONTENT.recipes);
	replaceEntries(RECIPE_GROUPS, BASE_MOD_CONTENT.groups);
	RESEARCH_PROJECTS.length = BASE_MOD_CONTENT.research.length;
	const projects = new Map(RESEARCH_PROJECTS.map((project, index) => {
		replaceEntries(project, BASE_MOD_CONTENT.research[index]);
		return [project.id, project];
	}));
	if (mod) {
		for (const [id, value] of Object.entries(mod.resources)) {
			if (!value) continue;
			const item = id;
			if (value.name !== void 0) ITEM_NAMES[item] = value.name;
			if (value.color !== void 0) ITEM_COLORS[item] = parseInt(value.color.slice(1), 16);
		}
		for (const [id, patch] of Object.entries(mod.nodes)) {
			if (!patch) continue;
			const kind = id;
			if (patch.template) {
				NODE_DEFINITIONS[kind] = {
					...structuredClone(BASE_MOD_CONTENT.nodes[patch.template]),
					kind
				};
				NODE_CAPABILITIES[kind] = structuredClone(BASE_MOD_CONTENT.capabilities[patch.template]);
				if (BASE_MOD_CONTENT.groups[patch.template]) RECIPE_GROUPS[kind] = [...BASE_MOD_CONTENT.groups[patch.template]];
			}
			const definition = NODE_DEFINITIONS[kind];
			for (const key of [
				"name",
				"description",
				"icon",
				"accentCss",
				"input",
				"output",
				"unlockResearch"
			]) if (patch[key] !== void 0) Object.assign(definition, { [key]: structuredClone(patch[key]) });
			if (patch.accentCss) definition.accent = parseInt(patch.accentCss.slice(1), 16);
			if (patch.resourceItem && !patch.output) definition.output = [patch.resourceItem];
			for (const key of [
				"inputCapacity",
				"multiInput",
				"multiOutput",
				"worldObstacle"
			]) if (patch[key] !== void 0) Object.assign(NODE_CAPABILITIES[kind], { [key]: patch[key] });
			if (patch.capacity !== void 0) NODE_CAPABILITIES[kind].defaultCapacity = patch.capacity;
			if (patch.recipeIds) RECIPE_GROUPS[kind] = [...patch.recipeIds];
		}
		for (const [id, patch] of Object.entries(mod.recipes)) if (isCustomContentId(id)) RECIPES[id] = {
			...structuredClone(patch),
			id
		};
		else Object.assign(RECIPES[id], structuredClone(patch));
		for (const [id, patch] of Object.entries(mod.research)) {
			const project = projects.get(id);
			if (project) Object.assign(project, structuredClone(patch));
			else RESEARCH_PROJECTS.push({
				id,
				name: id,
				category: "Mod research",
				description: "",
				unlock: "",
				costs: {},
				...structuredClone(patch)
			});
		}
	}
	if (!mod) {
		applyBotUpgradeCatalog(RESEARCH_PROJECTS);
		NODE_DEFINITIONS.filter.unlockResearch = "sortingTools";
		const wasteHandling = projects.get("sortingTools");
		if (wasteHandling) wasteHandling.unlock = "Unlocks the Filter and Waste Bin.";
		const precisionControl = projects.get("precisionControl");
		if (precisionControl) precisionControl.description = "Make Controllers, Servo Pistons, and Circuit C. This also unlocks the Filter, Waste Bin, and Iron Plate recovery from Metallic Fines.";
	}
	refreshResearchLookup();
	FILTERABLE_ITEMS.splice(0, FILTERABLE_ITEMS.length, ...Object.keys(ITEM_NAMES).filter((item) => item !== "power" && item !== "forest-growth"));
	BUILDABLE_NODES.splice(0, BUILDABLE_NODES.length, ...Object.values(NODE_DEFINITIONS).filter((node) => !node.hidden));
	setActiveModRules(mod);
}
//#endregion
//#region src/mods/modValidation.ts
var SOCKET_FAMILIES = [
	"FLUID",
	"WASTE",
	"ANY",
	"RESOURCE",
	"METAL",
	"PLATE",
	"GEAR",
	"CORE",
	"ROBOT_FRAME",
	"ROBOT_WEAPON",
	"ATTACK_POWER",
	"POWER"
];
var RULE_LIMITS = {
	cableTravelMs: [100, 6e4],
	cableLaunchMs: [50, 6e4],
	roadTransferMs: [100, 6e5],
	constructionMultiplier: [0, 100],
	forestRegenMs: [100, 36e5],
	mapResourceMultiplier: [.1, 100],
	mapWidthMultiplier: [1, 4],
	mapHeightMultiplier: [1, 4],
	worldGridSize: [11, 21]
};
var nodeNumbers = {
	constructionMs: [0, 36e5],
	cycleMultiplier: [.01, 100],
	capacity: [1, 1e6],
	inputCapacity: [1, 1e6],
	maxInputConnections: [0, 1e3],
	maxOutputConnections: [0, 1e3],
	resourceCapacity: [1, 1e8],
	obstructionScale: [.25, 2]
};
var fail = (path, reason) => {
	throw new Error(`${path}: ${reason}`);
};
function object(value, path) {
	if (!value || typeof value !== "object" || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) fail(path, "expected a settings object.");
	return value;
}
function keys(value, allowed, path) {
	for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(`${path}.${key}`, "unknown setting.");
}
function string(value, path, max = 240, empty = true) {
	if (typeof value !== "string" || value.length > max || !empty && !value.trim()) fail(path, `use ${empty ? "at most" : "1–"}${max} characters.`);
}
function number$1(value, path, range, integer = false) {
	if (typeof value !== "number" || !Number.isFinite(value) || value < range[0] || value > range[1] || integer && !Number.isInteger(value)) fail(path, `use ${integer ? "a whole number" : "a number"} between ${range[0]} and ${range[1]}.`);
}
function color(value, path) {
	if (typeof value !== "string" || !/^#[a-f\d]{6}$/i.test(value)) fail(path, "choose a six-digit color.");
}
function reference(value, catalog, path, empty = false) {
	if (empty && value === "") return;
	if (typeof value !== "string" || !Object.hasOwn(catalog, value)) fail(path, "unknown base-game entry.");
}
function references(value, catalog, path) {
	if (!Array.isArray(value) || value.length > 200) fail(path, "use a list of at most 200 entries.");
	value.forEach((id, index) => reference(id, catalog, `${path}[${index}]`));
	if (new Set(value).size !== value.length) fail(path, "remove duplicate entries.");
}
function bag(value, items, path, requireOutput = false) {
	const entries = object(value, path);
	for (const [id, count] of Object.entries(entries)) {
		reference(id, items, path);
		number$1(count, `${path}.${id}`, [1, 1e6], true);
	}
	if (requireOutput && !Object.keys(entries).length) fail(path, "add at least one product.");
}
function catalogEntries(value, base, path) {
	const entries = Object.entries(object(value, path));
	for (const [id] of entries) if (!isCustomContentId(id)) reference(id, base, path);
	return entries;
}
function validateRules(value, allowed, path) {
	const rules = object(value, path);
	keys(rules, [...allowed], path);
	for (const [key, setting] of Object.entries(rules)) {
		if (key === "worldGridSize" && !isWorldGridSize(setting)) fail(`${path}.World map size`, "choose an odd size from 11×11 to 21×21.");
		number$1(setting, `${path}.${key}`, RULE_LIMITS[key]);
	}
}
function validateWorldSpawn(value, custom, path) {
	const rule = object(value, path);
	keys(rule, [
		"mode",
		"minTier",
		"maxTier",
		"chance",
		"count",
		"region"
	], path);
	if (rule.mode !== void 0 && rule.mode !== "add" && (custom || rule.mode !== "replace")) fail(`${path}.mode`, custom ? "custom entries use add." : "choose add or replace.");
	const minTier = rule.minTier ?? 1;
	const maxTier = rule.maxTier ?? WORLD_SPAWN_MAX_TIER;
	for (const key of ["minTier", "maxTier"]) if (rule[key] !== void 0) number$1(rule[key], `${path}.${key}`, [1, WORLD_SPAWN_MAX_TIER], true);
	if (minTier > maxTier) fail(path, "minimum map tier must be at most the maximum map tier.");
	if (rule.chance !== void 0) number$1(rule.chance, `${path}.chance`, [0, 1]);
	if (rule.count !== void 0) number$1(rule.count, `${path}.count`, [1, 8], true);
	if (rule.region !== void 0) reference(rule.region, WORLD_SPAWN_REGIONS, `${path}.region`);
}
/** Reject unknown keys, non-finite values, bad references, and research dependency cycles before mutation. */
function validateMod(input) {
	let mod = object(input, "Mod");
	keys(mod, [
		"version",
		"name",
		"author",
		"description",
		"resources",
		"nodes",
		"recipes",
		"research",
		"rules",
		"profiles"
	], "Mod");
	if (mod.version !== 1) fail("Mod version", "this game supports version 1 mod packs.");
	string(mod.name, "Mod name", 80, false);
	string(mod.author, "Author", 80);
	string(mod.description, "Description", 2e3);
	const rawNodes = object(mod.nodes, "Nodes");
	if (Object.hasOwn(rawNodes, "slagHopper") || Object.hasOwn(rawNodes, "wasteLink")) {
		const { slagHopper, wasteLink, ...nodes } = rawNodes;
		if (!Object.hasOwn(nodes, "wasteHopper")) nodes.wasteHopper = Object.hasOwn(rawNodes, "slagHopper") ? slagHopper : wasteLink;
		mod = {
			...mod,
			nodes
		};
	}
	const rawResearch = object(mod.research, "Research");
	if (Object.hasOwn(rawResearch, "resourceGolemSurvey")) {
		const { resourceGolemSurvey: _retiredGolemSurvey, ...research } = rawResearch;
		mod = {
			...mod,
			research
		};
	}
	const baseResearch = Object.fromEntries(BASE_MOD_CONTENT.research.map((p) => [p.id, p]));
	const resources = catalogEntries(mod.resources, BASE_MOD_CONTENT.names, "Resources");
	const nodes = catalogEntries(mod.nodes, BASE_MOD_CONTENT.nodes, "Nodes");
	const recipes = catalogEntries(mod.recipes, BASE_MOD_CONTENT.recipes, "Recipes");
	const research = catalogEntries(mod.research, baseResearch, "Research");
	const itemIds = {
		...BASE_MOD_CONTENT.names,
		...Object.fromEntries(resources)
	};
	const recipeIds = {
		...BASE_MOD_CONTENT.recipes,
		...Object.fromEntries(recipes)
	};
	const researchIds = {
		...baseResearch,
		...Object.fromEntries(research),
		[FINAL_CORE_PRODUCTION]: true
	};
	const families = /* @__PURE__ */ new Set([...SOCKET_FAMILIES, ...Object.keys(itemIds)]);
	for (const [id, raw] of resources) {
		const value = object(raw, id);
		keys(value, ["name", "color"], id);
		if (isCustomContentId(id) || value.name !== void 0) string(value.name, `${id} name`, 80, false);
		if (isCustomContentId(id) || value.color !== void 0) color(value.color, `${id} color`);
	}
	for (const [id, raw] of nodes) {
		const custom = isCustomContentId(id);
		const value = object(raw, id);
		keys(value, [
			"name",
			"description",
			"icon",
			"accentCss",
			"input",
			"output",
			"unlockResearch",
			"recipeIds",
			"multiInput",
			"multiOutput",
			"customSockets",
			"worldObstacle",
			"worldSpawn",
			...Object.keys(nodeNumbers),
			...custom ? [
				"template",
				"worldChance",
				"resourceItem"
			] : []
		], id);
		const template = custom ? value.template : id;
		if (custom && !Object.values(MOD_NODE_TEMPLATES).some((group) => group.includes(template))) fail(id, "choose a supported node template.");
		const world = custom && MOD_NODE_TEMPLATES.obstructions.includes(template);
		if (value.worldSpawn !== void 0) {
			if (!supportsWorldSpawn(template)) fail(id, "this entry does not support map spawn rules.");
			validateWorldSpawn(value.worldSpawn, custom, `${id} spawn rule`);
		}
		if (value.worldChance !== void 0) {
			if (!world) fail(id, "map frequency applies to natural reserves.");
			number$1(value.worldChance, `${id} map frequency`, [0, 1]);
		}
		if (value.resourceItem !== void 0) {
			if (!world) fail(id, "the reserve material applies to natural reserves.");
			reference(value.resourceItem, itemIds, `${id} reserve material`);
		}
		for (const key of [
			"name",
			"description",
			"icon"
		]) if (custom && key === "name" || value[key] !== void 0) string(value[key], `${id} ${key}`, key === "description" ? 2e3 : key === "icon" ? 8 : 80, key === "description");
		if (value.accentCss !== void 0) color(value.accentCss, id);
		if (value.unlockResearch !== void 0) reference(value.unlockResearch, researchIds, `${id} unlock`, true);
		for (const key of ["input", "output"]) if (value[key] !== void 0) {
			const list = value[key];
			if (!Array.isArray(list) || list.length > 16 || list.some((item) => !families.has(item))) fail(`${id} ${key}`, "choose at most 16 valid connection types.");
		}
		for (const key of [
			"multiInput",
			"multiOutput",
			"customSockets",
			"worldObstacle"
		]) if (value[key] !== void 0 && typeof value[key] !== "boolean") fail(`${id} ${key}`, "expected on or off.");
		for (const [key, range] of Object.entries(nodeNumbers)) if (value[key] !== void 0) number$1(value[key], `${id} ${key}`, range, !["cycleMultiplier", "obstructionScale"].includes(key));
		if (value.recipeIds !== void 0) {
			if (BASE_MOD_CONTENT.capabilities[template].behavior !== "recipe") fail(id, "recipes can only be assigned to recipe-processing machines.");
			references(value.recipeIds, recipeIds, `${id} recipes`);
		}
	}
	for (const [id, raw] of recipes) {
		const custom = isCustomContentId(id);
		const value = object(raw, id);
		keys(value, [
			"name",
			"inputs",
			"outputs",
			"cycleMs",
			"unlockResearch",
			"recovery",
			"chanceOutputs"
		], id);
		if (custom || value.name !== void 0) string(value.name, `${id} name`, 80, false);
		if (custom || value.inputs !== void 0) bag(value.inputs, itemIds, `${id} ingredients`);
		if (custom || value.outputs !== void 0) bag(value.outputs, itemIds, `${id} products`, true);
		if (custom || value.cycleMs !== void 0) number$1(value.cycleMs, `${id} cycle time`, [100, 36e5], true);
		if (value.unlockResearch !== void 0) reference(value.unlockResearch, researchIds, `${id} unlock`, true);
		if (value.recovery !== void 0 && typeof value.recovery !== "boolean") fail(id, "recovery must be on or off.");
		if (value.chanceOutputs !== void 0) {
			if (!Array.isArray(value.chanceOutputs) || value.chanceOutputs.length > 16) fail(id, "use at most 16 chance products.");
			for (const rawChance of value.chanceOutputs) {
				const chance = object(rawChance, id);
				keys(chance, [
					"item",
					"amount",
					"probability"
				], id);
				reference(chance.item, itemIds, id);
				number$1(chance.amount, id, [1, 1e6], true);
				number$1(chance.probability, id, [0, 1]);
			}
		}
	}
	const byId = new Map(BASE_MOD_CONTENT.research.map((p) => [p.id, { ...p }]));
	for (const [id, raw] of research) {
		const custom = isCustomContentId(id);
		const value = object(raw, id);
		keys(value, [
			"name",
			"description",
			"unlock",
			"costs",
			"prerequisite",
			"prerequisites",
			"costGrowth",
			"repeatable"
		], id);
		for (const key of [
			"name",
			"description",
			"unlock"
		]) if (custom && key === "name" || value[key] !== void 0) string(value[key], `${id} ${key}`, key === "name" ? 80 : 2e3, key !== "name");
		if (custom || value.costs !== void 0) bag(value.costs, itemIds, `${id} costs`, custom);
		if (value.prerequisite !== void 0) reference(value.prerequisite, researchIds, id, true);
		if (value.prerequisites !== void 0) references(value.prerequisites, researchIds, id);
		if (value.costGrowth !== void 0) number$1(value.costGrowth, id, [1, 10]);
		if (value.repeatable !== void 0 && typeof value.repeatable !== "boolean") fail(id, "repeatable must be on or off.");
		byId.set(id, Object.assign(byId.get(id) ?? {
			id,
			name: "",
			category: "Mod research",
			description: "",
			unlock: "",
			costs: {}
		}, value));
	}
	const visiting = /* @__PURE__ */ new Set(), visited = /* @__PURE__ */ new Set();
	const visit = (id) => {
		if (visiting.has(id)) fail("Research", `dependency cycle at ${id}.`);
		if (visited.has(id)) return;
		visiting.add(id);
		const p = byId.get(id);
		for (const dependency of [p?.prerequisite, ...p?.prerequisites ?? []]) if (dependency) visit(dependency);
		visiting.delete(id);
		visited.add(id);
	};
	byId.forEach((p) => visit(p.id));
	validateRules(mod.rules, [...MAP_RULE_KEYS, ...CONNECTION_RULE_KEYS], "Game settings");
	if (mod.profiles !== void 0) {
		const profiles = object(mod.profiles, "Profiles");
		keys(profiles, ["maps", "connections"], "Profiles");
		for (const [category, raw] of Object.entries(profiles)) {
			const group = object(raw, category);
			keys(group, ["selected", "entries"], category);
			const entries = object(group.entries, `${category} presets`);
			if (group.selected !== void 0) reference(group.selected, entries, `${category} selected preset`);
			for (const [id, rawEntry] of Object.entries(entries)) {
				if (!isCustomContentId(id)) fail(category, "invalid preset ID.");
				const entry = object(rawEntry, id);
				keys(entry, ["name", "rules"], id);
				string(entry.name, `${id} name`, 80, false);
				validateRules(entry.rules, category === "maps" ? MAP_RULE_KEYS : CONNECTION_RULE_KEYS, id);
			}
		}
	}
	return structuredClone(mod);
}
//#endregion
//#region src/mods/modRuntime.ts
function applyModNames(state) {
	for (const node of [...Object.values(state.sectors).flatMap((s) => s.nodes), ...(state.factoryTemplates ?? []).flatMap((t) => t.nodes)]) {
		const replacement = state.mod?.nodes[node.kind]?.name;
		if (replacement !== void 0) {
			node.modBaseName ??= node.name;
			node.name = replacement;
		} else if (node.modBaseName !== void 0) {
			node.name = node.modBaseName;
			delete node.modBaseName;
		}
	}
}
/** Inspect a prospective catalog without changing the factory or removing its cables. */
function modCompatibilityError(state, mod) {
	activateMod(mod);
	try {
		const research = state.research;
		const payments = {
			...research.projectContributions,
			...research.selected ? { [research.selected]: research.contributed } : {}
		};
		const paidProject = Object.entries(payments).find(([id, bag]) => isCustomContentId(id) && !getResearchProject(id) && Object.values(bag).some((count) => (count ?? 0) > 0));
		if (paidProject) return `Research has already received payment for ${paidProject[0]}. Keep that project in the mod.`;
		const missingItem = (item) => isCustomContentId(item) && !Object.hasOwn(ITEM_NAMES, item);
		const missingStock = (bag) => Object.entries(bag ?? {}).find(([item, count]) => (count ?? 0) > 0 && missingItem(item))?.[0];
		const reserved = [state.globalPool, ...Object.values(payments)].map(missingStock).find(Boolean) ?? state.inFlightTransfers?.find((transfer) => missingItem(transfer.item))?.item;
		if (reserved) return `This factory still holds or is moving ${reserved}. Keep that item in the mod until it is used.`;
		for (const sector of [...Object.values(state.sectors), ...(state.factoryTemplates ?? []).map((t) => ({
			...t,
			id: `template ${t.name}`
		}))]) {
			const nodes = new Map(sector.nodes.map((node) => [node.id, node]));
			const incoming = /* @__PURE__ */ new Map();
			const outgoing = /* @__PURE__ */ new Map();
			for (const cable of sector.connections) {
				if (cable.item && missingItem(cable.item)) return `A cable on ${sector.id} uses ${cable.item}. Disconnect it before removing the item.`;
				if (!incoming.has(cable.to)) incoming.set(cable.to, []);
				if (!outgoing.has(cable.from)) outgoing.set(cable.from, []);
				incoming.get(cable.to).push(cable);
				outgoing.get(cable.from).push(cable);
			}
			for (const node of sector.nodes) {
				if (!Object.hasOwn(NODE_DEFINITIONS, node.kind)) return `${node.name} on ${sector.id} uses a node type this mod would remove.`;
				if (isCustomContentId(node.kind) && state.mod?.nodes[node.kind]?.template !== mod?.nodes[node.kind]?.template) return `${node.name} on ${sector.id} uses a different template. Keep its original template or create a new node type.`;
				if (node.recipeId && isCustomContentId(node.recipeId) && !Object.hasOwn(RECIPES, node.recipeId)) return `Change the recipe on ${node.name} before removing it.`;
				if (node.batch?.recipeId && isCustomContentId(node.batch.recipeId) && !Object.hasOwn(RECIPES, node.batch.recipeId)) return `Finish the current batch on ${node.name} before removing its recipe.`;
				const item = [
					node.resourceItem,
					node.filterItem,
					node.tributeItem
				].find((value) => value && missingItem(value)) ?? [
					node.input,
					node.output,
					node.batch?.outputs
				].map(missingStock).find(Boolean);
				if (item) return `${node.name} on ${sector.id} still uses ${item}. Keep that item in the mod until it is cleared.`;
				const patch = mod?.nodes[node.kind];
				const inputs = incoming.get(node.id) ?? [];
				const outputs = outgoing.get(node.id) ?? [];
				if (patch?.maxInputConnections !== void 0 && inputs.length > patch.maxInputConnections || patch?.maxOutputConnections !== void 0 && outputs.length > patch.maxOutputConnections) return `${node.name} on ${sector.id} has more cables than this mod allows. Remove the extra cables first.`;
				for (const [direction, cables] of [["input", inputs], ["output", outputs]]) if (patch?.[direction === "input" ? "multiInput" : "multiOutput"] === false) {
					const counts = /* @__PURE__ */ new Map();
					for (const cable of cables) {
						const port = (direction === "input" ? cable.toPort : cable.fromPort) ?? 0;
						counts.set(port, (counts.get(port) ?? 0) + 1);
					}
					if ([...counts.values()].some((count) => count > 1)) return `${node.name} on ${sector.id} has a shared ${direction} socket. Remove its extra cables first.`;
				}
			}
			for (const cable of sector.connections) {
				const source = nodes.get(cable.from), target = nodes.get(cable.to);
				if (!source || !target) continue;
				const output = getEffectiveNodeOutputFamilies(source)[cable.fromPort ?? 0];
				const input = getEffectiveNodeInputFamilies(target, state.research.completed)[cable.toPort ?? 0];
				if (!output || !input || !portFamiliesCompatible(source, cable.fromPort ?? 0, target, cable.toPort ?? 0, state.research.completed)) return `The cable from ${source.name} to ${target.name} on ${sector.id} conflicts with these settings. Disconnect it before applying.`;
			}
		}
		return;
	} finally {
		activateMod(state.mod);
	}
}
//#endregion
//#region src/simulation/goblinTribute.ts
var TRIBUTE_CYCLE_MS = 5e3;
function getTributeItems(state, camp) {
	if (camp?.lizardSettlement) return ["mythril"];
	return [
		"iron",
		"copper",
		"stone",
		"wood"
	];
}
var tributeAmount = (camp) => getMonsterSettlementDefinition(camp).tributePerCycle;
var tributeMaterial = (camp) => camp.lizardSettlement ? "mythril" : camp.tributeItem === "mythril" ? "iron" : camp.tributeItem ?? "iron";
var tributeCapacity = (camp) => camp.lizardSettlement ? getDwarvenSettlement(camp).capacity : 100;
var isCampFullySuppressed = (camp) => Boolean(camp?.suppressed && (camp.campStrength ?? 25) <= 10);
function createGoblinTribute(camp, nodes, field) {
	if (!isCampFullySuppressed(camp)) return void 0;
	const node = {
		id: `goblin-tribute-${camp.id}`,
		kind: "goblinTribute",
		name: "Tribute",
		tributeCampId: camp.id,
		lizardSettlement: camp.lizardSettlement,
		settlementMapTier: camp.settlementMapTier,
		tributeItem: tributeMaterial(camp),
		x: camp.x,
		y: camp.y,
		rotation: 0,
		input: {},
		output: {},
		progressMs: 0,
		cycleMs: TRIBUTE_CYCLE_MS,
		capacity: tributeCapacity(camp),
		constructedAt: 0,
		constructionMs: 0
	};
	const reserved = nodes.map((other) => other.kind === "monster-camp" ? {
		...other,
		campStrength: 100
	} : other);
	for (let ring = 0; ring < 8; ring++) for (let step = 0; step < 32; step++) {
		const distance = (camp.obstructionMaxRadius ?? 600) + 220 + ring * 160;
		const angle = step * Math.PI * 2 / 32;
		node.x = camp.x + Math.cos(angle) * distance;
		node.y = camp.y + Math.sin(angle) * distance;
		if (canPlaceNode(node, reserved, field)) return node;
	}
}
function produceGoblinTribute(state, node, camp, dt) {
	if (!camp || !isCampFullySuppressed(camp)) {
		node.progressMs = 0;
		return;
	}
	const item = tributeMaterial(camp);
	node.tributeItem = item;
	if (!getTributeItems(state, camp).includes(item)) {
		node.progressMs = 0;
		return;
	}
	const amount = tributeAmount(camp);
	const capacity = tributeCapacity(camp);
	node.capacity = capacity;
	const occupied = Object.values(node.output).reduce((sum, count) => sum + (count ?? 0), 0);
	if (occupied >= capacity) return;
	node.progressMs += dt;
	if (node.progressMs < 5e3) return;
	node.progressMs %= TRIBUTE_CYCLE_MS;
	const produced = Math.min(amount, capacity - occupied);
	node.output[item] = (node.output[item] ?? 0) + produced;
	state.extracted ??= {};
	state.extracted[item] = (state.extracted[item] ?? 0) + produced;
	if (camp.lizardSettlement && item === "mythril" && produced > 0) state.dwarvenMythrilProduced = true;
}
//#endregion
//#region src/simulation/worldRules.ts
var usesNewWorldRules = (state) => state.worldRulesVersion === 2;
function guardedResourceAccessible(node, nodes) {
	return !node.guardedCampId || isCampFullySuppressed(nodes.find((camp) => camp.id === node.guardedCampId && camp.kind === "monster-camp"));
}
function syncGuardedResources(sector) {
	const camps = new Map(sector.nodes.filter((node) => node.kind === "monster-camp").map((camp) => [camp.id, camp]));
	for (const camp of camps.values()) camp.guardedDepositId = void 0;
	for (const node of sector.nodes) if (node.guardedCampId) {
		const owner = camps.get(node.guardedCampId);
		node.guardedLocked = !isCampFullySuppressed(owner);
		if (owner) owner.guardedDepositId = node.id;
	}
}
function lakeIntakeLimit(state) {
	if (!usesNewWorldRules(state)) return 2;
	const research = state.research.completed;
	return research.includes("fluidLink6") || research.includes("fluidLink7") ? 4 : research.includes("fluidLink5") ? 3 : 2;
}
//#endregion
//#region src/simulation/guardedResources.ts
var refillReceipts = /* @__PURE__ */ new WeakMap();
function regenerateGuardedResources(state, sector, dt) {
	const multiplier = (state.research.completed.includes("mineralRegeneration2") ? 2 : 1) * (1 + .2 * (state.research.repeatableCompletions?.mineralRegenerationRate ?? 0)) * (1 + endgameRank(state, "resourceRegeneration"));
	for (const deposit of sector.nodes) {
		if (!deposit.guardedCampId || !guardedResourceAccessible(deposit, sector.nodes)) continue;
		const camp = sector.nodes.find((node) => node.id === deposit.guardedCampId);
		const room = Math.max(0, (deposit.resourceCapacity ?? 0) - (deposit.resourceRemaining ?? 0));
		if (!room) {
			deposit.regenMs = 0;
			deposit.guardedRegenCarry = 0;
			continue;
		}
		deposit.regenMs = (deposit.regenMs ?? 0) + dt;
		const cycles = Math.floor(deposit.regenMs / 5e3);
		deposit.regenMs %= 5e3;
		const credit = (deposit.guardedRegenCarry ?? 0) + cycles * tributeAmount(camp) * multiplier;
		const restored = Math.min(room, Math.floor(credit + 1e-9));
		deposit.resourceRemaining = (deposit.resourceRemaining ?? 0) + restored;
		if (restored > 0) refillReceipts.set(deposit, {
			amount: restored,
			atMs: state.playTimeMs
		});
		deposit.guardedRegenCarry = restored === room ? 0 : credit - restored;
		if (restored === room) deposit.regenMs = 0;
	}
}
function isDwarvenGuardedDeposit(node, sector) {
	return Boolean(node.guardedCampId && node.resourceItem === "mythril" && sector.nodes.some((camp) => camp.id === node.guardedCampId && camp.lizardSettlement));
}
//#endregion
//#region src/simulation/nodeLayoutCopy.ts
/** Retain configuration, not paid or transient work. Callers deep-clone the layout. */
function freshLayoutNode(node) {
	return {
		...node,
		input: {},
		output: {},
		batch: void 0,
		growthCredit: 0,
		outputQueue: [],
		inputQueue: [],
		filterBlocked: void 0,
		progressMs: 0,
		miningProgress: void 0,
		transferProgressMs: void 0,
		researchConsumption: void 0
	};
}
//#endregion
//#region src/simulation/factoryTemplateRuntime.ts
var clone$2 = (value) => structuredClone(value);
/** Saved layout construction is independent of the main simulation loop. */
var FactoryTemplateRuntime = class {
	getState;
	checkpoint;
	publish;
	makeId;
	constructor(getState, checkpoint, publish, makeId) {
		this.getState = getState;
		this.checkpoint = checkpoint;
		this.publish = publish;
		this.makeId = makeId;
	}
	get state() {
		return this.getState();
	}
	getSector() {
		return this.state.sectors[this.state.activeSectorId];
	}
	saveFactoryTemplate(name, ids) {
		if (!this.state.research.completed.includes("factoryTemplates")) return false;
		const nodes = this.getSector().nodes.filter((n) => ids.includes(n.id) && !n.landmark && isPlayerMovableNode(n.kind) && !getNodeCapabilities(n.kind).globallyUnique && !getNodeCapabilities(n.kind).pairedSectorPlacement && !["storage", "inventory"].includes(n.kind));
		if (!nodes.length || !name.trim()) return false;
		const minX = Math.min(...nodes.map((n) => n.x)), minY = Math.min(...nodes.map((n) => n.y)), selected = new Set(nodes.map((n) => n.id));
		const template = {
			name: name.trim().slice(0, 40),
			nodes: nodes.map((n) => ({
				...clone$2(freshLayoutNode(n)),
				x: n.x - minX,
				y: n.y - minY,
				disabled: false,
				protected: false
			})),
			connections: clone$2(this.getSector().connections.filter((c) => selected.has(c.from) && selected.has(c.to)))
		};
		this.checkpoint();
		const templates = this.state.factoryTemplates ??= [];
		const index = templates.findIndex((t) => t.name === template.name);
		if (index < 0) templates.push(template);
		else templates[index] = template;
		this.publish();
		return true;
	}
	getTemplatePreview(index, x, y) {
		const t = this.state.factoryTemplates?.[index];
		if (!t?.nodes.length || !this.state.research.completed.includes("factoryTemplates")) return void 0;
		const nodes = t.nodes.map((n, i) => ({
			...clone$2(freshLayoutNode(n)),
			id: `__template-${i}`,
			x: x + n.x,
			y: y + n.y
		}));
		const map = new Map(t.nodes.map((n, i) => [n.id, nodes[i].id]));
		const connections = t.connections.map((c) => ({
			...c,
			from: map.get(c.from),
			to: map.get(c.to)
		}));
		const field = getWorldFieldSize(this.state), placed = [...this.getSector().nodes];
		let valid = true;
		for (const node of nodes) {
			const unlock = NODE_DEFINITIONS[node.kind].unlockResearch;
			const recipeId = node.recipeId;
			const recipeUnavailable = recipeId && (!RECIPE_GROUPS[node.kind]?.includes(recipeId) || !isRecipeUnlocked(recipeId, this.state.research.completed, this.state.research.legacyHalfRecipesUnlocked) || !worldRecipeAllowed(recipeId, this.state));
			if (node.landmark || !isPlayerMovableNode(node.kind) || getNodeCapabilities(node.kind).pairedSectorPlacement || unlock && !this.state.research.unlocked.includes(unlock) || recipeUnavailable || !canPlaceNode(node, placed, field)) valid = false;
			placed.push(node);
		}
		for (const c of connections) {
			const from = nodes.find((n) => n.id === c.from), to = nodes.find((n) => n.id === c.to);
			if (!portFamiliesCompatible(from, c.fromPort ?? 0, to, c.toPort ?? 0, this.state.research.completed) || connectionBlockedByWorld(from, to, {
				fromPort: c.fromPort ?? 0,
				toPort: c.toPort ?? 0
			}, placed)) valid = false;
		}
		return {
			nodes,
			connections,
			valid
		};
	}
	placeFactoryTemplate(index, x, y) {
		const p = this.getTemplatePreview(index, x, y);
		if (!p?.valid) return false;
		this.checkpoint();
		const ids = new Map(p.nodes.map((n) => [n.id, this.makeId(n.kind)]));
		this.getSector().nodes.push(...p.nodes.map((n) => ({
			...n,
			id: ids.get(n.id),
			constructedAt: Date.now(),
			constructionMs: 1500
		})));
		applyCartUpgrades(this.state);
		this.getSector().connections.push(...p.connections.map((c) => ({
			...c,
			id: this.makeId("cable"),
			from: ids.get(c.from),
			to: ids.get(c.to),
			batchCredit: 0,
			createdAt: Date.now()
		})));
		this.publish();
		return true;
	}
};
//#endregion
//#region src/simulation/roadCommandRuntime.ts
/** Direction changes own the pair transaction; placement and dispatch stay with their existing owners. */
var RoadCommandRuntime = class {
	getState;
	checkpoint;
	cancelTransfers;
	publish;
	constructor(getState, checkpoint, cancelTransfers, publish) {
		this.getState = getState;
		this.checkpoint = checkpoint;
		this.cancelTransfers = cancelTransfers;
		this.publish = publish;
	}
	get state() {
		return this.getState();
	}
	getSector() {
		const state = this.state;
		return state.sectors[state.activeSectorId];
	}
	getRoadReversalError(nodeId) {
		const sector = this.getSector();
		const road = sector.nodes.find((node) => node.id === nodeId && hasNodeBehavior(node.kind, "road"));
		const pairedSector = road?.pairedSectorId ? this.state.sectors[road.pairedSectorId] : void 0;
		const pair = pairedSector?.nodes.find((node) => node.id === road?.pairedRoadId);
		if (!road || !pair || !pairedSector || !hasNodeBehavior(pair.kind, "road")) return "The paired road endpoint is unavailable.";
		if (pair.pairedRoadId && pair.pairedRoadId !== road.id || pair.pairedSectorId && pair.pairedSectorId !== sector.id) return "The paired road endpoint belongs to another Road.";
	}
	reverseRoad(nodeId) {
		const road = this.getSector().nodes.find((node) => node.id === nodeId && hasNodeBehavior(node.kind, "road"));
		return road ? this.setRoadDirection(nodeId, road.roadMode === "import" ? "export" : "import") : false;
	}
	/** Either endpoint selects the single direction for this entire pair. */
	setRoadDirection(nodeId, direction) {
		if (direction !== "export" && direction !== "import") return false;
		const sector = this.getSector();
		const road = sector.nodes.find((node) => node.id === nodeId && hasNodeBehavior(node.kind, "road"));
		const pairedSector = road?.pairedSectorId ? this.state.sectors[road.pairedSectorId] : void 0;
		const pair = pairedSector?.nodes.find((node) => node.id === road?.pairedRoadId);
		if (!road || !pair || !pairedSector) return false;
		if (this.getRoadReversalError(nodeId)) return false;
		const pairedDirection = direction === "export" ? "import" : "export";
		if (road.roadMode === direction && pair.roadMode === pairedDirection) return true;
		this.checkpoint();
		for (const [owner, endpoint, mode] of [[
			sector,
			road,
			direction
		], [
			pairedSector,
			pair,
			pairedDirection
		]]) {
			const removed = new Set(owner.connections.filter((connection) => connection.from === endpoint.id || connection.to === endpoint.id).map((connection) => connection.id));
			this.cancelTransfers(removed);
			owner.connections = owner.connections.filter((connection) => !removed.has(connection.id));
			if (endpoint.roadMode !== mode) [endpoint.input, endpoint.output] = [endpoint.output, endpoint.input];
			endpoint.roadMode = mode;
			endpoint.progressMs = 0;
		}
		this.publish();
		return true;
	}
};
//#endregion
//#region src/simulation/roadMaterials.ts
var itemsIn = (bag) => Object.keys(bag).filter((item) => (bag[item] ?? 0) > 0);
var concrete = (family) => family && family in ITEM_NAMES ? family : family === "POWER" ? "power" : family === "ATTACK_POWER" ? SUPPRESSION_BOT : void 0;
var shared = (node) => hasNodeBehavior(node.kind, "buffer") || getNodeCapabilities(node.kind).passThrough;
var isRoadFluid = isFluidItem;
var key = (sector, node) => `${sector.id}/${node.id}`;
/** Infer material from wiring as well as stock, so empty buffers cannot hide a mixed feed. */
function roadMaterialState(state, sector, road) {
	const materials = /* @__PURE__ */ new Set();
	const members = /* @__PURE__ */ new Set();
	const indexes = /* @__PURE__ */ new Map();
	const find = (s, id) => {
		if (!indexes.has(s.id)) indexes.set(s.id, new Map(s.nodes.map((n) => [n.id, n])));
		return indexes.get(s.id).get(id);
	};
	const contents = (s, node, accepts = (_item) => true, inputs = true) => {
		members.add(key(s, node));
		for (const bag of inputs ? [node.input, node.output] : [node.output]) for (const item of itemsIn(bag)) if (accepts(item)) materials.add(item);
		if (inputs) {
			for (const transfer of state.inFlightTransfers ?? []) if (!transfer.cosmeticOnly && transfer.sectorId === s.id && transfer.to === node.id && accepts(transfer.item)) materials.add(transfer.item);
		}
	};
	const output = (s, node, port, accepts = (_item) => true, visiting = /* @__PURE__ */ new Set()) => {
		const signature = `${key(s, node)}/${port}`;
		if (visiting.has(signature)) return;
		members.add(key(s, node));
		const family = getEffectiveNodeOutputFamilies(node)[port];
		if (!family) return;
		const throughOutlet = (item) => accepts(item) && portFamilyAcceptsItem(family, item) && (node.kind !== "filter" || filterOutlet(node, item) === port);
		contents(s, node, throughOutlet, Boolean(shared(node)) || hasNodeBehavior(node.kind, "road"));
		const item = concrete(family);
		if (item && throughOutlet(item)) materials.add(item);
		if ((family === "ANY" || family === "WASTE") && node.recipeId) {
			const recipe = RECIPES[node.recipeId];
			for (const product of Object.keys(recipe?.outputs ?? {})) if (throughOutlet(product) && (family !== "WASTE" || WASTE_ITEMS.includes(product))) materials.add(product);
			for (const product of recipe?.chanceOutputs ?? []) if (throughOutlet(product.item)) materials.add(product.item);
		}
		if (hasNodeBehavior(node.kind, "road")) inspectRoad(s, node);
		else if (shared(node) && !item) for (const cable of s.connections.filter((c) => c.to === node.id)) {
			const source = find(s, cable.from);
			if (source && !roadVehicleError(source, node)) output(s, source, cable.fromPort ?? 0, throughOutlet, new Set(visiting).add(signature));
		}
	};
	const inspectedRoads = /* @__PURE__ */ new Set();
	const inspectRoad = (s, node) => {
		if (inspectedRoads.has(key(s, node))) return;
		inspectedRoads.add(key(s, node));
		contents(s, node);
		for (const cable of s.connections) {
			if (cable.to === node.id && node.roadMode === "export") {
				const source = find(s, cable.from);
				if (source && isCartKind(source.kind)) output(s, source, cable.fromPort ?? 0);
			}
			if (cable.from === node.id && node.roadMode === "import") {
				const target = find(s, cable.to);
				if (!target || !isCartKind(target.kind)) continue;
				const family = getEffectiveNodeInputFamilies(target, state.research.completed)[cable.toPort ?? 0];
				const item = concrete(family);
				if (item) materials.add(item);
				contents(s, target);
				for (const incoming of s.connections.filter((c) => c.to === target.id)) {
					const source = find(s, incoming.from);
					if (source) output(s, source, incoming.fromPort ?? 0);
				}
			}
		}
		const pairedSector = node.pairedSectorId ? state.sectors[node.pairedSectorId] : void 0;
		const pair = pairedSector && node.pairedRoadId ? find(pairedSector, node.pairedRoadId) : void 0;
		if (pair && pairedSector) inspectRoad(pairedSector, pair);
	};
	inspectRoad(sector, road);
	const cargo = [...new Set([...materials].map(cargoMaterial))];
	return {
		materials: cargo,
		mixed: cargo.length > 1,
		fluid: road.kind === "fluidRoad" || cargo.some(isRoadFluid),
		members
	};
}
function roadConnectionError(state, sector, cable, removed) {
	const connections = [...sector.connections.filter((c) => !removed.has(c.id)), cable];
	const candidateSector = {
		...sector,
		connections
	};
	const candidate = {
		...state,
		sectors: {
			...state.sectors,
			[sector.id]: candidateSector
		}
	};
	const source = sector.nodes.find((n) => n.id === cable.from);
	const target = sector.nodes.find((n) => n.id === cable.to);
	if (source?.kind === "fluidRoad" || target?.kind === "fluidRoad") return "Fluids cannot use roads. Produce and use them on the same map.";
	for (const s of Object.values(candidate.sectors)) for (const road of s.nodes.filter((n) => hasNodeBehavior(n.kind, "road"))) {
		const status = roadMaterialState(candidate, s, road);
		if (!(status.members.has(`${sector.id}/${cable.from}`) || status.members.has(`${sector.id}/${cable.to}`))) continue;
		if (status.fluid) return "Fluids cannot use roads. Produce and use them on the same map.";
		if (!status.mixed) continue;
		return `Roads carry one material. This connection would combine ${status.materials.map(materialTypeName).join(" and ")}. Use separate road feeds or Filters.`;
	}
}
function roadInputAccepts(state, sector, node, item) {
	if (!isCartKind(node.kind)) return true;
	for (const road of sector.nodes.filter((n) => n.kind === "road")) {
		if (!sector.connections.some((c) => road.roadMode === "export" && c.from === node.id && c.to === road.id || road.roadMode === "import" && c.from === road.id && c.to === node.id)) continue;
		if (isRoadFluid(item)) return false;
		const status = roadMaterialState(state, sector, road);
		if (status.mixed) return false;
		if (status.materials.length && status.materials[0] !== cargoMaterial(item)) return false;
	}
	return true;
}
//#endregion
//#region src/simulation/logisticsRoutes.ts
/** Logistics is routing geometry, not an extra timed delivery at every hop. */
function logisticsRoute(first, item, sector, completed, canReceive, index) {
	const nodes = index?.nodes ?? new Map(sector.nodes.map((node) => [node.id, node]));
	const outgoing = index?.outgoing ?? /* @__PURE__ */ new Map();
	if (!index) for (const cable of sector.connections) outgoing.set(cable.from, [...outgoing.get(cable.from) ?? [], cable]);
	const visit = (cable, seen) => {
		const from = nodes.get(cable.from), target = nodes.get(cable.to);
		if (!from || !target || target.disabled || seen.has(target.id) || !portFamiliesCompatible(from, cable.fromPort ?? 0, target, cable.toPort ?? 0, completed) || !inputPortAcceptsItem(target, cable.toPort ?? 0, item, completed)) return;
		if (from.kind === "filter" && (cable.fromPort ?? 0) !== filterOutlet(from, item)) return;
		const capabilities = getNodeCapabilities(target.kind), outputs = outgoing.get(target.id) ?? [];
		if (!capabilities.passThrough || target.processingPaused && NODE_DEFINITIONS[target.kind].category !== "Logistics" || !outputs.length) return canReceive(target, cable.toPort ?? 0) ? {
			connections: [cable],
			target,
			routers: []
		} : void 0;
		if (target.kind === "filter" && !canReceive(target, cable.toPort ?? 0)) return;
		if (target.kind === "merger" && !canReceive(target, cable.toPort ?? 0)) return;
		const path = new Set(seen).add(target.id);
		for (let offset = 0; offset < outputs.length; offset++) {
			const outputIndex = ((capabilities.alternatingOutputs ? target.alternator ?? 0 : 0) + offset) % outputs.length;
			const next = outputs[outputIndex];
			if (!portFamilyAcceptsItem(getEffectiveNodeOutputFamilies(target)[next.fromPort ?? 0] ?? "ANY", item)) continue;
			const route = visit(next, path);
			if (route) return {
				...route,
				connections: [cable, ...route.connections],
				routers: [{
					node: target,
					outputIndex
				}, ...route.routers]
			};
		}
	};
	return visit(first, /* @__PURE__ */ new Set([first.from]));
}
//#endregion
//#region src/simulation/simulationLookups.ts
/** Transient indexes for one simulation phase. Never saved or retained across edits. */
var SimulationLookups = class {
	state;
	sectors = /* @__PURE__ */ new Map();
	pending;
	constructor(state) {
		this.state = state;
	}
	sector(sector) {
		let index = this.sectors.get(sector);
		if (!index) {
			index = {
				nodes: /* @__PURE__ */ new Map(),
				connections: /* @__PURE__ */ new Map(),
				incoming: /* @__PURE__ */ new Map(),
				outgoing: /* @__PURE__ */ new Map()
			};
			for (const node of sector.nodes) index.nodes.set(node.id, node);
			const blocked = obstructedConnections(sector);
			for (const connection of sector.connections) {
				if (blocked.has(connection.id)) continue;
				index.connections.set(connection.id, connection);
				for (const [map, id] of [[index.incoming, connection.to], [index.outgoing, connection.from]]) {
					const list = map.get(id);
					if (list) list.push(connection);
					else map.set(id, [connection]);
				}
			}
			this.sectors.set(sector, index);
		}
		return index;
	}
	indexTransfer(transfer) {
		if (transfer.cosmeticOnly) return;
		let sector = this.pending.get(transfer.sectorId);
		if (!sector) this.pending.set(transfer.sectorId, sector = /* @__PURE__ */ new Map());
		let target = sector.get(transfer.to);
		if (!target) sector.set(transfer.to, target = {
			transfers: [],
			counts: {}
		});
		target.transfers.push(transfer);
		target.counts[transfer.item] = (target.counts[transfer.item] ?? 0) + (transfer.amount ?? 1);
	}
	target(sectorId, nodeId) {
		if (!this.pending) {
			this.pending = /* @__PURE__ */ new Map();
			for (const transfer of this.state.inFlightTransfers ?? []) this.indexTransfer(transfer);
		}
		return this.pending.get(sectorId)?.get(nodeId);
	}
	launched(transfer) {
		if (this.pending) this.indexTransfer(transfer);
	}
};
//#endregion
//#region src/simulation/transportRuntime.ts
var sum$1 = (bag) => Object.values(bag).reduce((a, b) => a + (b ?? 0), 0);
/** Physical delivery, refunds, launches and shared input readiness read the current factory on every call. */
var TransportRuntime = class {
	getState;
	makeId;
	event;
	lastExtractorDispatch = /* @__PURE__ */ new WeakMap();
	constructor(getState, makeId, event) {
		this.getState = getState;
		this.makeId = makeId;
		this.event = event;
	}
	get state() {
		return this.getState();
	}
	inputCapacity(node, item) {
		if (isCartKind(node.kind)) return Math.max(0, Math.min(modNode(node.kind)?.inputCapacity ?? Infinity, cartCapacity(node) - sum$1(node.output)));
		if (node.kind === "cornerChallenge") return node.cornerType === "foundry" ? FOUNDRY_INPUTS[item] ?? 0 : 100;
		if (node.kind === "road") return 0;
		if (modNode(node.kind)?.inputCapacity !== void 0) return modNode(node.kind).inputCapacity;
		if (node.kind === "forest" && hasForestryCapacity(this.state.research.completed)) return 20;
		if (node.kind === "monster-camp") return Math.max(5, getGoblinAttackRequirement(node));
		return getNodeCapabilities(node.kind).inputCapacity ?? 5;
	}
	inputUsesPerItemCapacity(node) {
		if (node.landmark === "unknown") return false;
		return Boolean(node.kind === "cornerChallenge" && node.cornerType === "foundry" || getNodeCapabilities(node.kind).perItemInputCapacity || node.recipeId && RECIPES[node.recipeId]);
	}
	inputOccupancy(node, item) {
		if (node.kind === "recycler") return item === "water" ? node.input.water ?? 0 : sum$1(node.input) - (node.input.water ?? 0);
		return this.inputUsesPerItemCapacity(node) ? node.input[item] ?? 0 : sum$1(node.input);
	}
	reservedInput(node, item, pending) {
		if (!pending) return 0;
		if (node.kind === "recycler") return item === "water" ? pending.counts.water ?? 0 : pending.transfers.reduce((total, transfer) => total + (transfer.item !== "water" ? transfer.amount ?? 1 : 0), 0);
		if (this.inputUsesPerItemCapacity(node)) return pending.counts[item] ?? 0;
		return pending.transfers.reduce((total, transfer) => total + (transfer.amount ?? 1), 0);
	}
	mergerItem(node, sector, lookups) {
		const stored = Object.keys({
			...node.input,
			...node.output
		}).find((item) => (node.input[item] ?? 0) + (node.output[item] ?? 0) > 0);
		if (stored) return stored;
		const pending = lookups.target(sector.id, node.id)?.transfers[0]?.item;
		if (pending) return pending;
		return lookups.sector(sector).incoming.get(node.id)?.find((connection) => connection.item)?.item;
	}
	selectRecyclerRecipeFromMaterial(node, item) {
		if (node.kind !== "recycler" || item === "water") return;
		const id = recyclerRecipeForMaterial(item, this.state.research.completed);
		if (!id || id === node.recipeId) return;
		node.recipeId = id;
		node.cycleMs = RECIPES[id].cycleMs;
		node.progressMs = 0;
	}
	canAcceptAtInputPort(node, port, item, sector, lookups, ignoredTransferId, routingPath = /* @__PURE__ */ new Set()) {
		if (node.kind === "cornerChallenge" && !cornerInputAllowed(sector, node)) return false;
		if (!inputPortAcceptsItem(node, port, item, this.state.research.completed)) return false;
		if (!roadInputAccepts(this.state, sector, node, item)) return false;
		if (port === 0 && node.kind === "recycler") {
			if (node.recipeId === recyclerRecipeForMaterial(item, this.state.research.completed)) return true;
			return !node.batch && !this.inputOccupancy(node, item) && !sum$1(node.output) && !lookups.target(sector.id, node.id)?.transfers.some((transfer) => transfer.id !== ignoredTransferId && transfer.item !== "water");
		}
		if (node.kind === "filter") {
			if (routingPath.has(node.id)) return false;
			return !this.filterBlockage(node, sector, lookups, new Set(routingPath).add(node.id), item);
		}
		if (modNodeTemplate(node.kind) === "splitter") {
			if (routingPath.has(node.id)) return false;
			const path = new Set(routingPath).add(node.id);
			const index = lookups.sector(sector);
			const incoming = lookups.target(sector.id, node.id);
			const delivering = incoming?.transfers.some((t) => t.id === ignoredTransferId && t.item === item) ? 1 : 0;
			const queued = (node.input[item] ?? 0) + (node.output[item] ?? 0) + (incoming?.counts[item] ?? 0) - delivering;
			let space = 0;
			const seen = /* @__PURE__ */ new Set();
			for (const cable of index.outgoing.get(node.id) ?? []) {
				const target = index.nodes.get(cable.to);
				if (!target || target.disabled || seen.has(target.id) || !this.canAcceptAtInputPort(target, cable.toPort ?? 0, item, sector, lookups, ignoredTransferId, path)) continue;
				seen.add(target.id);
				const pending = lookups.target(sector.id, target.id);
				space += Math.max(0, this.inputCapacity(target, item) - this.inputOccupancy(target, item) - this.reservedInput(target, item, pending));
			}
			return space > queued;
		}
		if (modNodeTemplate(node.kind) === "merger") {
			const retained = this.mergerItem(node, sector, lookups);
			return !retained || cargoMaterial(retained) === cargoMaterial(item);
		}
		return this.accepts(node, item);
	}
	filterBlockage(node, sector, lookups, path = /* @__PURE__ */ new Set([node.id]), candidate) {
		const index = lookups.sector(sector);
		const waiting = new Set(candidate ? [candidate] : []);
		for (const bag of [node.input, node.output]) for (const item of Object.keys(bag)) if ((bag[item] ?? 0) > 0) waiting.add(item);
		const collect = (id, seen, accepts = () => true) => {
			if (seen.has(id)) return;
			const next = new Set(seen).add(id);
			for (const edge of index.incoming.get(id) ?? []) {
				const source = index.nodes.get(edge.from);
				if (!source) continue;
				const family = getEffectiveNodeOutputFamilies(source)[edge.fromPort ?? 0];
				const throughThisOutlet = (item) => accepts(item) && Boolean(family && portFamilyAcceptsItem(family, item)) && (source.kind !== "filter" || (edge.fromPort ?? 0) === filterOutlet(source, item));
				for (const item of Object.keys(source.output)) if ((source.output[item] ?? 0) > 0 && throughThisOutlet(item)) waiting.add(item);
				if (getNodeCapabilities(source.kind).passThrough) collect(source.id, next, throughThisOutlet);
			}
		};
		collect(node.id, /* @__PURE__ */ new Set());
		for (const item of waiting) {
			const outlet = filterOutlet(node, item);
			if (!(index.outgoing.get(node.id) ?? []).filter((edge) => (edge.fromPort ?? 0) === outlet).some((edge) => logisticsRoute(edge, item, sector, this.state.research.completed, (target, port) => {
				if (!this.canAcceptAtInputPort(target, port, item, sector, lookups, void 0, path)) return false;
				const pending = lookups.target(sector.id, target.id);
				const reserved = this.reservedInput(target, item, pending);
				return this.inputOccupancy(target, item) + reserved < this.inputCapacity(target, item);
			}, index))) return outlet === selectedFilterPort(node) ? "selected" : "remainder";
		}
	}
	deliverTransfers(nowMs, sectorId) {
		const lookups = new SimulationLookups(this.state);
		const pending = this.state.inFlightTransfers ??= [];
		const remaining = [];
		const refunds = [];
		for (const transfer of pending) {
			if (sectorId && transfer.sectorId !== sectorId || transfer.arrivesAtMs > nowMs) {
				remaining.push(transfer);
				continue;
			}
			if (transfer.cosmeticOnly) continue;
			const sector = this.state.sectors[transfer.sectorId];
			const index = sector ? lookups.sector(sector) : void 0;
			const target = index?.nodes.get(transfer.to);
			const source = index?.nodes.get(transfer.from);
			const routeIds = transfer.routeConnectionIds ?? [transfer.connectionId];
			const connection = routeIds.every((id, position) => {
				const cable = index?.connections.get(id);
				const previous = position ? index?.connections.get(routeIds[position - 1]) : void 0;
				const routeNode = cable && index?.nodes.get(cable.from);
				return Boolean(cable && routeNode && !routeNode.disabled && (!position || previous?.to === cable.from) && (routeNode.kind !== "filter" || (cable.fromPort ?? 0) === filterOutlet(routeNode, transfer.item)));
			}) ? index?.connections.get(routeIds.at(-1)) : void 0;
			const occupied = target ? this.inputOccupancy(target, transfer.item) : 0;
			const validSocket = Boolean(target && connection && sector && this.canAcceptAtInputPort(target, connection.toPort ?? 0, transfer.item, sector, lookups, transfer.id));
			if (target && connection && validSocket && occupied + (transfer.amount ?? 1) <= this.inputCapacity(target, transfer.item)) {
				this.selectRecyclerRecipeFromMaterial(target, transfer.item);
				target.input[transfer.item] = (target.input[transfer.item] ?? 0) + (transfer.amount ?? 1);
				if (getNodeCapabilities(target.kind).behavior === "buffer" || target.landmark === "unknown") (target.inputQueue ??= []).push(...Array(transfer.amount ?? 1).fill(transfer.item));
			} else if (source) refunds.push({
				source,
				item: transfer.item,
				amount: transfer.amount ?? 1,
				port: transfer.sourcePort
			});
		}
		for (const { source, item, amount, port } of refunds.reverse()) returnOutput(source, item, amount, port);
		this.state.inFlightTransfers = remaining;
	}
	cancelTransfers(connectionIds) {
		const retained = [];
		for (const transfer of [...this.state.inFlightTransfers ?? []].reverse()) {
			if (!(transfer.routeConnectionIds ?? [transfer.connectionId]).some((id) => connectionIds.has(id))) {
				retained.push(transfer);
				continue;
			}
			if (transfer.cosmeticOnly) continue;
			const source = this.state.sectors[transfer.sectorId]?.nodes.find((node) => node.id === transfer.from);
			if (source) returnOutput(source, transfer.item, transfer.amount ?? 1, transfer.sourcePort);
			else if (usesNewWorldRules(this.state)) {
				this.state.globalPool ??= {};
				this.state.globalPool[transfer.item] = (this.state.globalPool[transfer.item] ?? 0) + (transfer.amount ?? 1);
			}
		}
		this.state.inFlightTransfers = retained.reverse();
	}
	resolveDeliveryRoute(connection, item, sector, lookups) {
		return logisticsRoute(connection, item, sector, this.state.research.completed, (destination, port) => {
			if (!this.canAcceptAtInputPort(destination, port, item, sector, lookups)) return false;
			const pending = lookups.target(sector.id, destination.id);
			const reserved = this.reservedInput(destination, item, pending);
			return this.inputOccupancy(destination, item) + reserved < this.inputCapacity(destination, item);
		}, lookups.sector(sector));
	}
	accepts(node, item) {
		if (needsRecipeSelection(node)) return false;
		if (hasNodeBehavior(node.kind, "big-hole")) return item === "stone" && (node.resourceRemaining ?? 0) > 0;
		if (node.kind === "forest") return item === "forest-growth" && this.state.research.completed.includes("treePlanter");
		if (getEffectiveNodeInputFamilies(node, this.state.research.completed).some((_family, port) => inputPortAcceptsItem(node, port, item, this.state.research.completed))) return true;
		const recipe = node.recipeId ? RECIPES[node.recipeId] : void 0;
		return recipe ? item in recipe.inputs : false;
	}
	routeSector(sector, nowMs = this.state.playTimeMs, lookups = new SimulationLookups(this.state)) {
		let launched = false;
		const index = lookups.sector(sector);
		const isExtractorCable = (cable) => index.nodes.get(cable.from)?.kind === "extractor";
		const extractors = sector.connections.filter(isExtractorCable).sort((a, b) => (this.lastExtractorDispatch.get(a) ?? -1) - (this.lastExtractorDispatch.get(b) ?? -1));
		let nextExtractor = 0;
		for (const node of sector.nodes) if (node.kind === "filter") node.filterBlocked = this.filterBlockage(node, sector, lookups);
		for (const cable of sector.connections) {
			const connection = isExtractorCable(cable) ? extractors[nextExtractor++] : cable;
			if (!index.connections.has(connection.id)) continue;
			const source = index.nodes.get(connection.from);
			let target = index.nodes.get(connection.to);
			if (!source || !target || source.disabled || target.disabled) continue;
			if (usesNewWorldRules(this.state) && source.kind === "lake") continue;
			if (source.kind === "filter" && this.filterBlockage(source, sector, lookups)) continue;
			if (source.kind === "devSource") continue;
			if (source.kind === "lake" && target.kind === "fluidLink") continue;
			if (hasNodeBehavior(target.kind, "road") && hasNodeBehavior(source.kind, "buffer")) continue;
			const sourceCapabilities = getNodeCapabilities(source.kind);
			if (isResourceBehavior(source.kind) && !sourceCapabilities.routesOwnOutput) continue;
			if (sourceCapabilities.alternatingOutputs) {
				const outputs = index.outgoing.get(source.id);
				if (Array.from({ length: outputs.length }, (_, offset) => outputs[((source.alternator ?? 0) + offset) % outputs.length]).find((candidate) => {
					const destination = index.nodes.get(candidate.to);
					if (!destination || destination.disabled || !portFamiliesCompatible(source, candidate.fromPort ?? 0, destination, candidate.toPort ?? 0, this.state.research.completed)) return false;
					return Object.keys(source.output).some((item) => {
						if ((source.output[item] ?? 0) <= 0 || !this.resolveDeliveryRoute(candidate, item, sector, lookups) || !portFamilyAcceptsItem(getEffectiveNodeOutputFamilies(source)[candidate.fromPort ?? 0] ?? "ANY", item) || !this.canAcceptAtInputPort(destination, candidate.toPort ?? 0, item, sector, lookups)) return false;
						const pending = lookups.target(sector.id, destination.id);
						const reserved = this.reservedInput(destination, item, pending);
						return this.inputOccupancy(destination, item) + reserved < this.inputCapacity(destination, item);
					});
				})?.id !== connection.id) continue;
			}
			const resolveRoute = (key) => this.resolveDeliveryRoute(connection, key, sector, lookups);
			const head = outputHead(source);
			const item = (head ? [head] : Object.keys(source.output)).find((key) => (source.output[key] ?? 0) > 0 && (source.landmark !== "tri" || (source.triOutput?.[connection.fromPort ?? 0] ?? 0) > 0) && Boolean(resolveRoute(key)) && portFamilyAcceptsItem(getEffectiveNodeOutputFamilies(source)[connection.fromPort ?? 0] ?? "ANY", key) && this.canAcceptAtInputPort(target, connection.toPort ?? 0, key, sector, lookups));
			if (!item) continue;
			if (!portFamiliesCompatible(source, connection.fromPort ?? 0, target, connection.toPort ?? 0, this.state.research.completed) || !getEffectiveNodeOutputFamilies(source)[connection.fromPort ?? 0] || !inputPortAcceptsItem(target, connection.toPort ?? 0, item, this.state.research.completed)) continue;
			const sourceFamily = getEffectiveNodeOutputFamilies(source)[connection.fromPort ?? 0];
			if (sourceFamily === "WASTE" && !WASTE_ITEMS.includes(item)) continue;
			if (sourceFamily !== "ANY" && sourceFamily !== "WASTE" && !nonItemFamilies.has(sourceFamily) && sourceFamily !== item) continue;
			const route = resolveRoute(item);
			if (!route) continue;
			target = route.target;
			const cap = this.inputCapacity(target, item);
			const pending = lookups.target(sector.id, target.id);
			const pendingForTarget = this.reservedInput(target, item, pending);
			const occupied = this.inputOccupancy(target, item);
			if (occupied + pendingForTarget >= cap) continue;
			const fastRate = source.kind === "goblinTribute" ? 10 : (item === "water" || item === "coolant" && [source.kind, target.kind].includes("fluidLink")) && source.kind !== "lake" ? 16 : WASTE_ITEMS.includes(item) && [source.kind, target.kind].includes("wasteHopper") ? 40 : item === "power" && [source.kind, target.kind].includes("powerConduit") ? 25 : 0;
			if (fastRate) {
				connection.batchCredit = Math.min(fastRate, (connection.batchCredit ?? 0) + fastRate * .4);
				const nextItemIndex = source.outputQueue?.findIndex((key) => key !== item) ?? -1;
				const queuedAmount = nextItemIndex >= 0 ? nextItemIndex : source.outputQueue?.length ?? Infinity;
				const amount = Math.min(Math.floor(connection.batchCredit), source.output[item] ?? 0, queuedAmount, cap - occupied - pendingForTarget);
				if (amount > 0) {
					this.selectRecyclerRecipeFromMaterial(target, item);
					takeOutput(source, item, amount, connection.fromPort ?? 0);
					target.input[item] = (target.input[item] ?? 0) + amount;
					if (getNodeCapabilities(target.kind).behavior === "buffer" || target.landmark === "unknown") (target.inputQueue ??= []).push(...Array(amount).fill(item));
					connection.batchCredit -= amount;
					connection.item = item;
					launched = true;
					if (sourceCapabilities.alternatingOutputs) source.alternator = index.outgoing.get(source.id).findIndex((candidate) => candidate.id === connection.id) + 1;
				}
				continue;
			}
			const payload = item === "forest-growth" && hasForestryCapacity(this.state.research.completed) ? 10 : isCartKind(source.kind) || isCartKind(target.kind) ? vehiclePayload(this.state.research.completed) : 1;
			const runLength = source.outputQueue ? source.outputQueue.findIndex((key) => key !== item) : -1;
			const amount = Math.min(payload, source.output[item] ?? 0, source.landmark === "tri" ? source.triOutput?.[connection.fromPort ?? 0] ?? 0 : Infinity, cap - occupied - pendingForTarget, source.outputQueue ? runLength < 0 ? source.outputQueue.length : runLength : Infinity);
			if (amount <= 0) continue;
			this.selectRecyclerRecipeFromMaterial(target, item);
			takeOutput(source, item, amount, connection.fromPort ?? 0);
			route.connections.forEach((cable) => {
				cable.item = item;
			});
			route.routers.forEach(({ node, outputIndex }) => {
				if (getNodeCapabilities(node.kind).alternatingOutputs) node.alternator = outputIndex + 1;
			});
			const transfer = {
				id: this.makeId("transfer"),
				sourcePort: connection.fromPort ?? 0,
				sectorId: sector.id,
				connectionId: connection.id,
				routeConnectionIds: route.connections.length > 1 ? route.connections.map((cable) => cable.id) : void 0,
				from: source.id,
				to: target.id,
				item,
				amount,
				launchedAtMs: nowMs,
				arrivesAtMs: nowMs + modRule("cableTravelMs")
			};
			(this.state.inFlightTransfers ??= []).push(transfer);
			lookups.launched(transfer);
			if (source.kind === "extractor") this.lastExtractorDispatch.set(connection, nowMs);
			launched = true;
			if (sourceCapabilities.alternatingOutputs) source.alternator = index.outgoing.get(source.id).findIndex((candidate) => candidate.id === connection.id) + 1;
			this.event("TransferStarted", `${ITEM_NAMES[item] ?? item} routed to ${target.name}.`);
		}
		for (const node of sector.nodes) {
			if (node.disabled || node.processingPaused || !getNodeCapabilities(node.kind).passThrough) continue;
			const inputs = Object.keys(node.input).filter((key) => (node.input[key] ?? 0) > 0);
			const canRoute = (item) => (index.outgoing.get(node.id) ?? []).some((cable) => {
				const target = index.nodes.get(cable.to);
				if (!target || target.disabled || !this.canAcceptAtInputPort(target, cable.toPort ?? 0, item, sector, lookups)) return false;
				const pending = lookups.target(sector.id, target.id);
				return this.inputOccupancy(target, item) + this.reservedInput(target, item, pending) < this.inputCapacity(target, item);
			});
			const preferred = modNodeTemplate(node.kind) === "splitter" ? inputs.find(canRoute) : void 0;
			const item = preferred ?? inputs[0];
			if (preferred && sum$1(node.output) >= (modNode(node.kind)?.capacity ?? node.capacity ?? 5)) {
				const blocked = Object.keys(node.output).find((key) => (node.output[key] ?? 0) > 0 && !canRoute(key));
				if (blocked) {
					node.input[preferred]--;
					node.output[blocked]--;
					node.input[blocked] = (node.input[blocked] ?? 0) + 1;
					node.output[preferred] = (node.output[preferred] ?? 0) + 1;
					continue;
				}
			}
			if (item && sum$1(node.output) < (modNode(node.kind)?.capacity ?? node.capacity ?? 5)) {
				const q = ["fluidLink", "powerConduit"].includes(node.kind) ? Math.min(node.input[item] ?? 0, (modNode(node.kind)?.capacity ?? node.capacity ?? 64) - sum$1(node.output)) : 1;
				node.input[item] -= q;
				node.output[item] = (node.output[item] ?? 0) + q;
			}
		}
		return launched;
	}
};
//#endregion
//#region src/simulation/nodeDeletion.ts
/** Keep protected/Landmark eligibility and incident-cable selection outside the mutation boundary. */
function planNodeDeletion(sector, ids) {
	const deletable = sector.nodes.filter((n) => !n.landmark && ids.includes(n.id) && !n.protected && getNodeModule(n.kind).controls.deletable).map((n) => n.id);
	if (!deletable.length) return;
	return {
		sector,
		deletable,
		removedConnectionIds: new Set(sector.connections.filter((connection) => deletable.includes(connection.from) || deletable.includes(connection.to)).map((connection) => connection.id))
	};
}
//#endregion
//#region src/domain/controlGroups.ts
/** Original game's ten identifiers. Color is an identifier, not a unique group slot. */
var CONTROL_GROUP_COLORS = [
	{
		name: "Blue",
		value: "#4E79A7"
	},
	{
		name: "Orange",
		value: "#F28E2B"
	},
	{
		name: "Red",
		value: "#E15759"
	},
	{
		name: "Teal",
		value: "#76B7B2"
	},
	{
		name: "Green",
		value: "#59A14F"
	},
	{
		name: "Yellow",
		value: "#EDC948"
	},
	{
		name: "Purple",
		value: "#B07AA1"
	},
	{
		name: "Pink",
		value: "#FF9DA7"
	},
	{
		name: "Brown",
		value: "#9C755F"
	},
	{
		name: "Gray",
		value: "#BAB0AC"
	}
];
/** Discard missing members, duplicate membership, and groups with fewer than two nodes. */
function normalizeControlGroups(value, nodes) {
	const available = new Set(nodes.filter((node) => isPlayerMovableNode(node.kind)).map((node) => node.id));
	const assigned = /* @__PURE__ */ new Set();
	const groupIds = /* @__PURE__ */ new Set();
	const result = [];
	if (!Array.isArray(value)) return result;
	for (const group of value) {
		if (!group || typeof group.id !== "string" || groupIds.has(group.id) || !Array.isArray(group.nodeIds)) continue;
		const nodeIds = [...new Set(group.nodeIds.filter((id) => typeof id === "string" && available.has(id) && !assigned.has(id)))];
		if (nodeIds.length < 2) continue;
		const color = CONTROL_GROUP_COLORS.find((color) => color.value.toLowerCase() === String(group.color).toLowerCase()) ?? CONTROL_GROUP_COLORS[0];
		result.push({
			id: group.id,
			nodeIds,
			color: color.value,
			colorName: color.name
		});
		groupIds.add(group.id);
		nodeIds.forEach((id) => assigned.add(id));
	}
	return result;
}
function regroupControlNodes(groups, group) {
	const members = new Set(group.nodeIds);
	return [...groups.map((current) => ({
		...current,
		nodeIds: current.nodeIds.filter((id) => !members.has(id))
	})).filter((current) => current.nodeIds.length >= 2), group];
}
function copyControlGroups(groups, copiedIds, makeId) {
	return groups.filter((group) => group.nodeIds.every((id) => copiedIds.has(id))).map((group) => ({
		...group,
		id: makeId(),
		nodeIds: group.nodeIds.map((id) => copiedIds.get(id))
	}));
}
/** Validate creation without changing membership, taking a checkpoint or allocating an ID. */
function planControlGroupCreation(nodes, ids, colorValue) {
	const available = new Set(nodes.filter((node) => isPlayerMovableNode(node.kind) && !node.disabled).map((node) => node.id));
	const nodeIds = [...new Set(ids)].filter((id) => available.has(id));
	const color = CONTROL_GROUP_COLORS.find((color) => color.value === colorValue);
	if (nodeIds.length < 2 || !color) return;
	return {
		nodeIds,
		color
	};
}
function planControlGroupDisband(groups, id) {
	if (!groups?.some((group) => group.id === id)) return;
	return groups.filter((group) => group.id !== id);
}
//#endregion
//#region src/content/displayNameChanges.ts
/** Normalize old human-readable Core names without touching serialized item IDs. */
function canonicalCoreText(text) {
	return text.replace(/\bcommand([ -])core(s?)\b/gi, (match, separator, plural) => {
		const replacement = `Complex${separator}Core${plural}`;
		return match === match.toUpperCase() ? replacement.toUpperCase() : match[0] === match[0].toLowerCase() ? replacement.toLowerCase() : replacement;
	});
}
/** Old generated titles remain recognizable when loading factories and templates. */
var LEGACY_NODE_DISPLAY_NAMES = {
	"Charcoal Generator": "Generator",
	"Hydro Processor": "Hydro Plant",
	"Advanced Assembler": "Fabricator",
	"Assembler II": "Fabricator",
	"Separation Furnace": "Synthesizer",
	"Separator": "Synthesizer",
	"Abandoned Fabricator": "Fabricator Ruin",
	"Derelict Sorting Station": "Sorting Ruin",
	"Power Conduit": "Power Line",
	"Fluid Storage": "Fluid Tank",
	"Fluid Link": "Pump",
	"Waste Hopper": "Waste Bin",
	"Goblin Tribute": "Tribute"
};
function canonicalNodeName(kind, name) {
	if (kind === "stoneDeposit" && name === "Stone Deposit") return "Stone";
	if (kind === "abandonedFabricator" && name === "Fabricator") return "Fabricator Ruin";
	if (kind === "monster-camp" && name === "Small Goblin Camp") return "Goblin Camp";
	return LEGACY_NODE_DISPLAY_NAMES[name] ?? name;
}
//#endregion
//#region src/simulation/recipeProduction.ts
var totalItems = (bag) => Object.values(bag).reduce((total, count) => total + (count ?? 0), 0);
function recordProduction(state, node, outputs) {
	for (const [item, count] of Object.entries(outputs)) state.produced[item] = (state.produced[item] ?? 0) + (count ?? 0);
	if (modNodeTemplate(node.kind) === "refiner" && totalItems(outputs) > 0) state.hasProducedWithRefiner = true;
}
/** Simple recipes pay at completion, retain elapsed remainder and emit no committed batch. */
function simulateSimpleRecipe(state, node, elapsedMs, multiplier) {
	const recipe = node.recipeId ? RECIPES[node.recipeId] : void 0;
	if (!recipe || SEVEN_CORES.includes(recipe.id) && !isRecipeUnlocked(recipe.id, state.research.completed, state.research.legacyHalfRecipesUnlocked)) return;
	const hasInputs = Object.entries(recipe.inputs).every(([item, count]) => (node.input[item] ?? 0) >= (count ?? 0));
	const hasOutputRoom = totalItems(node.output) + totalItems(recipe.outputs) <= (modNode(node.kind)?.capacity ?? 5);
	if (!hasInputs || !hasOutputRoom) {
		node.progressMs = 0;
		return;
	}
	node.progressMs += elapsedMs;
	const duration = recipe.cycleMs * multiplier;
	if (node.progressMs >= duration) {
		node.progressMs %= duration;
		for (const [item, count] of Object.entries(recipe.inputs)) node.input[item] = (node.input[item] ?? 0) - (count ?? 0);
		for (const [item, count] of Object.entries(recipe.outputs)) node.output[item] = (node.output[item] ?? 0) + (count ?? 0);
		recordProduction(state, node, recipe.outputs);
		return recipe;
	}
}
function nextRecipeRandom(state) {
	let value = state.randomState ?? state.seed ?? 1;
	value ^= value << 13;
	value ^= value >>> 17;
	value ^= value << 5;
	state.randomState = value >>> 0;
	return state.randomState / 4294967296;
}
function batchOutputCapacity(node) {
	return modNode(node.kind)?.capacity ?? node.capacity ?? getNodeCapabilities(node.kind).defaultCapacity ?? 5;
}
/** Returns false only when the caller should run the simple recipe path instead. */
function simulateExtendedRecipe(state, node, elapsedMs, multiplier) {
	const automatic = getNodeCapabilities(node.kind).behavior === "bot-assembly";
	const recycler = node.kind === "recycler";
	const activeId = node.batch?.recipeId ?? node.recipeId;
	const selectedRecipe = automatic && !node.batch ? getBotPlantBuild(node, state.research.completed)?.recipe : activeId ? RECIPES[activeId] : void 0;
	const recipe = selectedRecipe && node.landmark === "reclaimer" ? {
		...selectedRecipe,
		inputs: Object.fromEntries(Object.entries(selectedRecipe.inputs).filter(([item]) => item !== "water"))
	} : selectedRecipe;
	if (recipe && !node.batch && !landmarkRecipeAllowed(node, recipe)) return true;
	if (!recipe) {
		if (recycler) node.progressMs = 0;
		return automatic || recycler;
	}
	if (RETIRED_RECIPES.has(recipe.id) && !node.batch) {
		delete node.recipeId;
		node.progressMs = 0;
		return true;
	}
	if (node.landmark !== "doubler" && !automatic && !recycler && !node.batch && !isCustomContentId(recipe.id) && !recipe.chanceOutputs?.length && !Object.hasOwn(LATE_RECIPES, recipe.id) && ![
		"advancedAssembler",
		"hydroProcessor",
		"separationFurnace"
	].includes(modNodeTemplate(node.kind))) return false;
	if (recipe.unlockResearch && !isRecipeUnlocked(recipe.id, state.research.completed, state.research.legacyHalfRecipesUnlocked) && !node.batch) return true;
	if (!node.batch) {
		const inputs = Object.entries(recipe.inputs).map(([item, count]) => {
			return [recycler && item === "suppression-bot" ? BOT_ITEMS.find((bot) => (node.input[bot] ?? 0) >= count) ?? item : item, count];
		});
		if (!inputs.every(([item, count]) => (node.input[item] ?? 0) >= count)) {
			node.progressMs = 0;
			return true;
		}
		const maximumOutputs = { ...recipe.outputs };
		for (const output of recipe.chanceOutputs ?? []) maximumOutputs[output.item] = (maximumOutputs[output.item] ?? 0) + output.amount;
		const outputSpace = totalItems(maximumOutputs) * landmarkYield(node);
		const capacity = batchOutputCapacity(node);
		const reservedSpace = node.landmark === "doubler" ? Math.min(outputSpace, capacity) : outputSpace;
		if (outputSpace > 0 && totalItems(node.output) + reservedSpace > capacity) {
			node.progressMs = 0;
			return true;
		}
		const outputs = { ...recipe.outputs };
		for (const output of recipe.chanceOutputs ?? []) if (nextRecipeRandom(state) < output.probability) outputs[output.item] = (outputs[output.item] ?? 0) + output.amount;
		for (const item of Object.keys(outputs)) outputs[item] *= landmarkYield(node);
		for (const [item, count] of inputs) node.input[item] = (node.input[item] ?? 0) - count;
		node.batch = {
			recipeId: recipe.id,
			outputs
		};
		node.progressMs = 0;
	}
	if (node.batch.finished && node.landmark === "doubler") {
		releaseDoublerBatch(state, node);
		return true;
	}
	node.progressMs += elapsedMs;
	const duration = recipe.cycleMs * multiplier * getRecoveryMultiplier(recipe, state.research.completed);
	if (node.progressMs >= duration) {
		if (node.landmark === "doubler") {
			node.batch.finished = true;
			node.progressMs = duration;
			releaseDoublerBatch(state, node);
			return true;
		}
		queueOutputs(node, node.batch.outputs);
		recordProduction(state, node, node.batch.outputs);
		if (automatic || recycler) node.lastRecipeId = recipe.id;
		delete node.batch;
		node.progressMs = 0;
		if (RETIRED_RECIPES.has(recipe.id)) delete node.recipeId;
	}
	return true;
}
/** Completed oversized batches drain in saved order without enlarging ordinary buffers. */
function releaseDoublerBatch(state, node) {
	let room = Math.max(0, batchOutputCapacity(node) - totalItems(node.output));
	for (const [item, count] of Object.entries(node.batch.outputs)) {
		const emitted = Math.min(room, count);
		if (!emitted) continue;
		queueOutputs(node, { [item]: emitted });
		node.batch.outputs[item] -= emitted;
		state.produced[item] = (state.produced[item] ?? 0) + emitted;
		room -= emitted;
		if (modNodeTemplate(node.kind) === "refiner") state.hasProducedWithRefiner = true;
	}
	if (totalItems(node.batch.outputs) === 0) {
		delete node.batch;
		node.progressMs = 0;
	}
}
//#endregion
//#region src/simulation/progression.ts
var total$2 = (bag, waste) => Object.entries(bag).reduce((n, [i, q]) => n + (waste === void 0 || WASTE_ITEMS.includes(i) === waste ? q ?? 0 : 0), 0);
var revisedRecipeTimes = /* @__PURE__ */ new Set([
	"refined-mithril",
	"mithril-mesh",
	"precision-controller",
	"logic-substrate",
	"advanced-actuator",
	"command-core",
	"robot-frame",
	"robot-gun",
	"sealed-frame",
	"cooled-gun",
	"mithril-frame",
	"focused-gun",
	"servo-frame",
	"pulse-cannon",
	"final-frame",
	"final-cannon",
	...BOT_ITEMS
]);
var poolCapacity = (_state) => 1e3;
var placementLimit = (state, kind) => 1 + (state.research.repeatableCompletions?.[`${kind}PlacementCapacity`] ?? 0);
var connectionLimit = (state, kind) => (kind === "storage" ? 2 : 1) + (state.research.repeatableCompletions?.[`${kind}ConnectionCapacity`] ?? 0);
var roadChannels = (state) => state.research.completed.includes("roadChannels2") ? 3 + Math.min(2, endgameRank(state, "advancedRoadChannels")) : state.research.completed.includes("roadChannels1") ? 2 : 1;
var attackPower = (node) => Object.entries(BOT_STRENGTH).reduce((n, [i, p]) => n + (node.input[i] ?? 0) * (p ?? 0), 0);
function consumeBots(node) {
	for (const i of Object.keys(BOT_STRENGTH)) delete node.input[i];
}
/** Pay the minimum sufficient AP, then prefer fewer bots. Failed checks consume the insufficient supply. */
function consumeCampBots(node, requirement) {
	if (attackPower(node) < requirement) {
		consumeBots(node);
		return 0;
	}
	const bots = Object.entries(BOT_STRENGTH);
	const limit = Math.ceil(requirement) + Math.max(...bots.map(([, power]) => power)) - 1;
	const plans = Array(limit + 1);
	plans[0] = {
		count: 0,
		quantities: bots.map(() => 0)
	};
	bots.forEach(([item, power], index) => {
		const available = Math.min(Math.floor(node.input[item] ?? 0), Math.floor(limit / power));
		for (let copy = 0; copy < available; copy++) for (let ap = limit; ap >= power; ap--) {
			const previous = plans[ap - power];
			if (!previous || (plans[ap]?.count ?? Infinity) <= previous.count + 1) continue;
			const quantities = [...previous.quantities];
			quantities[index]++;
			plans[ap] = {
				count: previous.count + 1,
				quantities
			};
		}
	});
	const payment = plans.slice(Math.ceil(requirement)).find(Boolean);
	if (!payment) return 0;
	bots.forEach(([item], index) => {
		const remaining = (node.input[item] ?? 0) - payment.quantities[index];
		if (remaining > 0) node.input[item] = remaining;
		else delete node.input[item];
	});
	return bots.reduce((sum, [, power], index) => sum + power * payment.quantities[index], 0);
}
function initializeProgression(state) {
	migrateCoreResearch(state);
	const legacy = state.progressionVersion === void 0;
	state.encounters ??= [];
	state.globalPool ??= {};
	state.factoryTemplates ??= [];
	state.randomState ??= state.seed || 1;
	const mythrilText = (text) => canonicalCoreText(text.replace(/mithril/gi, (word) => word === word.toUpperCase() ? "MYTHRIL" : word[0] === "M" ? "Mythril" : "mythril"));
	for (const sector of Object.values(state.sectors)) {
		sector.controlGroups = normalizeControlGroups(sector.controlGroups, sector.nodes);
		sector.name = mythrilText(sector.name);
		for (const node of sector.nodes) node.name = mythrilText(node.name);
	}
	for (const template of state.factoryTemplates) {
		template.name = mythrilText(template.name);
		for (const node of template.nodes) node.name = mythrilText(node.name);
	}
	for (const event of [...state.events, ...state.researchLog ?? []]) event.message = mythrilText(event.message);
	const mythrilItems = [
		"mythril",
		"mythril-plate",
		"mythril-gear",
		"mythril-wire",
		"refined-mithril"
	];
	const hasMythril = (bag) => mythrilItems.some((item) => (bag?.[item] ?? 0) > 0);
	if ((state.research.completed.includes("mithrilTools") || hasMythril(state.produced) || hasMythril(state.extracted) || hasMythril(state.globalPool) || Object.values(state.sectors).some((sector) => sector.nodes.some((node) => hasMythril(node.input) || hasMythril(node.output)))) && !state.encounters.includes("mythril")) state.encounters.push("mythril");
	for (const sector of Object.values(state.sectors)) for (const node of sector.nodes) if ([
		"hydroProcessor",
		"advancedAssembler",
		"separationFurnace"
	].includes(node.kind)) node.capacity = 5;
	for (const sector of Object.values(state.sectors)) for (const node of sector.nodes) if (node.recipeId && revisedRecipeTimes.has(node.recipeId)) node.cycleMs = RECIPES[node.recipeId].cycleMs;
	for (const sector of Object.values(state.sectors)) for (const node of sector.nodes) if (node.kind === "resourceGolem" && node.defeated) defeatResourceGolem(node);
	for (const sector of Object.values(state.sectors)) if (legacy && sector.unlocked) sector.visited ??= true;
	if (legacy) for (const [id, kinds] of [["7,5", ["lake", "mythril"]], ["5,7", ["sortingStation"]]]) {
		const sector = state.sectors[id];
		if (!sector) continue;
		const [x, y] = id.split(",").map(Number), generated = generateSector(x, y, state.seed);
		for (const kind of kinds) if (!sector.nodes.some((n) => n.kind === kind)) {
			const node = generated.nodes.find((n) => n.kind === kind);
			if (!node) continue;
			const field = getWorldFieldSize(state);
			for (let attempt = 0; attempt < 1e3 && !canPlaceNode(node, sector.nodes, field); attempt++) {
				node.x = 220 + attempt * 379 % (field.width - 440);
				node.y = 250 + attempt * 197 % (field.height - 500);
			}
			if (canPlaceNode(node, sector.nodes, field)) sector.nodes.push(node);
		}
	}
	state.sectors[state.activeSectorId].visited = true;
	state.progressionVersion = 1;
	if (state.research.completed.includes("precisionControl")) {
		for (const list of [state.research.completed, state.research.unlocked]) if (!list.includes("sortingTools")) list.push("sortingTools");
	}
	discoverActiveSector(state);
}
function discoverActiveSector(state) {
	const sector = state.sectors[state.activeSectorId];
	sector.visited = true;
	for (const s of Object.values(state.sectors)) if (s.visited) {
		for (const node of s.nodes) if (!state.encounters.includes(node.kind)) state.encounters.push(node.kind);
	}
}
function simulateProgressionNode(state, sector, node, dt, lookups, canReceive) {
	if (node.kind === "abandonedFabricator" || node.kind === "sortingStation") return true;
	if (node.kind === "fluidLink") {
		const index = lookups.sector(sector);
		const inlet = index.incoming.get(node.id)?.[0];
		const source = inlet && index.nodes.get(inlet.from);
		if (source?.kind !== "lake" || source.disabled) {
			node.progressMs = 0;
			return true;
		}
		const rate = Math.round(4 / getEfficiencyMultiplier("fluidLink", state.research.completed));
		node.progressMs += dt;
		const cycles = Math.floor(node.progressMs / 1e3);
		node.progressMs %= 1e3;
		const capacity = modNode(node.kind)?.capacity ?? node.capacity ?? 64;
		const drawn = Math.min(cycles * rate, capacity - total$2(node.output));
		if (drawn > 0) {
			node.output.water = (node.output.water ?? 0) + drawn;
			state.extracted.water = (state.extracted.water ?? 0) + drawn;
		}
		return true;
	}
	if (node.kind === "resourceGolem") {
		node.health ??= golemApCost(node);
		const damage = attackPower(node);
		if (damage) {
			node.health = Math.max(0, node.health - damage);
			consumeBots(node);
		}
		if (node.health === 0) defeatResourceGolem(node);
		return true;
	}
	if (node.kind === "storage") {
		const pool = state.globalPool;
		for (const bag of [node.input, node.output]) for (const item of Object.keys(bag)) {
			if (!(bag[item] > 0)) continue;
			const stored = cargoMaterial(item) === "suppression-bot" ? BOT_ITEMS.reduce((count, id) => count + (pool[id] ?? 0), 0) : pool[item] ?? 0;
			const moved = Math.min(bag[item], poolCapacity(state) - stored);
			if (moved > 0) {
				pool[item] = (pool[item] ?? 0) + moved;
				bag[item] -= moved;
			}
		}
		return true;
	}
	if (node.kind === "inventory") {
		node.transferProgressMs = (node.transferProgressMs ?? 0) + dt;
		if (node.transferProgressMs < 1e3) return true;
		node.transferProgressMs %= 1e3;
		for (const c of lookups.sector(sector).outgoing.get(node.id) ?? []) {
			const filter = lookups.sector(sector).nodes.get(c.to);
			if (filter?.kind !== "filter" || !filter.filterItem) continue;
			const material = cargoMaterial(filter.filterItem);
			const i = material === "suppression-bot" ? BOT_ITEMS.find((item) => (state.globalPool[item] ?? 0) > 0) : material;
			if (!i) continue;
			if (canReceive && !canReceive(filter, i)) continue;
			const pending = lookups.target(sector.id, filter.id)?.transfers.length ?? 0;
			if ((state.globalPool[i] ?? 0) > 0 && total$2(filter.input) + pending < 5) {
				state.globalPool[i]--;
				filter.input[i] = (filter.input[i] ?? 0) + 1;
			}
		}
		return true;
	}
	if ([
		"wasteHopper",
		"fluidStorage",
		"warehouse"
	].includes(modNodeTemplate(node.kind))) {
		node.inputQueue = reconcileQueue(node.inputQueue, node.input);
		while (node.inputQueue.length && total$2(node.output) < (modNode(node.kind)?.capacity ?? node.capacity ?? 200)) {
			const item = node.inputQueue.shift();
			node.input[item]--;
			queueOutputs(node, { [item]: 1 });
		}
		return true;
	}
	if (!node.guardedCampId && !node.infiniteResource && getNodeCapabilities(node.kind).behavior === "resource" && node.kind !== "forest" && state.research.completed.includes("mineralRegeneration")) {
		const ranks = state.research.repeatableCompletions?.mineralRegenerationRate ?? 0;
		const period = (state.research.completed.includes("mineralRegeneration2") ? 15e3 : 3e4) / (1 + .2 * ranks) / (1 + endgameRank(state, "resourceRegeneration"));
		if ((node.resourceRemaining ?? 0) < (node.resourceCapacity ?? 0)) {
			node.regenMs = (node.regenMs ?? 0) + dt;
			const q = Math.floor(node.regenMs / period);
			node.regenMs %= period;
			node.resourceRemaining = Math.min(node.resourceCapacity ?? 0, (node.resourceRemaining ?? 0) + q);
		} else node.regenMs = 0;
	}
	return false;
}
//#endregion
//#region src/simulation/cableInsertion.ts
/** Match the drawn Bezier, including curved and rotated routes. */
function cablesUnderNode(node, sector) {
	const nodes = new Map(sector.nodes.map((candidate) => [candidate.id, candidate]));
	const size = getNodeSize(node), tolerance = Math.min(size.w, size.h) / 2 + 6;
	return sector.connections.flatMap((connection) => {
		if (connection.from === node.id || connection.to === node.id) return [];
		const from = nodes.get(connection.from), to = nodes.get(connection.to);
		if (!from || !to) return [];
		const a = getPortAnchor(from, "output", connection.fromPort ?? 0), b = getPortAnchor(to, "input", connection.toPort ?? 0);
		const start = {
			x: from.x + a.x,
			y: from.y + a.y
		}, end = {
			x: to.x + b.x,
			y: to.y + b.y
		};
		const controls = getConnectionControlPoints(start, end, getPortSide(from, "output", connection.fromPort ?? 0), getPortSide(to, "input", connection.toPort ?? 0));
		let previous = start, distance = Infinity;
		for (let index = 1; index <= 80; index++) {
			const t = index / 80, u = 1 - t;
			const point = {
				x: u ** 3 * start.x + 3 * u * u * t * controls.first.x + 3 * u * t * t * controls.second.x + t ** 3 * end.x,
				y: u ** 3 * start.y + 3 * u * u * t * controls.first.y + 3 * u * t * t * controls.second.y + t ** 3 * end.y
			};
			const dx = point.x - previous.x, dy = point.y - previous.y;
			const fraction = Math.max(0, Math.min(1, ((node.x - previous.x) * dx + (node.y - previous.y) * dy) / Math.max(.001, dx * dx + dy * dy)));
			distance = Math.min(distance, Math.hypot(node.x - previous.x - fraction * dx, node.y - previous.y - fraction * dy));
			previous = point;
		}
		return distance <= tolerance ? [{
			connection,
			distance
		}] : [];
	}).sort((a, b) => a.distance - b.distance).map((candidate) => candidate.connection);
}
//#endregion
//#region src/simulation/connectionMaterials.ts
/** Validate actual upstream materials even when a logistics socket is generic. */
function routedConnectionFailure(candidate, nodes, connections, completed, removed) {
	const cable = {
		...candidate,
		id: "__material-check__",
		createdAt: 0
	};
	const proposed = [...connections.filter((connection) => !removed.has(connection.id)), cable];
	const byId = new Map(nodes.map((node) => [node.id, node]));
	const incoming = /* @__PURE__ */ new Map(), outgoing = /* @__PURE__ */ new Map();
	for (const edge of proposed) {
		incoming.set(edge.to, [...incoming.get(edge.to) ?? [], edge]);
		outgoing.set(edge.from, [...outgoing.get(edge.from) ?? [], edge]);
	}
	const outputItems = (node, port, seen = /* @__PURE__ */ new Set()) => {
		const key = `${node.id}:${port}`;
		if (seen.has(key)) return;
		const family = getEffectiveNodeOutputFamilies(node)[port];
		if (!family) return;
		const recipe = node.recipeId && RECIPES[node.recipeId];
		if (recipe && family === "ANY") return /* @__PURE__ */ new Set([...Object.keys(recipe.outputs), ...(recipe.chanceOutputs ?? []).map((output) => output.item)]);
		const capabilities = getNodeCapabilities(node.kind);
		const feeds = incoming.get(node.id) ?? [];
		if ((capabilities.behavior === "resource" || node.infiniteResource) && node.resourceItem) return /* @__PURE__ */ new Set([node.resourceItem]);
		if (!(capabilities.behavior === "extractor" && feeds.length)) {
			if (family in ITEM_NAMES) return /* @__PURE__ */ new Set([family]);
			if (family === "POWER") return /* @__PURE__ */ new Set(["power"]);
			if (family === "ATTACK_POWER") return new Set(expandPortFamily(family));
		}
		if (!capabilities.passThrough && capabilities.behavior !== "buffer" && capabilities.behavior !== "extractor") return;
		const result = /* @__PURE__ */ new Set();
		for (const bag of capabilities.behavior === "extractor" && feeds.length ? [] : [node.input, node.output]) for (const item of Object.keys(bag)) if ((bag[item] ?? 0) > 0) result.add(item);
		const path = new Set(seen).add(key);
		for (const edge of feeds) {
			const source = byId.get(edge.from);
			const items = source && outputItems(source, edge.fromPort ?? 0, path);
			if (!items) return;
			items.forEach((item) => result.add(item));
		}
		if (node.kind === "filter") {
			for (const item of result) if (filterOutlet(node, item) !== port) result.delete(item);
		}
		return result.size ? result : void 0;
	};
	const unextractedResource = (node, seen = /* @__PURE__ */ new Set()) => {
		if (seen.has(node.id)) return false;
		const capabilities = getNodeCapabilities(node.kind);
		if (capabilities.behavior === "resource" || node.infiniteResource) return true;
		if (!capabilities.passThrough) return false;
		const path = new Set(seen).add(node.id);
		return (incoming.get(node.id) ?? []).some((edge) => {
			const source = byId.get(edge.from);
			return source ? unextractedResource(source, path) : false;
		});
	};
	const checked = /* @__PURE__ */ new Set();
	const visit = (edge) => {
		if (checked.has(edge.id)) return;
		checked.add(edge.id);
		const source = byId.get(edge.from), target = byId.get(edge.to);
		if (!source || !target) return;
		if (source.kind === "devSource") return;
		const targetCapabilities = getNodeCapabilities(target.kind);
		if (unextractedResource(source) && targetCapabilities.behavior !== "extractor" && !targetCapabilities.passThrough) return {
			title: "Extractor required",
			detail: "Resource nodes supply an Extractor. Connect the Extractor output to this machine; logistics nodes can route the resource connection but do not extract it."
		};
		const items = outputItems(source, edge.fromPort ?? 0);
		if (items && ![...items].some((item) => inputPortAcceptsItem(target, edge.toPort ?? 0, item, completed) || item === "power" && getNodeCapabilities(target.kind).acceptsPowerRelay)) {
			const family = getEffectiveNodeInputFamilies(target, completed)[edge.toPort ?? 0];
			const required = family && family in ITEM_NAMES ? ITEM_NAMES[family] : family ?? "a compatible material";
			return {
				title: "Incompatible socket",
				detail: `This route supplies ${[...items].map((item) => ITEM_NAMES[item]).join(" or ")}, but ${target.name} needs ${required} at this socket. Choose the matching input or use a Filter.`
			};
		}
		const capabilities = getNodeCapabilities(target.kind);
		if (capabilities.passThrough || capabilities.behavior === "buffer" || capabilities.behavior === "extractor") for (const next of outgoing.get(target.id) ?? []) {
			const failure = visit(next);
			if (failure) return failure;
		}
	};
	return visit(cable);
}
//#endregion
//#region src/simulation/connectionPlanner.ts
/** Read-only connection plans preserve command and explanation validation order separately. */
var ConnectionPlanner = class {
	getState;
	getSector;
	constructor(getState, getSector) {
		this.getState = getState;
		this.getSector = getSector;
	}
	get state() {
		return this.getState();
	}
	planAutomaticConnection(from, to) {
		if (from === to) return;
		const sector = this.getSector();
		const sourceNode = sector.nodes.find((node) => node.id === from);
		const targetNode = sector.nodes.find((node) => node.id === to);
		if (!sourceNode || !targetNode) return;
		if (!this.canAddProgressionConnection(sourceNode, targetNode, sector.connections)) return;
		const plan = resolveConnectionPlan(sourceNode, targetNode, sector.connections, this.state.research.completed, (plan) => !routedConnectionFailure({
			from,
			to,
			fromPort: plan.fromPort,
			toPort: plan.toPort
		}, sector.nodes, sector.connections, this.state.research.completed, new Set(plan.replace)));
		if (!plan || connectionBlockedByWorld(sourceNode, targetNode, plan, sector.nodes)) return;
		return {
			fromPort: plan.fromPort,
			toPort: plan.toPort
		};
	}
	planConnection(from, fromPort, to, toPort, replaceConnectionId) {
		if (from === to) return;
		const sector = this.getSector();
		const sourceNode = sector.nodes.find((node) => node.id === from);
		const targetNode = sector.nodes.find((node) => node.id === to);
		if (!sourceNode || !targetNode) return;
		const validationConnections = replaceConnectionId ? sector.connections.filter((connection) => connection.id !== replaceConnectionId) : sector.connections;
		if (!this.canAddProgressionConnection(sourceNode, targetNode, validationConnections)) return;
		const plan = resolveExactConnectionPlan(sourceNode, fromPort, targetNode, toPort, validationConnections, this.state.research.completed);
		if (!plan || connectionBlockedByWorld(sourceNode, targetNode, plan, sector.nodes)) return;
		const replaced = /* @__PURE__ */ new Set([...plan.replace, ...replaceConnectionId ? [replaceConnectionId] : []]);
		if (routedConnectionFailure({
			from,
			to,
			fromPort,
			toPort
		}, sector.nodes, sector.connections, this.state.research.completed, replaced)) return;
		if (roadConnectionError(this.state, sector, {
			id: "__road-validation",
			from,
			to,
			fromPort,
			toPort,
			createdAt: 0
		}, replaced)) return;
		return {
			sector,
			sourceNode,
			replaced
		};
	}
	getRoadConnectionError(from, fromPort, to, toPort, replaceConnectionId) {
		const sector = this.getSector();
		const source = sector.nodes.find((n) => n.id === from), target = sector.nodes.find((n) => n.id === to);
		if (!source || !target) return;
		const vehicleError = roadVehicleError(source, target);
		if (vehicleError) return vehicleError;
		const plan = resolveExactConnectionPlan(source, fromPort, target, toPort, sector.connections.filter((c) => c.id !== replaceConnectionId), this.state.research.completed);
		if (!plan) return;
		return roadConnectionError(this.state, sector, {
			id: "__road-validation",
			from,
			to,
			fromPort,
			toPort,
			createdAt: 0
		}, /* @__PURE__ */ new Set([...plan.replace, ...replaceConnectionId ? [replaceConnectionId] : []]));
	}
	getConnectionFailure(from, fromPort, to, toPort, replaceConnectionId) {
		const sector = this.getSector();
		const source = sector.nodes.find((n) => n.id === from), target = sector.nodes.find((n) => n.id === to);
		if (!source || !target) return {
			title: "Socket unavailable",
			detail: "Choose an output and an input on existing nodes."
		};
		if (source === target) return {
			title: "Choose another node",
			detail: "A cable must connect two different nodes."
		};
		if (source.disabled || target.disabled) return {
			title: "Node disabled",
			detail: "Enable both nodes before connecting them."
		};
		if (source.guardedCampId && !guardedResourceAccessible(source, sector.nodes)) return {
			title: "Deposit guarded",
			detail: "Fully suppress the linked settlement before connecting extraction."
		};
		if (source.kind === "lake" && usesNewWorldRules(this.state) && target.kind !== "fluidLink") return {
			title: "Lake Intake required",
			detail: "Connect the Lake to a Lake Intake, then route its Water to the factory."
		};
		const vehicleError = roadVehicleError(source, target);
		if (vehicleError) return {
			title: "Freight vehicle required",
			detail: vehicleError
		};
		const unconfigured = [source, target].find(needsRecipeSelection);
		if (unconfigured && source.kind !== "devSource") return {
			title: "Choose a recipe first",
			detail: `${unconfigured.name} needs a recipe before it can be connected. Left-click it and choose a recipe.`
		};
		if ((hasNodeBehavior(source.kind, "resource") || source.infiniteResource) && !hasNodeBehavior(target.kind, "extractor") && !getNodeCapabilities(target.kind).passThrough) return {
			title: "Extractor required",
			detail: "Connect the resource to an Extractor, then connect the Extractor output to this machine."
		};
		if (!portFamiliesCompatible(source, fromPort, target, toPort, this.state.research.completed)) {
			if (isCartKind(target.kind)) return {
				title: "Solid items only",
				detail: `${target.name} cannot store fluids. Use the appropriate fluid or waste storage instead.`
			};
			const family = getEffectiveNodeInputFamilies(target, this.state.research.completed)[toPort];
			const name = family && family in ITEM_NAMES ? ITEM_NAMES[family] : family ?? "a compatible material";
			return {
				title: "Incompatible socket",
				detail: `${target.name}'s selected input requires ${name}. Choose the matching output and input, or use a Filter to select a material.`
			};
		}
		const connections = sector.connections.filter((c) => c.id !== replaceConnectionId);
		if (!this.canAddProgressionConnection(source, target, connections)) return {
			title: "Connection limit reached",
			detail: "This node has reached its researched connection limit. Remove a connection or research more capacity."
		};
		const plan = resolveExactConnectionPlan(source, fromPort, target, toPort, connections, this.state.research.completed);
		if (!plan) return {
			title: "Connection unavailable",
			detail: "These sockets are already connected or the receiving Merger holds a different material. Drain that material or choose another socket."
		};
		const materialFailure = routedConnectionFailure({
			from,
			to,
			fromPort,
			toPort
		}, sector.nodes, connections, this.state.research.completed, new Set(plan.replace));
		if (materialFailure) return materialFailure;
		const obstruction = connectionObstruction(source, target, plan, sector.nodes);
		if (obstruction) return {
			title: `Blocked by ${obstruction.name}`,
			detail: `The cable crosses ${obstruction.name} on map ${sector.id}. Route it around the obstruction using Joints, allowing clearance outside its border.`
		};
		const road = this.getRoadConnectionError(from, fromPort, to, toPort, replaceConnectionId);
		return road ? {
			title: "Road connection blocked",
			detail: road
		} : void 0;
	}
	getCableInsertionPreview(node) {
		if (!getNodeCapabilities(node.kind).passThrough || node.disabled) return void 0;
		const sector = this.getSector();
		for (const old of cablesUnderNode(node, sector)) {
			const from = sector.nodes.find((candidate) => candidate.id === old.from), to = sector.nodes.find((candidate) => candidate.id === old.to);
			if (!from || !to) continue;
			const remaining = sector.connections.filter((candidate) => candidate.id !== old.id);
			for (let input = 0; input < getEffectiveNodeInputFamilies(node, this.state.research.completed).length; input++) {
				const first = resolveExactConnectionPlan(from, old.fromPort ?? 0, node, input, remaining, this.state.research.completed);
				if (!first || first.replace.length || connectionBlockedByWorld(from, node, first, sector.nodes)) continue;
				for (let output = 0; output < getEffectiveNodeOutputFamilies(node).length; output++) {
					const second = resolveExactConnectionPlan(node, output, to, old.toPort ?? 0, remaining, this.state.research.completed);
					if (!second || second.replace.length || connectionBlockedByWorld(node, to, second, sector.nodes)) continue;
					if (old.item && (!inputPortAcceptsItem(node, input, old.item, this.state.research.completed) || !portFamilyAcceptsItem(getEffectiveNodeOutputFamilies(node)[output], old.item))) continue;
					const firstCable = {
						...old,
						id: `__insert-in-${node.id}`,
						to: node.id,
						toPort: input,
						createdAt: Date.now()
					};
					const secondCable = {
						...old,
						id: `__insert-out-${node.id}`,
						from: node.id,
						fromPort: output,
						createdAt: Date.now()
					};
					if (routedConnectionFailure(secondCable, [...sector.nodes.filter((candidate) => candidate.id !== node.id), node], [...remaining, firstCable], this.state.research.completed, /* @__PURE__ */ new Set())) continue;
					return {
						replacedConnectionId: old.id,
						connections: [firstCable, secondCable]
					};
				}
			}
		}
	}
	canAddProgressionConnection(source, target, connections) {
		if (source.kind === "devSource") return true;
		if (source.kind === "lake" && target.kind === "fluidLink") {
			const connectedPumps = connections.filter((cable) => cable.from === source.id && cable.to !== target.id && this.getSector().nodes.some((node) => node.id === cable.to && node.kind === "fluidLink"));
			if (new Set(connectedPumps.map((c) => c.to)).size >= lakeIntakeLimit(this.state)) return false;
		}
		if (source.kind === "inventory" && connections.filter((c) => c.from === source.id).length >= connectionLimit(this.state, "inventory")) return false;
		if (target.kind === "storage" && connections.filter((c) => c.to === target.id).length >= connectionLimit(this.state, "storage")) return false;
		return true;
	}
};
//#endregion
//#region src/simulation/nodeMovementPlanner.ts
/** Resolves paired movement and validates proposals without committing or checkpointing them. */
var NodeMovementPlanner = class {
	getState;
	getSector;
	constructor(getState, getSector) {
		this.getState = getState;
		this.getSector = getSector;
	}
	get state() {
		return this.getState();
	}
	movedCablesBlocked(sector, proposedById) {
		const nodes = sector.nodes.map((node) => proposedById.get(node.id) ?? node);
		const byId = new Map(nodes.map((node) => [node.id, node]));
		return sector.connections.some((connection) => {
			if (!proposedById.has(connection.from) && !proposedById.has(connection.to)) return false;
			const source = byId.get(connection.from), target = byId.get(connection.to);
			return Boolean(source && target && connectionBlockedByWorld(source, target, {
				fromPort: connection.fromPort ?? 0,
				toPort: connection.toPort ?? 0
			}, nodes));
		});
	}
	roadPairLayout(sector, node, point) {
		return roadPairLayoutForField(this.state, sector, node, point, getWorldFieldSize(this.state));
	}
	planRoadMove(sector, node, point) {
		const layout = this.roadPairLayout(sector, node, point);
		if (!layout) return;
		const { node: proposed, road, pair } = layout;
		const neighbor = road.sector, endpoint = road.endpoint, field = getWorldFieldSize(this.state);
		const valid = !borderCrossingFailure(this.state, sector.id, neighbor.id) && canPlaceNode(proposed, sector.nodes, field) && canPlaceNode(endpoint, neighbor.nodes, field) && !this.movedCablesBlocked(sector, /* @__PURE__ */ new Map([[node.id, proposed]])) && !this.movedCablesBlocked(neighbor, /* @__PURE__ */ new Map([[pair.id, endpoint]]));
		return {
			...layout,
			valid
		};
	}
	getRoadMovePreview(id, point) {
		const sector = this.getSector();
		const node = sector.nodes.find((candidate) => candidate.id === id && hasNodeBehavior(candidate.kind, "road"));
		const plan = node && this.planRoadMove(sector, node, point);
		return plan && {
			node: plan.node,
			road: plan.road,
			valid: plan.valid
		};
	}
	planMove(positions) {
		const sector = this.getSector();
		positions = { ...positions };
		if (this.state.research.completed.includes("campRelocation")) for (const camp of sector.nodes.filter((n) => n.kind === "monster-camp")) {
			const box = sector.nodes.find((n) => usesNewWorldRules(this.state) ? n.guardedCampId === camp.id : n.kind === "goblinTribute" && n.tributeCampId === camp.id);
			if (!box || !positions[camp.id] && !positions[box.id]) continue;
			const anchor = positions[camp.id] ? camp : box, point = positions[anchor.id];
			const dx = point.x - anchor.x, dy = point.y - anchor.y;
			for (const member of [camp, box]) {
				const next = {
					x: member.x + dx,
					y: member.y + dy
				};
				if (positions[member.id] && (Math.abs(positions[member.id].x - next.x) > 1e-7 || Math.abs(positions[member.id].y - next.y) > 1e-7)) return;
				positions[member.id] = next;
			}
		}
		if (usesNewWorldRules(this.state) && this.state.research.completed.includes("lakeRelocation")) for (const lake of sector.nodes.filter((n) => n.kind === "lake" && positions[n.id])) {
			const dx = positions[lake.id].x - lake.x, dy = positions[lake.id].y - lake.y;
			const attached = new Set(sector.connections.filter((c) => c.from === lake.id).map((c) => c.to));
			for (const intake of sector.nodes.filter((n) => n.kind === "fluidLink" && attached.has(n.id))) {
				const next = {
					x: intake.x + dx,
					y: intake.y + dy
				};
				if (positions[intake.id] && (Math.abs(positions[intake.id].x - next.x) > 1e-7 || Math.abs(positions[intake.id].y - next.y) > 1e-7)) return;
				positions[intake.id] = next;
			}
		}
		const selected = sector.nodes.filter((node) => positions[node.id] && isPlayerMovableNode(node.kind, this.state, node));
		if (!selected.length) return;
		if (selected.some((node) => hasNodeBehavior(node.kind, "road"))) {
			if (selected.length !== 1) return;
			const node = selected[0];
			const plan = this.planRoadMove(sector, node, positions[node.id]);
			if (!plan?.valid) return;
			return {
				kind: "road",
				sector,
				node,
				plan
			};
		}
		const field = getWorldFieldSize(this.state);
		const ignored = new Set(selected.map((node) => node.id));
		const proposals = selected.map((node) => ({
			node,
			proposed: {
				...node,
				...positions[node.id]
			}
		}));
		if (!selected.some((n) => !getNodeModule(n.kind).controls.movable)) {
			const minimumShiftX = Math.max(...proposals.map(({ proposed }) => getNodeSize(proposed).w / 2 + 12 - proposed.x));
			const maximumShiftX = Math.min(...proposals.map(({ proposed }) => field.width - getNodeSize(proposed).w / 2 - 12 - proposed.x));
			const minimumShiftY = Math.max(...proposals.map(({ proposed }) => getNodeSize(proposed).h / 2 + 52 - proposed.y));
			const maximumShiftY = Math.min(...proposals.map(({ proposed }) => field.height - getNodeSize(proposed).h / 2 - 12 - proposed.y));
			const shiftX = Math.max(minimumShiftX, Math.min(maximumShiftX, 0));
			const shiftY = Math.max(minimumShiftY, Math.min(maximumShiftY, 0));
			proposals.forEach(({ proposed }) => {
				proposed.x += shiftX;
				proposed.y += shiftY;
			});
		}
		if (proposals.some(({ proposed }) => !canPlaceNode(proposed, [...sector.nodes.filter((n) => !ignored.has(n.id)), ...proposals.map((p) => p.proposed)], field))) return;
		const proposedById = new Map(proposals.map(({ proposed }) => [proposed.id, proposed]));
		if (this.movedCablesBlocked(sector, proposedById)) return;
		return {
			kind: "nodes",
			sector,
			selected,
			proposals
		};
	}
};
//#endregion
//#region src/content/researchTiming.ts
/** Every Research Center starts at five seconds per synchronized Core set. */
var RESEARCH_CENTER_BASE_CYCLE_MS = 5e3;
//#endregion
//#region src/simulation/nodePlacementPlanner.ts
var clone$1 = (value) => structuredClone(value);
/** Plans are used immediately by the engine; previews never mutate factory state. */
var NodePlacementPlanner = class {
	getState;
	getSector;
	makeId;
	constructor(getState, getSector, makeId) {
		this.getState = getState;
		this.getSector = getSector;
		this.makeId = makeId;
	}
	get state() {
		return this.getState();
	}
	planNodePlacement(kind, x, y, preview = false) {
		const def = NODE_DEFINITIONS[kind];
		if (kind === "fluidRoad" || DEFERRED_POWER_NODES.has(kind)) return;
		if (!def || def.hidden && !def.legacyAlias && kind !== "devSource") return;
		if (modNode(kind)?.template && !isNodeUnlocked(kind, this.state.research.unlocked) && !preview) return;
		const lockedStorage = (def.category === "Storage" || isCartKind(kind)) && !isNodeUnlocked(kind, this.state.research.unlocked);
		const lockedBotPlant = kind === "botPlant" && !isNodeUnlocked(kind, this.state.research.unlocked);
		if ((lockedStorage || lockedBotPlant) && !preview) return;
		const capabilities = getNodeCapabilities(kind);
		if (capabilities.globallyUnique && this.state.activeSectorId !== "5,5") return;
		if ((kind === "storage" || kind === "inventory") && Object.values(this.state.sectors).flatMap((s) => s.nodes).filter((n) => n.kind === kind).length >= placementLimit(this.state, kind)) return;
		const uniqueNodeBlocked = capabilities.globallyUnique && Object.values(this.state.sectors).some((sector) => sector.nodes.some((node) => getNodeCapabilities(node.kind).globallyUnique));
		if (uniqueNodeBlocked && !preview) return;
		const roadPair = capabilities.pairedSectorPlacement ? this.findRoadPair(x, y) : void 0;
		const crossingRequirement = roadPair ? borderCrossingFailure(this.state, this.getSector().id, roadPair.sector.id) : void 0;
		const faceRoads = (sector, neighbor) => sector.nodes.filter((n) => hasNodeBehavior(n.kind, "road") && n.pairedSectorId === neighbor).length;
		const channelsFull = Boolean(roadPair && (faceRoads(this.getSector(), roadPair.sector.id) >= roadChannels(this.state) || faceRoads(roadPair.sector, this.getSector().id) >= roadChannels(this.state)));
		if (capabilities.pairedSectorPlacement && !roadPair && !preview) return;
		const configuredRecipes = modNode(kind)?.recipeIds;
		const defaultRecipe = capabilities.defaultRecipeId;
		const recipeId = defaultRecipe && (!configuredRecipes || configuredRecipes.includes(defaultRecipe)) ? defaultRecipe : void 0;
		const node = {
			id: preview ? "__placement-preview__" : this.makeId(kind),
			kind,
			name: def.name,
			x,
			y,
			rotation: 0,
			recipeId,
			input: {},
			output: {},
			progressMs: 0,
			cycleMs: recipeId ? RECIPES[recipeId].cycleMs : capabilities.behavior === "research" ? RESEARCH_CENTER_BASE_CYCLE_MS : kind === "extractor" ? 5e3 : capabilities.behavior === "planter" ? 250 : capabilities.behavior === "recipe" ? 0 : 1e3,
			constructedAt: Date.now(),
			constructionMs: kind === "devSource" ? 0 : 1500,
			capacity: BASE_MOD_CONTENT.capabilities[modNodeTemplate(kind)].defaultCapacity,
			...modNode(kind)?.name ? { modBaseName: BASE_MOD_CONTENT.nodes[modNodeTemplate(kind)].name } : {},
			...capabilities.defaultFilterItem ? { filterItem: capabilities.defaultFilterItem } : {},
			...capabilities.defaultMiningTarget ? {
				miningTarget: capabilities.defaultMiningTarget,
				miningProgress: 0
			} : {}
		};
		if (isCartKind(kind)) Object.assign(node, cartUpgrade(this.state.research.completed, endgameRank(this.state, "trainFreightCapacity")));
		node.constructionMs = modNode(kind)?.constructionMs ?? node.constructionMs * modRule("constructionMultiplier");
		if (modNode(kind)?.name) node.name = modNode(kind).name;
		let pairedNode;
		if (roadPair) {
			Object.assign(node, roadPair.local, {
				roadMode: "export",
				pairedSectorId: roadPair.sector.id
			});
			const pair = {
				...clone$1(node),
				...roadPair.remote,
				id: preview ? "__placement-preview-pair__" : this.makeId("road"),
				roadMode: "import",
				pairedSectorId: this.getSector().id,
				input: {},
				output: {},
				progressMs: 0
			};
			node.pairedRoadId = pair.id;
			pair.pairedRoadId = node.id;
			pairedNode = pair;
		}
		const field = getWorldFieldSize(this.state);
		const localClear = canPlaceNode(node, this.getSector().nodes, field);
		const pairClear = !(pairedNode && roadPair && !canPlaceNode(pairedNode, roadPair.sector.nodes, field));
		const error = lockedBotPlant ? "Complete Suppression Bot research to build a Bot Plant." : lockedStorage ? ["woodenChest", "chest"].includes(kind) ? "Complete Road research to build a Cart." : "Research this storage node before building it." : uniqueNodeBlocked ? "This unique node already exists." : capabilities.pairedSectorPlacement && !roadPair ? "Unlock an adjacent map before placing a road to it." : crossingRequirement ? crossingRequirement : channelsFull ? `This boundary allows ${roadChannels(this.state)} Roads per map face, counting sending and receiving endpoints together. Use another face or remove a Road${roadChannels(this.state) < 3 ? ", or research Road Channels" : ""}.` : !localClear ? `The endpoint on map ${this.getSector().id} needs clearance from the field boundary, other nodes and obstructions. Choose another position.` : !pairClear ? `The paired endpoint on adjacent map ${roadPair.sector.id} is blocked. Move this road along the boundary, or clear room on that map.` : void 0;
		return {
			node,
			pairedNode,
			roadPair,
			valid: !error,
			error,
			crossingRequirement
		};
	}
	getNodePlacementPreview(kind, x, y) {
		const plan = this.planNodePlacement(kind, x, y, true);
		if (!plan) return;
		const { node, pairedNode, roadPair, valid } = plan;
		return {
			node,
			valid,
			road: roadPair && pairedNode && Math.abs(roadPair.score) <= getNodeSize(node).w ? {
				sector: roadPair.sector,
				endpoint: pairedNode,
				localFacing: roadPair.side
			} : void 0,
			crossingRequirement: plan.crossingRequirement
		};
	}
	getNodePlacementError(kind, x, y) {
		return this.planNodePlacement(kind, x, y, true)?.error ?? "Choose an unlocked node and a clear location on this map.";
	}
	findRoadPair(x, y) {
		const current = this.getSector();
		const field = getWorldFieldSize(this.state);
		const candidate = [
			{
				score: x,
				x: current.x - 1,
				y: current.y,
				side: "east"
			},
			{
				score: field.width - x,
				x: current.x + 1,
				y: current.y,
				side: "west"
			},
			{
				score: y,
				x: current.x,
				y: current.y - 1,
				side: "south"
			},
			{
				score: field.height - y,
				x: current.x,
				y: current.y + 1,
				side: "north"
			}
		].sort((a, b) => a.score - b.score)[0];
		const sector = this.state.sectors[sectorId(candidate.x, candidate.y)];
		if (!sector?.unlocked) return;
		return {
			...candidate,
			...pairedRoadPositions({
				x,
				y
			}, candidate.side, field),
			sector
		};
	}
};
//#endregion
//#region src/persistence/storageKeys.ts
var AUTOSAVE_KEY = "factorinode.temporary-save.v1";
//#endregion
//#region src/persistence/autosave.ts
var listeners = /* @__PURE__ */ new Set();
/** A failed atomic storage write leaves the previous autosave intact. */
function writeAutosave(state) {
	localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
	for (const listener of [...listeners]) try {
		listener();
	} catch {}
}
//#endregion
//#region src/simulation/researchStatus.ts
function outstandingResearchCores(research) {
	const project = getResearchProject(research.selected);
	if (!project || atResearchCap(project, research) || project.trigger || !isResearchAvailable(project, research.completed) || !project.repeatable && research.completed.includes(project.id)) return [];
	const costs = getResearchCostsForState(project, research);
	return Object.keys(costs).filter((item) => (research.contributed[item] ?? 0) < (costs[item] ?? 0));
}
function isResearchCycleActive(node, research) {
	if (node.disabled || node.processingPaused || research.paused) return false;
	const required = outstandingResearchCores(research);
	return required.length > 0 && required.every((item) => (node.input[item] ?? 0) >= 1);
}
//#endregion
//#region src/simulation/researchRuntime.ts
/** Research lifecycle owns payments, milestones, and project selection. State is read lazily so undo/load remain valid. */
var ResearchRuntime = class {
	getState;
	publish;
	event;
	journalElapsedMs;
	efficiencyMultiplier;
	onAreaExpanded;
	onMapFunded;
	constructor(getState, publish, event, journalElapsedMs, efficiencyMultiplier, onAreaExpanded, onMapFunded) {
		this.getState = getState;
		this.publish = publish;
		this.event = event;
		this.journalElapsedMs = journalElapsedMs;
		this.efficiencyMultiplier = efficiencyMultiplier;
		this.onAreaExpanded = onAreaExpanded;
		this.onMapFunded = onMapFunded;
	}
	get state() {
		return this.getState();
	}
	reconcileResearchSelection() {
		const research = this.state.research;
		if (this.state.mapResearchMode === "points" && research.mapNodeQuote) delete research.mapNodeQuote.destination;
		if (research.queue !== void 0) research.queue = Array.isArray(research.queue) ? [...new Set(research.queue)].filter((id) => typeof id === "string" && this.queueProjectValid(id)).slice(0, 4) : [];
		if (typeof research.paused !== "boolean") delete research.paused;
		if (!research.mapNodeQuote?.destination) research.mapNodePricingPhase ??= mapNodePricingPhaseForState(research);
		const selectedId = this.state.research.selected;
		if (!selectedId) {
			this.advanceQueue();
			return;
		}
		const project = getResearchProject(selectedId);
		if (!(!project || atResearchCap(project, this.state.research) || project.trigger || !isResearchAvailable(project, this.state.research.completed) || !project.repeatable && this.state.research.completed.includes(selectedId) || selectedId === "mapNode" && !research.mapNodeQuote?.destination && remainingMapNodePurchases(this.state) === 0)) {
			if (selectedId === "mapNode") this.quoteMapNodeResearch();
			return;
		}
		if (project && !isResearchAvailable(project, research.completed) && Object.values(research.contributed).some((amount) => (amount ?? 0) > 0)) (research.projectContributions ??= {})[selectedId] = { ...research.contributed };
		this.state.research.selected = void 0;
		this.state.research.contributed = {};
		if (selectedId === "mapNode") delete research.mapNodeQuote;
		this.advanceQueue();
	}
	queueProjectValid(id) {
		const project = getResearchProject(id);
		return Boolean(project && !project.trigger && !atResearchCap(project, this.state.research) && (project.repeatable || !this.state.research.completed.includes(id)) && (id !== "mapNode" || remainingMapNodePurchases(this.state) > 0 || this.state.research.mapNodeQuote?.destination));
	}
	advanceQueue() {
		const research = this.state.research;
		if (!research.queue) return;
		research.queue = research.queue.filter((id) => this.queueProjectValid(id));
		if (research.paused || research.selected || !research.queue.length) return;
		this.selectResearch(research.queue[0], true);
	}
	queueResearch(id, { adoptSelected = true } = {}) {
		const research = this.state.research;
		const project = getResearchProject(id);
		if (!this.queueProjectValid(id) || !project || !isResearchAvailable(project, research.completed)) return "unavailable";
		if (id === "mapNode" && usesDestinationMapPricing(this.state) && !pendingMapPayment(this.state)) return "map-destination";
		if (adoptSelected && !research.queue && research.selected === id) {
			research.queue = [id];
			this.publish();
			return "added";
		}
		const queue = research.queue ?? (adoptSelected && research.selected ? [research.selected] : []);
		if (queue.includes(id)) return "duplicate";
		if (queue.length >= 4) return "full";
		research.queue = [...queue, id];
		this.advanceQueue();
		this.publish();
		return "added";
	}
	removeQueuedResearch(id) {
		const research = this.state.research;
		if (!research.queue?.includes(id)) return;
		research.queue = research.queue.filter((queued) => queued !== id);
		if (research.selected === id) this.selectResearch(void 0, true);
		this.advanceQueue();
		this.publish();
	}
	/** Return from a priority task without changing the player's explicit pause. */
	releasePriorityResearch(id) {
		const research = this.state.research;
		if (research.selected !== id) return;
		if (research.queue) research.queue = research.queue.filter((queued) => queued !== id);
		this.selectResearch(void 0, true);
		this.advanceQueue();
		this.publish();
	}
	setResearchPaused(paused) {
		this.state.research.paused = paused;
		if (!paused) this.advanceQueue();
		this.publish();
	}
	quoteMapNodeResearch() {
		const research = this.state.research;
		const completion = research.repeatableCompletions?.mapNode ?? 0;
		if (research.mapNodeQuote?.completion === completion) return;
		const phase = mapNodePricingPhaseForState(research);
		if (phase) research.mapNodePricingPhase = phase;
		research.mapNodeQuote = {
			completion,
			costs: getResearchCostsForState(getResearchProject("mapNode"), research)
		};
	}
	completeResearch(projectId, elapsedMs = this.journalElapsedMs()) {
		const project = getResearchProject(projectId);
		if (!project || atResearchCap(project, this.state.research)) return;
		if (!project.repeatable && !this.state.research.unlocked.includes(projectId)) this.state.research.unlocked.push(projectId);
		if (project.repeatable) {
			const repeatable = this.state.research.repeatableCompletions ??= {};
			repeatable[projectId] = (repeatable[projectId] ?? 0) + 1;
		} else if (!this.state.research.completed.includes(projectId)) this.state.research.completed.push(projectId);
		if (projectId === "trucks" || projectId === "trains" || projectId === "trainFreightCapacity") applyCartUpgrades(this.state);
		if (projectId === "areaExpansion1" || projectId === "areaExpansion2") this.onAreaExpanded(projectId);
		if (projectId === "efficientLandfill") {
			for (const sector of Object.values(this.state.sectors)) for (const node of sector.nodes) if (node.kind === "big-hole") reconcileHole(node, this.state);
		}
		const destination = projectId === "mapNode" ? this.state.research.mapNodeQuote?.destination : void 0;
		const opened = destination !== void 0 && this.onMapFunded(destination);
		if (projectId === "exploration" || projectId === "mapNode" && !opened) this.state.research.mapPoints++;
		if (projectId === "mapNode") delete this.state.research.mapNodeQuote;
		if (this.state.research.projectContributions) delete this.state.research.projectContributions[projectId];
		if (this.state.research.selected === projectId) {
			this.state.research.contributed = {};
			this.state.research.selected = void 0;
			this.resetResearchCycles();
		}
		if (projectId === "precisionControl" && !this.state.research.completed.includes("sortingTools")) this.completeResearch("sortingTools", elapsedMs);
		for (const definition of Object.values(NODE_DEFINITIONS)) if (!definition.hidden && definition.unlockResearch === projectId) (this.state.discoveryTimes ??= {})[definition.kind] ??= elapsedMs;
		this.event("ResearchCompleted", `${project.name} research complete. ${opened ? "Map node unlocked." : project.unlock}`, projectId, elapsedMs);
		if (this.state.research.queue) this.state.research.queue = this.state.research.queue.filter((id) => id !== projectId);
		this.advanceQueue();
	}
	evaluateMilestones() {
		const elapsedMs = this.journalElapsedMs();
		const produced = this.state.produced ?? {};
		if ((produced["final-core"] ?? 0) > 0) this.state.finalCoreProduced = true;
		if (this.state.finalCoreProduced && !this.state.research.completed.includes("finalCoreProduction")) {
			this.state.research.completed.push(FINAL_CORE_PRODUCTION);
			if (!this.state.research.unlocked.includes("finalCoreProduction")) this.state.research.unlocked.push(FINAL_CORE_PRODUCTION);
		}
		const extracted = this.state.extracted ?? {};
		const nodes = Object.values(this.state.sectors).flatMap((sector) => sector.nodes);
		for (const project of RESEARCH_PROJECTS) {
			if (!project.trigger || this.state.research.completed.includes(project.id)) continue;
			if (project.trigger.id === "complex-core-unlocked" ? this.state.research.completed.includes("complexCore") : project.trigger.id === "complex-core-produced" ? (produced["command-core"] ?? 0) > 0 : project.trigger.id === "encounter" ? (project.trigger.kinds ?? []).some((kind) => this.state.encounters?.includes(kind)) : project.trigger.id === "dwarven-mythril-produced" ? Boolean(this.state.dwarvenMythrilProduced) : project.trigger.id === "precision-control" ? this.state.research.completed.includes("precisionControl") : project.trigger.id === "connection" ? Boolean(this.state.hasCreatedConnection) : project.trigger.id === "assembler-built" ? nodes.some((node) => node.kind === "assembler") : project.trigger.id === "simple-core-produced" ? (produced["simple-core"] ?? 0) > 0 : project.trigger.id === "basic-core-produced" ? (produced["basic-core"] ?? 0) > 0 : project.trigger.id === "wood-extracted" ? (extracted.wood ?? 0) > 0 : project.trigger.id === "motor-produced" ? (produced.motor ?? 0) > 0 : project.trigger.id === "metal-extracted" ? (extracted.iron ?? 0) + (extracted.copper ?? 0) + (extracted.mythril ?? 0) > 0 : project.trigger.id === "plate-produced" ? (produced["iron-plate"] ?? 0) + (produced["copper-plate"] ?? 0) + (produced["mythril-plate"] ?? 0) > 0 : project.trigger.id === "refiner-unlocked" ? this.state.research.completed.includes("refiner") : project.trigger.id === "refiner-produced" ? Boolean(this.state.hasProducedWithRefiner) : project.trigger.id === "monster-camp" ? nodes.some((node) => node.kind === "monster-camp") : false) this.completeResearch(project.id, elapsedMs);
		}
		this.advanceQueue();
	}
	simulateResearch(node, dt) {
		if (this.state.research.paused) return;
		const selected = getResearchProject(this.state.research.selected);
		if (!selected || atResearchCap(selected, this.state.research) || selected.trigger || !isResearchAvailable(selected, this.state.research.completed) || !selected.repeatable && this.state.research.completed.includes(selected.id)) {
			node.progressMs = 0;
			return;
		}
		if (selected.id === "mapNode") {
			if (!this.state.research.mapNodeQuote?.destination && remainingMapNodePurchases(this.state) === 0) {
				this.reconcileResearchSelection();
				node.progressMs = 0;
				return;
			}
			this.quoteMapNodeResearch();
			const destination = this.state.research.mapNodeQuote?.destination;
			if (destination) {
				const [x, y] = destination.split(",").map(Number);
				if (!canPurchaseMap(this.state, x, y)) {
					node.progressMs = 0;
					return;
				}
			}
		}
		const costs = getResearchCostsForState(selected, this.state.research);
		const outstanding = Object.keys(costs).filter((item) => (this.state.research.contributed[item] ?? 0) < (costs[item] ?? 0));
		if (!outstanding.length) {
			node.progressMs = 0;
			this.completeResearch(selected.id);
			return;
		}
		if (outstanding.some((item) => (node.input[item] ?? 0) <= 0)) {
			node.progressMs = 0;
			return;
		}
		node.progressMs += dt;
		const duration = RESEARCH_CENTER_BASE_CYCLE_MS * this.efficiencyMultiplier(node.kind);
		if (node.progressMs < duration) return;
		node.progressMs %= duration;
		for (const item of outstanding) {
			node.input[item]--;
			this.state.research.contributed[item] = (this.state.research.contributed[item] ?? 0) + 1;
		}
		node.researchConsumption = {
			atMs: this.state.playTimeMs,
			cycleMs: duration
		};
		if (Object.entries(costs).every(([item, cost]) => (this.state.research.contributed[item] ?? 0) >= (cost ?? 0))) this.completeResearch(selected.id);
		if (!isResearchCycleActive(node, this.state.research)) node.progressMs = 0;
	}
	startMapResearch(x, y) {
		const research = this.state.research;
		if (research.mapPoints > 0 && !(research.mapNodeQuote?.destination === `${x},${y}` && pendingMapPayment(this.state))) return false;
		const costs = destinationMapCosts(this.state, x, y);
		if (!costs) return false;
		const destination = `${x},${y}`;
		if (research.mapNodeQuote?.destination !== destination && pendingMapPayment(this.state)) return false;
		if (research.mapNodeQuote?.destination !== destination) {
			research.mapNodeQuote = {
				completion: research.repeatableCompletions?.mapNode ?? 0,
				costs,
				destination
			};
			if (research.selected === "mapNode") {
				this.resetResearchCycles(true);
				this.publish();
				return true;
			}
		}
		this.selectResearch("mapNode");
		return true;
	}
	selectResearch(id, fromQueue = false) {
		const research = this.state.research;
		const current = research.selected;
		const project = getResearchProject(id);
		if (id === current || id && (!project || atResearchCap(project, research) || project.trigger || !isResearchAvailable(project, research.completed) || !project.repeatable && research.completed.includes(id))) return;
		if (id === "mapNode" && !research.mapNodeQuote?.destination && (!remainingMapNodePurchases(this.state) || usesDestinationMapPricing(this.state) && !pendingMapPayment(this.state))) return;
		const contributions = research.projectContributions ??= {};
		if (current) contributions[current] = { ...research.contributed };
		if (current === "mapNode" && this.state.mapResearchMode !== "points" && !research.mapNodeQuote?.destination && (!usesDestinationMapPricing(this.state) || !pendingMapPayment(this.state))) delete research.mapNodeQuote;
		research.selected = id;
		if (!fromQueue && id === void 0 && research.queue?.length) research.paused = true;
		if (id === "mapNode") this.quoteMapNodeResearch();
		research.contributed = { ...id ? contributions[id] : {} };
		this.resetResearchCycles(true);
		this.publish();
	}
	resetResearchCycles(clearConsumption = false) {
		Object.values(this.state.sectors).forEach((sector) => sector.nodes.filter((node) => hasNodeBehavior(node.kind, "research")).forEach((node) => {
			node.progressMs = 0;
			if (clearConsumption) delete node.researchConsumption;
		}));
	}
};
//#endregion
//#region src/domain/audioPreferences.ts
var DEFAULT_AUDIO_PREFERENCES = {
	effectsVolume: 50,
	musicVolume: 50,
	effectsMuted: false,
	musicMuted: false
};
var level = (value) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 50;
function audioPreferences(value = {}) {
	return {
		effectsVolume: level(value.effectsVolume),
		musicVolume: level(value.musicVolume),
		effectsMuted: value.effectsMuted === true,
		musicMuted: value.musicMuted === true
	};
}
//#endregion
//#region src/domain/researchHintHistory.ts
/** Hint metadata is optional; malformed entries must not prevent a factory load. */
function normalizeResearchHintHistory(value) {
	if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
	const record = value;
	const entries = /* @__PURE__ */ new Map();
	for (const hint of Array.isArray(record.unlocked) ? record.unlocked : []) {
		if (!hint || typeof hint.title !== "string" || !hint.title.trim() || typeof hint.detail !== "string") continue;
		if (entries.size < 256 || entries.has(hint.title)) entries.set(hint.title, {
			title: hint.title,
			detail: hint.detail
		});
	}
	return {
		assignmentAcknowledged: record.assignmentAcknowledged === true,
		unlocked: [...entries.values()]
	};
}
/** Undo rewinds factory commands, while knowledge already earned stays available. */
function mergeResearchHintHistory(previous, learned) {
	const before = normalizeResearchHintHistory(previous), after = normalizeResearchHintHistory(learned);
	if (!before && !after) return void 0;
	return normalizeResearchHintHistory({
		assignmentAcknowledged: before?.assignmentAcknowledged || after?.assignmentAcknowledged,
		unlocked: [...before?.unlocked ?? [], ...after?.unlocked ?? []]
	});
}
//#endregion
//#region src/simulation/upgradesMigration.ts
/** Keep earned recipe IDs and payments; applied-mod adoption remains deferred. */
function migrateUpgrades(state) {
	if (!state.mod) migrateCoreResearch(state);
	const research = state.research;
	if (research.endgameUnlockVersion !== 1) {
		const previousRecipes = research.completed.includes("complexCore") || research.completed.includes("cornerComponents");
		const previousMarkers = previousRecipes || worldCornerIds(worldGridSize(state)).some((id) => {
			const sector = state.sectors[id];
			return sector?.unlocked && (sector.visited || id === state.activeSectorId) && sector.nodes.some((node) => node.kind === "cornerChallenge");
		});
		if (previousRecipes) research.legacyHalfRecipesUnlocked = true;
		if (previousMarkers) research.legacyCornerLocationsRevealed = true;
		research.endgameUnlockVersion = 1;
	}
	if (state.mod) return;
	state.mapResearchMode = "points";
	if (research.mapNodeQuote) delete research.mapNodeQuote.destination;
	const highest = BOT_UPGRADES.reduce((last, upgrade, index) => research.completed.includes(upgrade.id) ? index : last, -1);
	for (const upgrade of BOT_UPGRADES.slice(0, highest + 1)) {
		if (!research.completed.includes(upgrade.id)) research.completed.push(upgrade.id);
		if (!research.unlocked.includes(upgrade.id)) research.unlocked.push(upgrade.id);
	}
	if (research.queue === void 0) research.queue = research.selected && !BOT_UPGRADES.some((upgrade) => upgrade.id === research.selected) ? [research.selected] : [];
	research.paused ??= false;
}
//#endregion
//#region src/simulation/stateLifecycle.ts
/** Shared load preconditions only. Callers retain catalog, normalization and publication order. */
function initializeStateCollections(state) {
	Object.assign(state.preferences, audioPreferences(state.preferences));
	state.produced ??= {};
	state.extracted ??= {};
	state.hasCreatedConnection ??= false;
	state.research.completed ??= [];
	state.research.repeatableCompletions ??= {};
	state.research.projectContributions ??= {};
	migrateUpgrades(state);
	state.inFlightTransfers ??= [];
}
/** Carry earned knowledge into a command snapshot; developer reveal has its own rewind policy. */
function retainUndoKnowledge(previous, current, options) {
	Object.assign(previous.preferences, audioPreferences(current.preferences));
	if (current.devTutorialPromptsSuppressed) previous.devTutorialPromptsSuppressed = true;
	if (previous.researchHintHistory || current.researchHintHistory) previous.researchHintHistory = mergeResearchHintHistory(previous.researchHintHistory, current.researchHintHistory);
	if (!options.restoringMapReveal) previous.encounters = [.../* @__PURE__ */ new Set([...previous.encounters ?? [], ...current.encounters ?? []])];
	previous.tutorialPromptsSeen = [.../* @__PURE__ */ new Set([...previous.tutorialPromptsSeen ?? [], ...current.tutorialPromptsSeen ?? []])];
	previous.resourceDepletionLog = current.resourceDepletionLog;
	for (const [id, sector] of Object.entries(current.sectors)) {
		const previousSector = previous.sectors[id];
		if (!previousSector) continue;
		if (sector.visited && !options.restoringMapReveal) previousSector.visited = true;
		previousSector.resourceDepletionPending = sector.resourceDepletionPending;
	}
}
//#endregion
//#region src/simulation/landmarkRuntime.ts
var total$1 = (bag) => Object.values(bag).reduce((a, b) => a + (b ?? 0), 0);
/** The consumed item itself is the paid batch and reserves two output spaces. */
function simulateUnknownDevice(state, node, dt) {
	if (!node.activeCore) {
		node.inputQueue = reconcileQueue(node.inputQueue, node.input);
		if (total$1(node.output) > 3 || !node.inputQueue.length) return;
		const core = node.inputQueue[0];
		if (!CORE_ITEMS$1.includes(core)) return;
		node.inputQueue.shift();
		node.input[core]--;
		node.activeCore = core;
		node.progressMs = 0;
	}
	node.progressMs += dt;
	if (node.progressMs >= 5e3) {
		const core = node.activeCore;
		queueOutputs(node, { [core]: 2 });
		(state.produced ??= {})[core] = (state.produced?.[core] ?? 0) + 2;
		delete node.activeCore;
		node.progressMs = 0;
	}
}
//#endregion
//#region src/simulation/landmarkGeneration.ts
function randomFor(seed) {
	let n = seed ^ 1279348292;
	return () => {
		n += 1831565813;
		let t = Math.imul(n ^ n >>> 15, 1 | n);
		t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
function shuffle(values, random) {
	const result = [...values];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}
/** Independent RNG and saved natural layouts protect existing geography and discovery order. */
function initializeLandmarks(state) {
	state.landmarkVersion = 0;
	delete state.landmarkLayout;
	if (state.isTraining || worldGridSize(state) !== 11) {
		state.landmarkVersion = 0;
		delete state.landmarkLayout;
		return;
	}
	const random = randomFor(state.seed);
	const rapid = shuffle([
		"refiner",
		"smelter",
		"smelter",
		"assembler",
		"advancedAssembler"
	], random);
	const doubler = shuffle([
		"refiner",
		"assembler",
		"advancedAssembler"
	], random);
	const slots = [{
		type: "rapid",
		kind: "refiner",
		min: 1,
		max: 1,
		early: true
	}, {
		type: "unknown",
		kind: "refiner",
		min: 8,
		max: 8
	}];
	for (const [min, max, rs, ts, ds, reclaimer] of [
		[
			1,
			2,
			0,
			1,
			0,
			0
		],
		[
			3,
			4,
			2,
			2,
			1,
			0
		],
		[
			5,
			6,
			1,
			2,
			1,
			1
		],
		[
			7,
			9,
			2,
			1,
			1,
			0
		]
	]) {
		for (let i = 0; i < rs; i++) slots.push({
			type: "rapid",
			kind: rapid.shift(),
			min,
			max
		});
		for (let i = 0; i < ts; i++) slots.push({
			type: "tri",
			kind: "extractor",
			min,
			max
		});
		for (let i = 0; i < ds; i++) slots.push({
			type: "doubler",
			kind: doubler.shift(),
			min,
			max
		});
		if (reclaimer) slots.push({
			type: "reclaimer",
			kind: "recycler",
			min,
			max
		});
	}
	const coordinates = Array.from({ length: 121 }, (_, i) => ({
		x: i % 11,
		y: Math.floor(i / 11)
	}));
	const used = [];
	const counts = [
		0,
		0,
		0,
		0
	];
	const quadrant = (x, y) => (x < 5 ? 0 : 1) + (y < 5 ? 0 : 2);
	const layout = [];
	for (const slot of slots) {
		const candidates = shuffle(coordinates.filter((c) => sectorDistance(c.x, c.y) >= slot.min && sectorDistance(c.x, c.y) <= slot.max && !used.some((p) => p.x === c.x && p.y === c.y)), random);
		candidates.sort((a, b) => {
			const score = (c) => counts[quadrant(c.x, c.y)] * 4 + used.filter((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) === 1).length;
			return score(a) - score(b);
		});
		let chosen;
		for (const c of candidates) {
			const sector = sectorForState(state, c.x, c.y);
			sector.lastSimulatedAt = 0;
			if (slot.early && sector.nodes.some((n) => getNodeCapabilities(n.kind).worldObstacle || [
				"sortingStation",
				"resourceGolem",
				"abandonedFabricator"
			].includes(n.kind))) continue;
			const machine = {
				id: `landmark-${sector.id}`,
				kind: slot.kind,
				landmark: slot.type,
				name: "",
				x: 0,
				y: 0,
				rotation: 0,
				input: {},
				output: {},
				progressMs: 0,
				cycleMs: slot.type === "unknown" || slot.type === "tri" ? 5e3 : 0,
				constructedAt: 0,
				constructionMs: 0,
				triOutput: slot.type === "tri" ? [
					0,
					0,
					0
				] : void 0
			};
			machine.name = landmarkName(machine);
			const insets = borderTerrainInsets(state, sector.id, {
				width: BASE_WORLD_SIZE.width * 1.5,
				height: BASE_WORLD_SIZE.height * 1.5
			});
			const field = getWorldFieldSize(state);
			const valid = () => canPlaceGeneratedNode(machine, sector.nodes, field, insets) && !sector.nodes.some((n) => n.kind === "resourceGolem" && Math.hypot(n.x - machine.x, n.y - machine.y) < 1e3);
			let source;
			if (slot.type === "tri") {
				sources: for (const reserve of shuffle(sector.nodes.filter((n) => n.resourceItem && [
					"wood",
					"stone",
					"iron",
					"copper"
				].includes(n.resourceItem) && !n.guardedCampId && !n.infiniteResource && n.kind !== "lake"), random)) for (const [dx, dy] of [
					[360, 0],
					[-360, 0],
					[0, 360],
					[0, -360],
					[440, 0],
					[-440, 0]
				]) {
					machine.x = reserve.x + dx;
					machine.y = reserve.y + dy;
					machine.resourceItem = reserve.resourceItem;
					if (valid() && !connectionBlockedByWorld(reserve, machine, {
						fromPort: 0,
						toPort: 0
					}, sector.nodes)) {
						source = reserve;
						break sources;
					}
				}
				if (!source) continue;
			} else {
				let found = false;
				for (let attempt = 0; attempt < 400 && !found; attempt++) {
					machine.x = 240 + random() * (field.width - 480);
					machine.y = 220 + random() * (field.height - 440);
					found = valid();
				}
				if (!found) continue;
			}
			sector.nodes.push(machine);
			if (source) sector.connections.push({
				id: `landmark-source-${sector.id}`,
				from: source.id,
				to: machine.id,
				fromPort: 0,
				toPort: 0,
				item: source.resourceItem,
				createdAt: 0
			});
			chosen = sector;
			break;
		}
		if (!chosen) throw new Error(`Cannot place ${slot.type} landmark for seed ${state.seed}, tiers ${slot.min}-${slot.max}`);
		used.push({
			x: chosen.x,
			y: chosen.y
		});
		counts[quadrant(chosen.x, chosen.y)]++;
		layout.push({
			sector: chosen,
			nodeId: `landmark-${chosen.id}`
		});
	}
	state.landmarkVersion = 1;
	state.landmarkLayout = layout;
}
//#endregion
//#region src/simulation/machineEfficiencyMigration.ts
var replacements = {
	pressureSystems: ["fluidLink", 5],
	highPressureIntakes: ["fluidLink", 6],
	planterThroughput: ["treePlanter", 6],
	mineralRecovery1: ["recycler", 4]
};
var oldRecipeFamilies = {
	"mithril-mesh": "advancedAssembler",
	"efficient-mythril-mesh": "advancedAssembler",
	"composite-mythril-gear": "assembler",
	"composite-mythril-wire": "assembler",
	"recover-crust": "separationFurnace"
};
/** Exchange retired purchases once, retain Core-tier identities and preserve paid batches. */
function migrateMachineEfficiency(state) {
	if (state.machineEfficiencyVersion) return;
	const research = state.research, oldCompleted = [...research.completed];
	const oldMultiplier = (family) => {
		if (!family || [
			"fluidLink",
			"recycler",
			"treePlanter"
		].includes(family)) return 1;
		for (let tier = 6; tier >= 1; tier--) if (oldCompleted.includes(`${family}${tier}`)) return (10 - tier) / 10;
		return 1;
	};
	const oldProjectCost = (id) => {
		const definition = MACHINE_EFFICIENCY.find((d) => id.replace(/\d+$/, "") === d.family);
		const tier = Number(id.match(/\d+$/)?.[0]);
		if (definition && tier >= 1 && tier <= 6 && definition.family !== "treePlanter") return Object.fromEntries(EFFICIENCY_CORES.slice(0, tier).map((core) => [core, 5 + tier * 5]));
		return LATE_RESEARCH.find((p) => p.id === id)?.costs ?? {};
	};
	const retired = (id) => Boolean(replacements[id]) || id === "treePlanter1" || MACHINE_EFFICIENCY.some((d) => id !== d.family && id.replace(/\d+$/, "") === d.family && Number(id.match(/\d+$/)?.[0]) < d.start);
	const refund = (costs) => {
		const pool = Object.values(state.sectors).flatMap((s) => s.nodes).find((n) => n.kind === "researchCenter" || n.kind === "research-center")?.input ?? (state.globalPool ??= {});
		for (const [item, amount] of Object.entries(costs)) if (amount && amount > 0) pool[item] = (pool[item] ?? 0) + amount;
	};
	research.completed = oldCompleted.filter((id) => !retired(id));
	research.unlocked = research.unlocked.filter((id) => !retired(id));
	const granted = /* @__PURE__ */ new Set(), specialCredit = {};
	for (const id of oldCompleted.filter(retired)) {
		const target = replacements[id];
		if (!target) {
			refund(oldProjectCost(id));
			continue;
		}
		for (const [item, count] of Object.entries(oldProjectCost(id))) specialCredit[item] = (specialCredit[item] ?? 0) + count;
		const definition = efficiencyDefinition(target[0]);
		for (let tier = definition.start; tier <= target[1]; tier++) {
			const next = `${target[0]}${tier}`;
			if (!research.completed.includes(next)) {
				research.completed.push(next);
				granted.add(next);
			}
			if (!research.unlocked.includes(next)) research.unlocked.push(next);
		}
	}
	for (const id of granted) for (const [item, count] of Object.entries(getResearchProject(id).costs)) specialCredit[item] = (specialCredit[item] ?? 0) - count;
	refund(specialCredit);
	const contributions = research.projectContributions ??= {};
	if (research.selected && retired(research.selected)) {
		const saved = contributions[research.selected] ?? {};
		for (const [item, count] of Object.entries(research.contributed)) saved[item] = Math.max(saved[item] ?? 0, count);
		contributions[research.selected] = saved;
		research.selected = void 0;
		research.contributed = {};
	}
	for (const [id, paid] of Object.entries(contributions)) if (retired(id)) {
		refund(paid);
		delete contributions[id];
	}
	for (const node of Object.values(state.sectors).flatMap((sector) => sector.nodes)) {
		const family = getNodeCapabilities(node.kind).efficiencyFamily;
		const recipe = RECIPES[node.batch?.recipeId ?? node.recipeId ?? ""];
		if (node.kind === "treePlanter" || node.kind === "tree-planter") {
			const previous = (oldCompleted.includes("treePlanter1") ? 900 : 1e3) / (oldCompleted.includes("planterThroughput") ? 10 : 1);
			node.progressMs *= 250 * getEfficiencyMultiplier("treePlanter", research.completed) / previous;
			node.cycleMs = 250;
		} else if (family && family !== "fluidLink") {
			const oldFactor = oldMultiplier(oldRecipeFamilies[recipe?.id] ?? family) * (recipe?.recovery && oldCompleted.includes("mineralRecovery1") ? .9 : 1);
			const factor = getEfficiencyMultiplier(family, research.completed);
			node.progressMs *= factor / oldFactor;
			if ((node.kind === "researchCenter" || node.kind === "research-center") && !research.selected) node.progressMs = 0;
			if (node.researchConsumption) node.researchConsumption.cycleMs = RESEARCH_CENTER_BASE_CYCLE_MS * factor;
		}
	}
	state.machineEfficiencyVersion = 1;
}
//#endregion
//#region src/content/retiredNodes.ts
function isRetiredWasteNode(kind) {
	return kind === "slagHopper" || kind === "wasteLink";
}
function migratedWasteNodeName(name) {
	return [
		"Slag Hopper",
		"Waste Link",
		"Waste Batch Link"
	].includes(name) ? "Waste Bin" : name;
}
/** Retain old factories and templates while removing the dedicated machine kind. */
function migrateRetiredNodes(state) {
	const groups = [...Object.values(state.sectors).map((sector) => sector.nodes), ...(state.factoryTemplates ?? []).map((template) => template.nodes)];
	for (const nodes of groups) for (const node of nodes) {
		if (node.kind === "researchCenter" || node.kind === "research-center") node.cycleMs = RESEARCH_CENTER_BASE_CYCLE_MS;
		const savedKind = node.kind;
		if (isRetiredWasteNode(savedKind)) {
			if (savedKind === "wasteLink" && node.capacity === 160) node.capacity = LATE_CAPABILITIES.wasteHopper.defaultCapacity;
			node.kind = "wasteHopper";
			node.name = migratedWasteNodeName(node.name);
			if (node.modBaseName !== void 0) node.modBaseName = migratedWasteNodeName(node.modBaseName);
		}
		if (savedKind !== "automataCoreAssembler") continue;
		node.kind = "assembler";
		if (node.name === "Automata Core Assembler") node.name = "Assembler";
		node.recipeId = "automata-core";
		node.cycleMs = RECIPES["automata-core"].cycleMs;
	}
	for (const graph of [...Object.values(state.sectors), ...state.factoryTemplates ?? []]) retirePowerGraph(graph);
	for (const sector of Object.values(state.sectors)) {
		const retired = new Set(sector.deferredPower?.nodes.map((node) => node.id));
		const removedEdges = new Set(sector.deferredPower?.connections.map((edge) => edge.id));
		const transfers = state.inFlightTransfers?.filter((transfer) => transfer.sectorId === sector.id && (transfer.item === "power" || retired.has(transfer.from) || retired.has(transfer.to) || removedEdges.has(transfer.connectionId) || transfer.routeConnectionIds?.some((id) => removedEdges.has(id)))) ?? [];
		if (!transfers.length) continue;
		((sector.deferredPower ??= {
			nodes: [],
			connections: []
		}).transfers ??= []).push(...transfers);
		const ids = new Set(transfers.map((transfer) => transfer.id));
		state.inFlightTransfers = state.inFlightTransfers?.filter((transfer) => !ids.has(transfer.id));
	}
	if (state.research.selected && (DEFERRED_POWER_RESEARCH.has(state.research.selected) || RETIRED_RESEARCH.has(state.research.selected))) {
		(state.research.projectContributions ??= {})[state.research.selected] = { ...state.research.contributed };
		delete state.research.selected;
		state.research.contributed = {};
	}
}
/** Archive obsolete equipment, wiring and energy instead of destroying saved factories. */
function retirePowerGraph(graph) {
	const retired = new Set(graph.nodes.filter((node) => DEFERRED_POWER_NODES.has(node.kind)).map((node) => node.id));
	const powerSources = /* @__PURE__ */ new Set([...retired, ...graph.nodes.filter((node) => (node.output.power ?? 0) > 0).map((node) => node.id)]);
	const joints = new Set(graph.nodes.filter((node) => node.kind === "joint").map((node) => node.id));
	let changed = true;
	while (changed) {
		changed = false;
		for (const edge of graph.connections) if (powerSources.has(edge.from) && joints.has(edge.to) && !powerSources.has(edge.to)) {
			powerSources.add(edge.to);
			changed = true;
		}
	}
	const edges = graph.connections.filter((edge) => retired.has(edge.from) || retired.has(edge.to) || powerSources.has(edge.from));
	const powered = graph.nodes.filter((node) => !retired.has(node.id) && ("power" in node.input || "power" in node.output));
	if (!retired.size && !edges.length && !powered.length) return;
	const archive = graph.deferredPower ??= {
		nodes: [],
		connections: []
	};
	archive.nodes.push(...graph.nodes.filter((node) => retired.has(node.id)));
	archive.connections.push(...edges);
	for (const node of powered) {
		(archive.buffers ??= {})[node.id] = {
			input: node.input.power ?? 0,
			output: node.output.power ?? 0
		};
		delete node.input.power;
		delete node.output.power;
	}
	const removed = new Set(edges.map((edge) => edge.id));
	graph.nodes = graph.nodes.filter((node) => !retired.has(node.id));
	graph.connections = graph.connections.filter((edge) => !removed.has(edge.id));
}
//#endregion
//#region src/simulation/campEffects.ts
/** Camp influence is the union of their visible polygons, against whole node bodies. */
function updateCampEncroachment(nodes) {
	const camps = nodes.filter((node) => node.kind === "monster-camp");
	if (!camps.length) return;
	for (const node of nodes) {
		if (isResourceBehavior(node.kind)) continue;
		if (isWorldObstacle(node.kind)) {
			node.disabled = false;
			continue;
		}
		node.disabled = camps.some((camp) => footprintsOverlap(camp, node));
	}
}
//#endregion
//#region src/simulation/devSource.ts
var resourceItems = () => expandPortFamily("RESOURCE");
/** Resolve one semantic input, looking through generic logistics only when needed. */
function devInputItems(target, port, wiring, state, seen = /* @__PURE__ */ new Set()) {
	const key = `${target.id}:${port}`;
	if (seen.has(key) || needsRecipeSelection(target)) return [];
	const family = getEffectiveNodeInputFamilies(target, state?.research.completed ?? [])[port];
	if (!family) return [];
	if (family in ITEM_NAMES) return [family];
	if (family === "POWER") return ["power"];
	if (getNodeCapabilities(target.kind).behavior === "research") return state ? outstandingResearchCores(state.research) : [];
	if (family === "ATTACK_POWER") return ["command-suppression-bot"];
	const allowed = expandPortFamily(family).filter((item) => !isCartKind(target.kind) || !isFluidItem(item));
	if (target.filterItem && allowed.includes(target.filterItem)) return [target.filterItem];
	const capabilities = getNodeCapabilities(target.kind);
	const path = new Set(seen).add(key);
	if (target.kind === "extractor" || capabilities.passThrough || ["buffer", "storage"].includes(capabilities.behavior) || target.kind === "warehouse" || target.kind === "fluidStorage" || capabilities.behavior === "road") {
		const downstream = wiring.connections.filter((edge) => edge.from === target.id).flatMap((edge) => {
			const destination = wiring.nodes.find((node) => node.id === edge.to);
			return destination ? devInputItems(destination, edge.toPort ?? 0, wiring, state, path) : [];
		});
		const choices = [...new Set(downstream)].filter((item) => target.kind === "extractor" ? resourceItems().includes(item) : allowed.includes(item));
		if (choices.length) return choices;
	}
	return [Object.keys({
		...target.input,
		...target.output
	}).find((item) => allowed.includes(item) && (target.input[item] ?? 0) + (target.output[item] ?? 0) > 0) ?? (allowed.includes("iron") ? "iron" : allowed[0])].filter((item) => Boolean(item));
}
/** An Extractor still mines on its ordinary cycle, from a virtual infinite reserve. */
function devExtractorMaterial(extractor, wiring, state) {
	return devInputItems(extractor, 0, wiring, state).find((item) => resourceItems().includes(item)) ?? "iron";
}
function supplyDevInputs(state, sector, lookups, capacity, options = {}) {
	const supplies = [];
	if (!sector.nodes.some((node) => node.kind === "devSource")) return supplies;
	const index = lookups.sector(sector);
	for (const edge of index.connections.values()) {
		const source = index.nodes.get(edge.from), target = index.nodes.get(edge.to);
		if (source?.kind !== "devSource" || source.disabled || !target || target.disabled) continue;
		if (target.kind === "extractor") continue;
		const items = devInputItems(target, edge.toPort ?? 0, sector, state);
		const perItem = target.kind !== "recycler" && (options.perItemCapacity?.(target) ?? Boolean(target.kind === "cornerChallenge" && target.cornerType === "foundry" || getNodeCapabilities(target.kind).perItemInputCapacity || target.recipeId));
		const pending = lookups.target(sector.id, target.id);
		let supplied;
		while (items.length) {
			const item = items.filter((item) => {
				const sameBuffer = (other) => target.kind === "recycler" ? other === "water" === (item === "water") : !perItem || other === item;
				const occupied = perItem ? target.input[item] ?? 0 : Object.entries(target.input).reduce((n, [key, q]) => n + (sameBuffer(key) ? q ?? 0 : 0), 0);
				const reserved = pending?.transfers.reduce((n, transfer) => n + (sameBuffer(transfer.item) ? transfer.amount ?? 1 : 0), 0) ?? 0;
				const limit = Math.max(capacity(target, item), RECIPES[target.recipeId ?? ""]?.inputs[item] ?? 0);
				return occupied + reserved < limit;
			}).sort((a, b) => (target.input[a] ?? 0) - (target.input[b] ?? 0))[0];
			if (!item) break;
			target.input[item] = (target.input[item] ?? 0) + 1;
			options.onSupply?.(target, item);
			supplied = item;
		}
		if (supplied) {
			edge.item = supplied;
			supplies.push({
				connectionId: edge.id,
				from: source.id,
				to: target.id,
				item: supplied
			});
		}
	}
	return supplies;
}
//#endregion
//#region src/simulation/roadTransport.ts
var total = (bag) => Object.values(bag).reduce((sum, amount) => sum + (amount ?? 0), 0);
/** Old Road cargo returns to connected inventories; any overflow stays in the shared pool. */
function recoverRoadStock(state, inputRoom) {
	const cargo = Object.values(state.sectors).flatMap((sector) => sector.nodes.filter((node) => node.kind === "road").map((road) => {
		const amounts = { ...road.input };
		for (const [item, amount] of Object.entries(road.output)) amounts[item] = (amounts[item] ?? 0) + amount;
		road.input = {};
		road.output = {};
		road.capacity = 0;
		return {
			sector,
			road,
			amounts
		};
	}));
	for (const { sector, road, amounts } of cargo) {
		const pairedSector = road.pairedSectorId ? state.sectors[road.pairedSectorId] : void 0;
		const pair = pairedSector?.nodes.find((node) => node.id === road.pairedRoadId && node.kind === "road");
		const endpoints = [{
			sector,
			road
		}, ...pairedSector && pair ? [{
			sector: pairedSector,
			road: pair
		}] : []];
		for (const [item, amount] of Object.entries(amounts)) {
			let remaining = Math.max(0, amount);
			for (const endpoint of endpoints) for (const cable of endpoint.sector.connections) {
				const receiving = endpoint.road.roadMode === "import";
				if (receiving ? cable.from !== endpoint.road.id : cable.to !== endpoint.road.id) continue;
				const neighbor = endpoint.sector.nodes.find((node) => node.id === (receiving ? cable.to : cable.from));
				if (!neighbor || neighbor.disabled || !isCartKind(neighbor.kind) || isFluidItem(item)) continue;
				const family = getEffectiveNodeOutputFamilies(neighbor)[cable.fromPort ?? 0];
				const room = receiving ? inputRoom(neighbor, cable.toPort ?? 0, item, endpoint.sector) : family && portFamilyAcceptsItem(family, item) ? Math.max(0, cartCapacity(neighbor) - total(neighbor.output) - total(neighbor.input)) : 0;
				const moved = Math.min(remaining, room);
				if (moved > 0) {
					if (receiving) {
						neighbor.input[item] = (neighbor.input[item] ?? 0) + moved;
						(neighbor.inputQueue ??= []).push(...Array(moved).fill(item));
					} else queueOutputs(neighbor, { [item]: moved });
					remaining -= moved;
				}
			}
			if (remaining > 0) (state.globalPool ??= {})[item] = (state.globalPool?.[item] ?? 0) + remaining;
		}
	}
}
/** Commit one item only when both local wiring and the remote destination are ready. */
function dispatchRoadItem(state, sector, road, lookups, resolveDeliveryRoute, makeId) {
	const remote = road.pairedSectorId ? state.sectors[road.pairedSectorId] : void 0;
	const pair = remote && road.pairedRoadId ? lookups.sector(remote).nodes.get(road.pairedRoadId) : void 0;
	if (!remote?.unlocked || pair?.kind !== "road" || pair.roadMode !== "import" || pair.disabled || Date.now() - pair.constructedAt < pair.constructionMs || pair.pairedRoadId && pair.pairedRoadId !== road.id || pair.pairedSectorId && pair.pairedSectorId !== sector.id) return;
	const material = roadMaterialState(state, sector, road);
	if (material.mixed || material.fluid) return;
	const localIndex = lookups.sector(sector);
	const exits = lookups.sector(remote).outgoing.get(pair.id) ?? [];
	if (!exits.length) return;
	for (const feed of localIndex.incoming.get(road.id) ?? []) {
		const source = localIndex.nodes.get(feed.from);
		if (!source || roadVehicleError(source, road) || source.disabled || Date.now() - source.constructedAt < source.constructionMs) continue;
		const family = getEffectiveNodeOutputFamilies(source)[feed.fromPort ?? 0];
		if (!family) continue;
		const bags = [source.input, source.output];
		const items = [...new Set(bags.flatMap((bag) => Object.keys(bag).filter((item) => (bag[item] ?? 0) >= 1)))];
		for (const item of items) {
			if (outputHead(source) && outputHead(source) !== item) continue;
			if (isRoadFluid(item) || material.materials.length && material.materials[0] !== cargoMaterial(item)) continue;
			if (!portFamilyAcceptsItem(family, item) || !inputPortAcceptsItem(road, feed.toPort ?? 0, item, state.research.completed)) continue;
			for (const exit of exits) {
				const delivery = resolveDeliveryRoute(exit, item, remote, lookups);
				if (!delivery) continue;
				if ((source.input[item] ?? 0) >= 1) source.input[item]--;
				else takeOutput(source, item);
				delivery.target.input[item] = (delivery.target.input[item] ?? 0) + 1;
				feed.item = item;
				exit.item = item;
				for (const [owner, cable] of [[sector, feed], [remote, exit]]) (state.inFlightTransfers ??= []).push({
					id: makeId("road-pulse"),
					sectorId: owner.id,
					connectionId: cable.id,
					from: cable.from,
					to: cable.to,
					item,
					launchedAtMs: state.playTimeMs,
					arrivesAtMs: state.playTimeMs + modRule("cableTravelMs"),
					cosmeticOnly: true
				});
				return;
			}
		}
	}
}
//#endregion
//#region src/simulation/reviewedProductionMigration.ts
/** Development migration: keep owned stock, paid batches and historical unlocks. */
function migrateReviewedProduction(state) {
	if (!state.reviewedProductionVersion && !state.research.completed.includes("mithrilTools")) {
		if ([
			state.produced,
			state.extracted,
			state.globalPool,
			...Object.values(state.sectors).flatMap((sector) => sector.nodes.flatMap((node) => [node.input, node.output]))
		].some((bag) => Object.entries(bag ?? {}).some(([item, count]) => /mythril|mithril/.test(item) && (count ?? 0) > 0))) {
			state.research.completed.push("mithrilTools");
			if (!state.research.unlocked.includes("mithrilTools")) state.research.unlocked.push("mithrilTools");
		}
	}
	for (const sector of Object.values(state.sectors)) {
		const retired = new Set(sector.nodes.filter((node) => (node.kind === "mythril" || node.resourceItem === "mythril" && node.kind === "deposit") && !node.infiniteResource && !node.guardedCampId).map((node) => node.id));
		if (retired.size) {
			const archive = sector.retiredMythril ??= {
				nodes: [],
				connections: []
			};
			const edges = sector.connections.filter((edge) => retired.has(edge.from) || retired.has(edge.to));
			const edgeIds = new Set(edges.map((edge) => edge.id));
			archive.nodes.push(...sector.nodes.filter((node) => retired.has(node.id)));
			archive.connections.push(...edges);
			const cargo = (state.inFlightTransfers ?? []).filter((t) => t.sectorId === sector.id && (retired.has(t.from) || retired.has(t.to) || (t.routeConnectionIds ?? [t.connectionId]).some((id) => edgeIds.has(id))));
			(archive.transfers ??= []).push(...cargo);
			const cargoIds = new Set(cargo.map((t) => t.id));
			state.inFlightTransfers = state.inFlightTransfers?.filter((t) => !cargoIds.has(t.id));
			sector.nodes = sector.nodes.filter((node) => !retired.has(node.id));
			sector.connections = sector.connections.filter((edge) => !edgeIds.has(edge.id));
		}
		for (const node of sector.nodes) {
			if (node.lizardSettlement && node.kind === "monster-camp") {
				const tier = Math.abs(sector.x - 5) + Math.abs(sector.y - 5);
				const spec = getDwarvenSettlement(node);
				node.settlementMapTier ??= tier >= 4 ? tier : spec.mapTier;
				node.attackRequirement = spec.attackRequirement;
				node.tributeItem = "mythril";
				node.suppressionCredit ??= 0;
			} else if (node.kind === "monster-camp" && node.goblinSettlement) node.attackRequirement = GOBLIN_SETTLEMENTS[node.goblinSettlement].attackRequirement;
			if (node.kind === "miningDrill" && node.miningTarget === "mythril") node.miningTarget = "iron";
			if (node.kind === "resourceGolem") {
				const oldName = `${GOLEM_NAMES[getGolemMineral(node)]} Golem`;
				if (node.name === oldName || node.name === "Resource Golem") node.name = `${oldName} Camp`;
			}
			if (node.kind === "resourceGolem" && node.golemCostVersion !== 3) {
				const mythril = getGolemMineral(node) === "mythril";
				const oldCost = node.golemCostVersion === 2 ? mythril ? 360 : 180 : node.golemCostVersion === 1 && mythril ? 2e4 : 1e4;
				const paid = Math.max(0, oldCost - (node.health ?? oldCost));
				node.health = Math.max(0, golemApCost(node) - paid);
				node.golemCostVersion = 3;
				if (node.health === 0) {
					const pool = state.globalPool ??= {};
					for (const item of Object.keys(BOT_STRENGTH)) {
						const stored = node.input[item] ?? 0;
						if (stored > 0) pool[item] = (pool[item] ?? 0) + stored;
						delete node.input[item];
					}
					defeatResourceGolem(node);
				}
			}
			if (node.recipeId && RETIRED_RECIPES.has(node.recipeId) && !node.batch) {
				delete node.recipeId;
				node.progressMs = 0;
			}
			const recipe = node.recipeId && RECIPES[node.recipeId];
			if (node.outputQueue || getNodeCapabilities(node.kind).behavior === "buffer" || recipe && Object.keys(recipe.outputs).some((item) => WASTE_ITEMS.includes(item))) node.outputQueue = reconcileQueue(node.outputQueue, node.output);
			if (node.kind === "goblinTribute") {
				const camp = sector.nodes.find((camp) => camp.id === node.tributeCampId);
				if (camp?.lizardSettlement) {
					node.settlementMapTier = camp.settlementMapTier;
					node.capacity = getDwarvenSettlement(camp).capacity;
				}
			}
		}
		for (const edge of sector.connections) {
			const node = sector.nodes.find((node) => node.id === edge.from);
			if (node?.recipeId && RECIPES[node.recipeId] && (edge.fromPort ?? 0) > 0 && (node.outputQueue || Object.keys(RECIPES[node.recipeId].outputs).some((item) => WASTE_ITEMS.includes(item)))) edge.fromPort = 0;
		}
	}
	state.reviewedProductionVersion = 1;
}
//#endregion
//#region src/simulation/createInitialState.ts
function createInitialState(seed = Math.floor(Math.random() * 2 ** 31)) {
	activateMod();
	const state = {
		version: 1,
		seed,
		activeSectorId: "5,5",
		sectors: { "5,5": createHomeSector(Date.now()) },
		fieldSizeScale: 1,
		landmarkEligible: true,
		coreResearchVersion: 1,
		mapResearchMode: "points",
		basicGunRecipeVersion: 1,
		machineEfficiencyVersion: 1,
		golemPlacementTier: 5,
		encounterLayoutVersion: 2,
		worldRulesVersion: 2,
		mapTerrainVersion: 1,
		mapTerrains: generateMapTerrains(seed),
		borderObstructionVersion: 1,
		borderObstructions: generateBorderObstructions(seed),
		research: {
			endgameUnlockVersion: 1,
			unlocked: ["extractor"],
			contributed: {},
			completed: [],
			mapPoints: 0,
			repeatableCompletions: {},
			queue: [],
			paused: false
		},
		paused: false,
		playTimeMs: 0,
		achievements: [],
		preferences: {
			autosaveMinutes: 5,
			confirmDelete: true,
			particles: true,
			showGrid: true,
			snapToGrid: false,
			sound: false,
			...DEFAULT_AUDIO_PREFERENCES
		},
		tutorialStep: 0,
		events: [],
		revision: 1,
		produced: {},
		extracted: {},
		hasCreatedConnection: false,
		inFlightTransfers: []
	};
	initializeLandmarks(state);
	return state;
}
//#endregion
//#region src/simulation/engine.ts
var clone = (value) => structuredClone(value);
var makeId = (prefix) => `${prefix}-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
var sum = (bag) => Object.values(bag).reduce((a, b) => a + (b ?? 0), 0);
var concreteOutputItem = (node, port) => {
	if (node.kind === "refiner" && node.recipeId?.match(/-(gear|wire)$/) && sum(node.input) === 0 && sum(node.output) === 0 && node.progressMs === 0) return void 0;
	const family = getEffectiveNodeOutputFamilies(node)[port];
	return family && !nonItemFamilies.has(family) ? family : void 0;
};
var GameEngine = class {
	options;
	connectionPlanner = new ConnectionPlanner(() => this.state, () => this.getSector());
	nodeMovementPlanner = new NodeMovementPlanner(() => this.state, () => this.getSector());
	nodePlacementPlanner = new NodePlacementPlanner(() => this.state, () => this.getSector(), makeId);
	transport = new TransportRuntime(() => this.state, makeId, (type, message) => this.event(type, message));
	roadCommands = new RoadCommandRuntime(() => this.getState(), () => this.checkpoint(), (ids) => this.cancelTransfers(ids), () => this.publish());
	templates = new FactoryTemplateRuntime(() => this.getState(), () => this.checkpoint(), () => this.publish(), makeId);
	research = new ResearchRuntime(() => this.getState(), () => this.publish(), (type, message, projectId, elapsedMs) => this.event(type, message, projectId, elapsedMs), () => this.journalElapsedMs(), (kind) => this.efficiencyMultiplier(kind), (projectId) => this.expandFieldLayouts(projectId), (destination) => this.openFundedSector(destination));
	state;
	listeners = /* @__PURE__ */ new Set();
	feedbackListeners = /* @__PURE__ */ new Set();
	feedbackBlocked = false;
	moveOrigin;
	history = [];
	developerMapRevealUndo = /* @__PURE__ */ new WeakSet();
	copiedLayout;
	transferAccumulator = 0;
	publishAccumulator = 0;
	autosaveAccumulator = 0;
	autosaveFailed = false;
	rescueAccumulator = 0;
	realtimeTickAt;
	realtimePendingMs = 0;
	visibleTransferSource;
	visibleTransferCount = -1;
	visibleTransferSectorId;
	visibleTransfers = [];
	constructor(initial, options = {}) {
		this.options = options;
		this.state = initial ? clone(initial) : createInitialState();
		if (this.state.mod) this.state.mod = validateMod(this.state.mod);
		activateMod(this.state.mod);
		initializeStateCollections(this.state);
		this.normalizeExtractorCycles();
		applyModNames(this.state);
		this.research.reconcileResearchSelection();
		this.pruneLockedForestInputs();
		this.evaluateMilestones();
	}
	subscribe = (listener) => {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	};
	subscribeFeedback = (listener) => {
		this.feedbackListeners.add(listener);
		return () => {
			this.feedbackListeners.delete(listener);
		};
	};
	feedback(cue) {
		if (this.feedbackBlocked) return;
		for (const listener of this.feedbackListeners) try {
			listener(cue ? {
				type: "cue",
				cue
			} : { type: "reset" });
		} catch {}
	}
	getState = () => {
		activateMod(this.state.mod);
		return this.state;
	};
	getSector = () => {
		activateMod(this.state.mod);
		return this.state.sectors[this.state.activeSectorId];
	};
	hasAutosaveFailure = () => this.autosaveFailed;
	/** Also works while paused. Keep failure status outside saved and undo state. */
	retryAutosave = () => {
		if (this.options.autosave === false) return false;
		this.autosaveAccumulator = 0;
		let failed = false;
		try {
			writeAutosave(this.state);
		} catch {
			failed = true;
		}
		const changed = this.autosaveFailed !== failed;
		this.autosaveFailed = failed;
		if (changed) this.publish();
		return !failed;
	};
	applyMod(mod) {
		const candidate = mod ? validateMod(mod) : void 0;
		const gridSize = modWorldGridSize(candidate);
		if (gridSize !== void 0 && gridSize !== worldGridSize(this.state) && Object.keys(this.state.sectors).some((id) => id !== "5,5")) throw new Error("Choose the world map size before opening your first map beyond Home. Start a new factory to use a different size.");
		const error = modCompatibilityError(this.state, candidate);
		if (error) throw new Error(error);
		this.checkpoint();
		this.state.mod = candidate;
		if (gridSize !== void 0) {
			const changed = gridSize !== worldGridSize(this.state);
			this.state.worldGridSize = gridSize;
			if (gridSize !== 11) {
				this.state.landmarkVersion = 0;
				delete this.state.landmarkLayout;
			}
			if (changed && this.state.borderObstructionVersion === 1) this.state.borderObstructions = generateBorderObstructions(this.state.seed, gridSize);
			if (changed && this.state.mapTerrainVersion === 1) this.state.mapTerrains = generateMapTerrains(this.state.seed, gridSize, this.state.endgame?.cornerOrder);
		}
		activateMod(candidate);
		if (this.state.landmarkEligible && worldGridSize(this.state) === 11 && this.state.landmarkVersion === 0 && Object.keys(this.state.sectors).every((id) => id === "5,5")) initializeLandmarks(this.state);
		migrateUpgrades(this.state);
		this.syncFieldLayouts();
		applyModNames(this.state);
		applyCartUpgrades(this.state);
		applyModNames(this.state);
		if (!this.state.research.mapNodeQuote?.destination) delete this.state.research.mapNodeQuote;
		this.transferAccumulator = 0;
		this.research.reconcileResearchSelection();
		this.publish();
	}
	normalizeExtractorCycles() {
		this.state.worldRulesVersion ??= 1;
		if (this.state.isTraining || worldGridSize(this.state) !== 11) {
			this.state.landmarkVersion = 0;
			delete this.state.landmarkLayout;
			if (this.state.isTraining) delete this.state.landmarkEligible;
		}
		normalizeMapTerrains(this.state);
		Object.assign(this.state, normalizeBorderLayout(this.state.borderObstructionVersion, this.state.borderObstructions, worldGridSize(this.state)));
		if (!borderRoadPermissionsValid(this.state)) throw new Error("A saved Road crosses terrain without its crossing research.");
		normalizeWorldFieldSize(this.state);
		this.state.golemPlacementTier ??= getGolemPlacementTier(this.state);
		this.state.encounterLayoutVersion ??= getEncounterLayoutVersion(this.state);
		migrateRetiredNodes(this.state);
		initializeProgression(this.state);
		migrateMachineEfficiency(this.state);
		migrateReviewedProduction(this.state);
		this.migrateBotAssembly();
		this.migrateBasicGunRecipe();
		initializeEndgame(this.state);
		applyCartUpgrades(this.state);
		for (const node of [...Object.values(this.state.sectors).flatMap((sector) => sector.nodes), ...(this.state.factoryTemplates ?? []).flatMap((template) => template.nodes)]) {
			if (getNodeCapabilities(node.kind).behavior === "planter") node.cycleMs = 250;
			node.name = canonicalNodeName(node.kind, node.name);
			if (node.modBaseName) node.modBaseName = canonicalNodeName(node.kind, node.modBaseName);
			if (node.kind === "goblinTribute") node.name = "Tribute";
			if (node.kind === "monster-camp" && node.lizardSettlement) {
				node.name = getMonsterSettlementDefinition(node).name;
				if (!node.tributeSelectionVersion) {
					node.tributeItem = "mythril";
					node.tributeSelectionVersion = 1;
				}
			}
		}
		for (const sector of Object.values(this.state.sectors)) {
			syncGuardedResources(sector);
			for (const node of sector.nodes) {
				if (node.kind === "lake") node.lakeIntakeOnly = usesNewWorldRules(this.state);
				const botBuild = node.kind === "botPlant" && node.batch && BOT_BUILD_BY_ID.get(node.batch.recipeId);
				if (botBuild && node.batch) node.batch.outputs = { ...botBuild.recipe.outputs };
				if (NODE_DEFINITIONS[node.kind].category === "Logistics") node.processingPaused = false;
				if (node.kind === "extractor") node.cycleMs = 5e3;
				if (node.kind === "forest" && node.name === "Wild Forest") node.name = "Forest";
				if (node.kind === "big-hole" && ["Big Hole", "Depletion Hole"].includes(node.name)) node.name = "Deep Hole";
				if (hasNodeBehavior(node.kind, "road") && !node.roadFacing && node.pairedSectorId) {
					const [x, y] = node.pairedSectorId.split(",").map(Number);
					node.roadFacing = x < sector.x ? "east" : x > sector.x ? "west" : y < sector.y ? "south" : "north";
				}
			}
			for (const tribute of sector.nodes.filter((node) => node.kind === "goblinTribute")) {
				const camp = sector.nodes.find((node) => node.kind === "monster-camp" && node.id === tribute.tributeCampId);
				if (camp) tribute.tributeItem = tributeMaterial(camp);
			}
			this.removeInactiveTribute(sector);
			this.removeDefeatedGolemCables(sector);
			this.clearFilledHoles(sector, sector.nodes.filter((node) => node.kind === "big-hole" && node.resourceRemaining === 0));
		}
		this.syncFieldLayouts();
		const roadCables = new Set(Object.values(this.state.sectors).flatMap((sector) => {
			const roads = new Set(sector.nodes.filter((node) => node.kind === "road").map((node) => node.id));
			return sector.connections.filter((cable) => roads.has(cable.from) || roads.has(cable.to)).map((cable) => cable.id);
		}));
		this.cancelTransfers(roadCables);
		const lookups = new SimulationLookups(this.state);
		recoverRoadStock(this.state, (target, port, item, sector) => {
			if (!this.canAcceptAtInputPort(target, port, item, sector, lookups)) return 0;
			const pending = lookups.target(sector.id, target.id);
			const reserved = this.reservedInput(target, item, pending);
			return Math.max(0, this.inputCapacity(target, item) - this.inputOccupancy(target, item) - reserved);
		});
	}
	/** Reuse the active map's animation data between simulation updates. */
	getActiveTransfers = () => {
		const transfers = this.state.inFlightTransfers;
		if (transfers !== this.visibleTransferSource || (transfers?.length ?? 0) !== this.visibleTransferCount || this.state.activeSectorId !== this.visibleTransferSectorId) {
			this.visibleTransferSource = transfers;
			this.visibleTransferCount = transfers?.length ?? 0;
			this.visibleTransferSectorId = this.state.activeSectorId;
			this.visibleTransfers = transfers?.filter((transfer) => transfer.sectorId === this.state.activeSectorId) ?? [];
		}
		return this.visibleTransfers;
	};
	publish() {
		this.state.revision++;
		this.listeners.forEach((listener) => listener());
	}
	checkpoint() {
		this.history.push(clone(this.state));
		if (this.history.length > 50) this.history.shift();
	}
	event(type, message, projectId, elapsedMs = this.state.playTimeMs) {
		const event = {
			id: makeId("event"),
			type,
			message,
			at: Date.now(),
			...projectId ? {
				projectId,
				elapsedMs
			} : {}
		};
		this.state.events.unshift(event);
		if (type === "ResearchCompleted") (this.state.researchLog ??= []).unshift(clone(event));
		if (type === "DepositDepleted") this.state.resourceDepletionLog = [event, ...this.state.resourceDepletionLog ?? []].slice(0, 16);
		this.state.events = this.state.events.slice(0, 12);
		if (type === "DepositDepleted") this.feedback("attention");
		if (type === "ResearchCompleted") this.feedback(projectId === "victory" ? "victory" : !this.state.mod && BOT_UPGRADES.some((upgrade) => upgrade.id === projectId) ? "upgrade" : "complete");
	}
	pruneLockedForestInputs() {
		if (this.state.research.completed.includes("treePlanter")) return;
		const removed = /* @__PURE__ */ new Set();
		Object.values(this.state.sectors).forEach((sector) => {
			const forests = new Set(sector.nodes.filter((node) => node.kind === "forest").map((node) => node.id));
			sector.connections.forEach((connection) => {
				if (forests.has(connection.to)) removed.add(connection.id);
			});
			sector.connections = sector.connections.filter((connection) => !removed.has(connection.id));
			sector.nodes.filter((node) => forests.has(node.id)).forEach((forest) => {
				delete forest.input["forest-growth"];
			});
		});
		if (removed.size) this.state.inFlightTransfers = (this.state.inFlightTransfers ?? []).filter((transfer) => !removed.has(transfer.connectionId));
	}
	recordProduced(item, amount = 1, extracted = false) {
		const ledger = extracted ? this.state.extracted : this.state.produced;
		ledger[item] = (ledger[item] ?? 0) + amount;
	}
	evaluateMilestones() {
		this.research.evaluateMilestones();
	}
	startRealtimeClock() {
		this.realtimeTickAt = performance.now();
		this.realtimePendingMs = 0;
	}
	stopRealtimeClock() {
		this.realtimeTickAt = void 0;
	}
	activeTimeSinceTick(now) {
		return this.realtimeTickAt === void 0 || this.state.paused ? 0 : Math.max(0, now - this.realtimeTickAt);
	}
	journalElapsedMs() {
		if (this.realtimeTickAt === void 0) return this.state.playTimeMs;
		return this.state.playTimeMs + Math.min(1e3, this.realtimePendingMs + this.activeTimeSinceTick(performance.now()));
	}
	tickRealtime() {
		if (this.realtimeTickAt === void 0) return;
		const now = performance.now();
		if (this.state.paused) return;
		const deltaMs = this.realtimePendingMs + this.activeTimeSinceTick(now);
		this.realtimePendingMs = 0;
		this.realtimeTickAt = void 0;
		try {
			this.tick(deltaMs);
		} finally {
			this.realtimeTickAt = now;
		}
	}
	tick(deltaMs) {
		activateMod(this.state.mod);
		if (this.state.paused) return;
		const dt = Math.min(deltaMs, 1e3);
		this.state.playTimeMs += dt;
		this.transferAccumulator += dt;
		this.publishAccumulator += dt;
		this.autosaveAccumulator += dt;
		this.deliverTransfers(this.state.playTimeMs);
		const sectors = Object.values(this.state.sectors).filter((s) => s.unlocked);
		const simulationLookups = new SimulationLookups(this.state);
		let publishImmediately = false;
		for (const sector of sectors) publishImmediately = this.simulateSector(sector, dt, simulationLookups) || publishImmediately;
		this.evaluateMilestones();
		this.rescueAccumulator += dt;
		if (this.rescueAccumulator >= 1e3 && !this.state.isTraining) {
			this.rescueAccumulator %= 1e3;
			if (applyExpansionRescue(this.state)) this.publish();
		}
		if (this.transferAccumulator >= modRule("cableLaunchMs")) {
			this.transferAccumulator %= modRule("cableLaunchMs");
			let launched = false;
			const routingLookups = new SimulationLookups(this.state);
			sectors.forEach((sector) => {
				launched = this.routeSector(sector, this.state.playTimeMs, routingLookups) || launched;
			});
			if (launched) this.publish();
		}
		if (publishImmediately || this.publishAccumulator >= 750) {
			this.publishAccumulator %= 750;
			this.publish();
		}
		if (this.options.autosave !== false && this.autosaveAccumulator >= this.state.preferences.autosaveMinutes * 6e4) this.retryAutosave();
	}
	simulateSector(sector, dt, lookups = new SimulationLookups(this.state)) {
		const baseDt = dt;
		syncGuardedResources(sector);
		updateCampEncroachment(sector.nodes);
		for (const supply of supplyDevInputs(this.state, sector, lookups, (target, item) => this.inputCapacity(target, item), {
			perItemCapacity: (target) => this.inputUsesPerItemCapacity(target),
			onSupply: (target, item) => this.selectRecyclerRecipeFromMaterial(target, item)
		})) (this.state.inFlightTransfers ??= []).push({
			...supply,
			id: makeId("dev-pulse"),
			sectorId: sector.id,
			launchedAtMs: this.state.playTimeMs,
			arrivesAtMs: this.state.playTimeMs + modRule("cableTravelMs"),
			cosmeticOnly: true
		});
		const depleted = [];
		let resourceDepleted = false;
		const filledHoles = [];
		const checkedCamps = [];
		for (const node of sector.nodes) {
			const dt = baseDt / (modNode(node.kind)?.cycleMultiplier ?? 1);
			if (node.disabled || Date.now() - node.constructedAt < node.constructionMs) continue;
			if (NODE_DEFINITIONS[node.kind].category === "Logistics") node.processingPaused = false;
			if (node.processingPaused) continue;
			if (node.landmark === "unknown") {
				simulateUnknownDevice(this.state, node, baseDt);
				continue;
			}
			if (node.landmark && !isNodeUnlocked(node.kind, this.state.research.unlocked)) continue;
			if (node.kind === "cornerChallenge") {
				simulateCorner(this.state, sector, node);
				continue;
			}
			if (node.kind === "cornerTribute") continue;
			if (node.kind === "goblinTribute") {
				produceGoblinTribute(this.state, node, sector.nodes.find((camp) => camp.id === node.tributeCampId && camp.kind === "monster-camp"), dt);
				continue;
			}
			if (simulateProgressionNode(this.state, sector, node, dt, lookups, (target, item) => this.canAcceptAtInputPort(target, 0, item, sector, lookups))) continue;
			if (node.kind === "monster-camp") {
				node.progressMs += dt;
				const credit = node.lizardSettlement ? node.suppressionCredit ?? 0 : 0;
				const retry = node.lizardSettlement && node.suppressionRetry && credit + attackPower(node) >= getGoblinAttackRequirement(node);
				if (retry || node.progressMs >= 6e4) {
					node.progressMs %= GOBLIN_CHECK_INTERVAL_MS;
					if (retry) node.progressMs = 0;
					const attack = attackPower(node) + credit;
					const requirement = getGoblinAttackRequirement(node);
					node.suppressed = attack >= requirement;
					node.campLastCheck = {
						passed: node.suppressed,
						atMs: this.state.playTimeMs,
						suppliedAp: attack,
						requiredAp: requirement
					};
					checkedCamps.push(node);
					node.campStrength = attack >= requirement ? Math.max(10, (node.campStrength ?? 25) - 10) : Math.min(100, (node.campStrength ?? 25) + 10);
					if (node.lizardSettlement) {
						node.suppressionRetry = !node.suppressed;
						if (node.suppressed) node.suppressionCredit = credit + (credit >= requirement ? 0 : consumeCampBots(node, requirement - credit)) - requirement;
					} else consumeCampBots(node, requirement);
					updateCampEncroachment(sector.nodes);
					syncGuardedResources(sector);
					this.cancelTransfers(new Set(obstructedConnections(sector)));
				}
				continue;
			}
			if (node.kind === "big-hole") {
				reconcileHole(node, this.state);
				const stone = node.input.stone ?? 0;
				const remaining = node.resourceRemaining ?? 0;
				if (stone > 0 && remaining > 0) {
					node.holeStoneConsumed = (node.holeStoneConsumed ?? 0) + 1;
					node.input.stone = stone - 1;
					node.resourceRemaining = Math.max(0, remaining - 1);
				}
				if (node.resourceRemaining === 0) filledHoles.push(node);
				continue;
			}
			if (hasNodeBehavior(node.kind, "road")) {
				if (node.kind === "fluidRoad") continue;
				if (node.roadMode === "export") {
					node.progressMs += dt;
					if (node.progressMs >= modRule("roadTransferMs")) {
						node.progressMs %= modRule("roadTransferMs");
						for (let shipment = 0; shipment < vehiclePayload(this.state.research.completed, endgameRank(this.state, "trainFreightCapacity")); shipment++) this.dispatchRoadItem(sector, node, lookups);
					}
				}
				continue;
			}
			if (node.kind === "storage") continue;
			if (hasNodeBehavior(node.kind, "buffer")) {
				node.inputQueue = reconcileQueue(node.inputQueue, node.input);
				while (node.inputQueue.length && sum(node.output) < cartCapacity(node)) {
					const item = node.inputQueue.shift();
					node.input[item]--;
					queueOutputs(node, { [item]: 1 });
				}
				continue;
			}
			if (node.kind === "inventory") {
				node.transferProgressMs = (node.transferProgressMs ?? 0) + dt;
				if (node.transferProgressMs >= 4e3) {
					node.transferProgressMs %= 4e3;
					const filterIds = sector.connections.filter((connection) => connection.from === node.id).map((connection) => connection.to);
					for (const filter of sector.nodes.filter((candidate) => filterIds.includes(candidate.id) && candidate.kind === "filter")) {
						const item = filter.filterItem;
						if (!item || sum(filter.input) >= 5) continue;
						const storage = sector.nodes.find((candidate) => candidate.kind === "storage" && (candidate.input[item] ?? 0) + (candidate.output[item] ?? 0) > 0);
						if (!storage) continue;
						const bag = (storage.output[item] ?? 0) > 0 ? storage.output : storage.input;
						bag[item]--;
						filter.input[item] = (filter.input[item] ?? 0) + 1;
					}
				}
				continue;
			}
			if (node.kind === "miningDrill") {
				if ((node.input.motor ?? 0) > 0 && (node.miningProgress ?? 0) < 20) {
					node.progressMs += dt;
					if (node.progressMs >= 1e3) {
						node.progressMs %= 1e3;
						node.input.motor--;
						node.miningProgress = (node.miningProgress ?? 0) + 1;
					}
				}
				if ((node.miningProgress ?? 0) >= 20) {
					const target = node.miningTarget ?? "iron";
					node.kind = target === "stone" ? "stoneDeposit" : target;
					node.name = `${target[0].toUpperCase()}${target.slice(1)}`;
					node.resourceItem = target;
					node.resourceRemaining = 1e3;
					node.resourceCapacity = 1e3;
					node.input = {};
					node.output = {};
					node.cycleMs = 5e3;
					node.progressMs = 0;
				}
				continue;
			}
			if (node.kind === "splitter" || node.kind === "merger" || node.kind === "joint" || node.kind === "powerSplitter" || node.kind === "filter") continue;
			if (isResourceBehavior(node.kind)) {
				if (node.kind === "forest") {
					const growth = node.input["forest-growth"] ?? 0;
					if (growth > 0) {
						const amount = Math.min(growth, Math.max(0, (node.resourceCapacity ?? 0) - (node.resourceRemaining ?? 0)));
						node.input["forest-growth"] = growth - amount;
						node.resourceRemaining = (node.resourceRemaining ?? 0) + amount;
					}
					if ((node.resourceRemaining ?? 0) >= (node.resourceCapacity ?? 0)) node.regenMs = 0;
					else {
						node.regenMs = (node.regenMs ?? 0) + dt;
						const period = modRule("forestRegenMs") / (1 + endgameRank(this.state, "resourceRegeneration")) / forestTerrainRate(this.state, sector.id);
						if (node.regenMs >= period) {
							const q = Math.floor(node.regenMs / period);
							node.regenMs %= period;
							node.resourceRemaining = Math.min(node.resourceCapacity ?? 0, (node.resourceRemaining ?? 0) + q);
						}
					}
				}
				if (node.kind !== "lake") {
					node.progressMs = 0;
					if (!node.guardedCampId && !node.infiniteResource && (node.resourceRemaining ?? 1) <= 0 && node.kind !== "forest" && !this.state.research.completed.includes("mineralRegeneration")) depleted.push(node.id);
					continue;
				}
				if (usesNewWorldRules(this.state)) {
					node.output = {};
					node.progressMs = 0;
					continue;
				}
				const item = node.resourceItem;
				if (sum(node.output) >= (modNode(node.kind)?.capacity ?? node.capacity ?? 5)) continue;
				node.progressMs += dt;
				if (node.progressMs >= node.cycleMs) {
					node.progressMs %= node.cycleMs;
					node.output[item] = (node.output[item] ?? 0) + 1;
				}
				continue;
			}
			if (node.kind === "extractor") {
				const { resourceEdge, resourceRoute } = this.resolveExtractorInput(sector, node, lookups);
				const source = resourceRoute?.source;
				const item = source?.resourceItem;
				this.reconcileExtractorStorage(node, item);
				if (source?.guardedCampId && !guardedResourceAccessible(source, sector.nodes)) continue;
				const tri = node.landmark === "tri";
				if (tri) node.triOutput ??= [
					0,
					0,
					0
				];
				if (tri && node.triOutput.some((count) => count >= 5)) continue;
				if (!resourceEdge || !source || !item || !source.infiniteResource && (source.resourceRemaining ?? 0) <= 0 || !tri && sum(node.output) >= 5) {
					node.progressMs = 0;
					continue;
				}
				node.progressMs += dt;
				const duration = node.cycleMs * this.efficiencyMultiplier("extractor");
				if (node.progressMs >= duration) {
					node.progressMs %= duration;
					if (!source.infiniteResource) {
						source.resourceRemaining = Math.max(0, (source.resourceRemaining ?? 0) - 1);
						if (source.resourceRemaining === 0) {
							sector.resourceDepletionPending = true;
							resourceDepleted = true;
							this.event("DepositDepleted", `${ITEM_NAMES[item]} reserve depleted at ${mapNodePosition(sector.x, sector.y)}.`);
						}
					}
					node.output[item] = (node.output[item] ?? 0) + (tri ? 3 : 1);
					if (tri) node.triOutput = node.triOutput.map((count) => count + 1);
					if (isDwarvenGuardedDeposit(source, sector)) this.state.dwarvenMythrilProduced = true;
					const route = [...resourceRoute.connections, resourceEdge];
					route.forEach((cable) => {
						cable.item = item;
					});
					(this.state.inFlightTransfers ??= []).push({
						id: makeId("pulse"),
						sectorId: sector.id,
						connectionId: route[0].id,
						routeConnectionIds: route.length > 1 ? route.map((cable) => cable.id) : void 0,
						from: source.id,
						to: node.id,
						item,
						launchedAtMs: this.state.playTimeMs,
						arrivesAtMs: this.state.playTimeMs + modRule("cableTravelMs"),
						cosmeticOnly: true
					});
					this.recordProduced(item, tri ? 3 : 1, true);
					this.event("ItemProduced", `${node.name} extracted 1 ${item}.`);
				}
				continue;
			}
			if (hasNodeBehavior(node.kind, "research")) {
				this.research.simulateResearch(node, dt);
				continue;
			}
			if (hasNodeBehavior(node.kind, "planter")) {
				simulatePlanter(this.state, node, dt);
				continue;
			}
			if (node.kind === "recycler" && !node.recipeId && !node.batch) for (const [item, amount] of Object.entries(node.input)) {
				if (amount > 0) this.selectRecyclerRecipeFromMaterial(node, item);
				if (node.recipeId) break;
			}
			const multiplier = landmarkMultiplier(node, this.state, this.efficiencyMultiplier(node.kind, node.batch?.recipeId ?? node.recipeId));
			if (simulateExtendedRecipe(this.state, node, dt, multiplier)) {
				if (node.kind === "recycler" && node.recipeId && !node.batch) {
					const recipe = RECIPES[node.recipeId];
					const waitingMaterial = Object.entries(node.input).some(([item, amount]) => item !== "water" && (amount ?? 0) > 0);
					const incomingMaterial = lookups.target(sector.id, node.id)?.transfers.some((transfer) => transfer.item !== "water");
					if (recipe && !sum(recipe.outputs) && !recipe.chanceOutputs?.length && !waitingMaterial && !incomingMaterial) delete node.recipeId;
				}
				continue;
			}
			const completedRecipe = simulateSimpleRecipe(this.state, node, dt, multiplier);
			if (completedRecipe) this.event("ItemProduced", `${node.name} completed ${completedRecipe.name}.`);
		}
		depleted.forEach((id) => {
			if (!this.state.mod && !this.state.isTraining && !this.state.research.completed.includes("exploration")) return;
			if (this.state.research.completed.includes("mineralRegeneration")) return;
			const source = sector.nodes.find((node) => node.id === id);
			if (!source || sum(source.output) > 0) return;
			this.cancelTransfers(new Set(sector.connections.filter((connection) => connection.from === id || connection.to === id).map((connection) => connection.id)));
			source.kind = "big-hole";
			source.name = "Deep Hole";
			source.resourceItem = void 0;
			source.resourceRemaining = 250;
			source.holeBaseStone = 250;
			source.holeStoneConsumed = 0;
			source.resourceCapacity = void 0;
			source.obstructionRadius = 38 * Math.sqrt(10);
			source.input = {};
			source.output = {};
			source.progressMs = 0;
			source.holeOrigin = "depletion";
			sector.connections = sector.connections.filter((connection) => connection.from !== id && connection.to !== id);
		});
		this.clearFilledHoles(sector, usesNewWorldRules(this.state) ? sector.nodes.filter((node) => node.kind === "big-hole" && node.resourceRemaining === 0) : filledHoles);
		if (usesNewWorldRules(this.state)) regenerateGuardedResources(this.state, sector, baseDt);
		this.removeDefeatedGolemCables(sector);
		this.removeInactiveTribute(sector);
		for (const camp of checkedCamps) {
			if (usesNewWorldRules(this.state)) continue;
			if (!isCampFullySuppressed(camp) || sector.nodes.some((node) => node.kind === "goblinTribute" && node.tributeCampId === camp.id)) continue;
			const tribute = createGoblinTribute(camp, sector.nodes, getWorldFieldSize(this.state));
			if (tribute) {
				sector.nodes.push(tribute);
				this.event("NodePlaced", `${camp.name} is suppressed and now supplies configurable tribute.`);
			}
		}
		sector.lastSimulatedAt = Date.now();
		return resourceDepleted || filledHoles.length > 0;
	}
	removeDefeatedGolemCables(sector) {
		const reserves = new Set(sector.nodes.filter((node) => node.infiniteResource && node.golemMineral).map((node) => node.id));
		const removed = new Set(sector.connections.filter((connection) => reserves.has(connection.to)).map((connection) => connection.id));
		if (!removed.size) return;
		this.cancelTransfers(removed);
		sector.connections = sector.connections.filter((connection) => !removed.has(connection.id));
	}
	removeInactiveTribute(sector) {
		const expired = new Set(sector.nodes.filter((node) => node.kind === "goblinTribute" && !sector.nodes.some((camp) => camp.kind === "monster-camp" && camp.id === node.tributeCampId && (camp.lizardSettlement || isCampFullySuppressed(camp)))).map((node) => node.id));
		if (!expired.size) return;
		this.cancelTransfers(new Set(sector.connections.filter((c) => expired.has(c.from) || expired.has(c.to)).map((c) => c.id)));
		sector.nodes = sector.nodes.filter((node) => !expired.has(node.id));
		sector.connections = sector.connections.filter((c) => !expired.has(c.from) && !expired.has(c.to));
	}
	resolveExtractorInput(sector, node, lookups) {
		const resourceEdge = lookups.sector(sector).incoming.get(node.id)?.find((connection) => (connection.toPort ?? 0) === 0);
		return {
			resourceEdge,
			resourceRoute: resourceEdge ? this.resolveResourceRoute(sector, resourceEdge, lookups, node) : void 0
		};
	}
	reconcileExtractorStorage(node, item) {
		if (!item) return;
		if (node.landmark === "tri") {
			if (node.resourceItem && node.resourceItem !== item) {
				node.triOutput = [
					0,
					0,
					0
				];
				node.output = {};
				node.progressMs = 0;
			}
			node.resourceItem = item;
		}
		for (const storedItem of Object.keys(node.output)) {
			if (storedItem === item) continue;
			if ((node.output[storedItem] ?? 0) > 0) node.progressMs = 0;
			delete node.output[storedItem];
		}
	}
	/** Upstream rewiring can change an Extractor's material even while paused. */
	reconcileSectorExtractorStorage(sector) {
		const lookups = new SimulationLookups(this.state);
		for (const node of sector.nodes) {
			if (node.kind !== "extractor") continue;
			const { resourceRoute } = this.resolveExtractorInput(sector, node, lookups);
			this.reconcileExtractorStorage(node, resourceRoute?.source.resourceItem);
		}
	}
	resolveResourceRoute(sector, edge, lookups, extractor, visited = /* @__PURE__ */ new Set(), accepts = (_item) => true) {
		if (visited.has(edge.from)) return void 0;
		const index = lookups.sector(sector);
		const node = index.nodes.get(edge.from);
		if (!node || node.disabled) return;
		if (node.kind === "devSource") {
			const resourceItem = devExtractorMaterial(extractor, sector, this.state);
			if (accepts(resourceItem)) return {
				source: {
					...node,
					resourceItem,
					infiniteResource: true
				},
				connections: []
			};
			return;
		}
		if (extractor.landmark === "tri" && (node.guardedCampId || node.infiniteResource || ![
			"wood",
			"stone",
			"copper",
			"iron"
		].includes(node.resourceItem ?? ""))) return;
		if (node.resourceItem && node.kind !== "lake") return accepts(node.resourceItem) ? {
			source: node,
			connections: []
		} : void 0;
		if (!getNodeCapabilities(node.kind).passThrough) return;
		const path = new Set(visited).add(node.id);
		const throughOutlet = node.kind === "filter" ? (item) => accepts(item) && (edge.fromPort ?? 0) === filterOutlet(node, item) : accepts;
		for (const incoming of index.incoming.get(node.id) ?? []) {
			const route = this.resolveResourceRoute(sector, incoming, lookups, extractor, path, throughOutlet);
			if (route && (route.source.infiniteResource || (route.source.resourceRemaining ?? 0) > 0)) return {
				source: route.source,
				connections: [...route.connections, incoming]
			};
		}
	}
	efficiencyMultiplier(kind, recipeId) {
		const prefix = getNodeCapabilities(kind).efficiencyFamily;
		return getRecipeEfficiencyMultiplier(recipeId, prefix, this.state.research.completed);
	}
	/** Commit one item only when both local wiring and the remote destination are ready. */
	dispatchRoadItem(sector, road, lookups) {
		return dispatchRoadItem(this.state, sector, road, lookups, (connection, item, owner, indexes) => this.resolveDeliveryRoute(connection, item, owner, indexes), makeId);
	}
	inputCapacity(node, item) {
		return this.transport.inputCapacity(node, item);
	}
	/** Original processors reserve a full ingredient buffer for every recipe input. */
	inputUsesPerItemCapacity(node) {
		return this.transport.inputUsesPerItemCapacity(node);
	}
	inputOccupancy(node, item) {
		return this.transport.inputOccupancy(node, item);
	}
	reservedInput(node, item, pending) {
		return this.transport.reservedInput(node, item, pending);
	}
	selectRecyclerRecipeFromMaterial(node, item) {
		return this.transport.selectRecyclerRecipeFromMaterial(node, item);
	}
	canAcceptAtInputPort(node, port, item, sector, lookups, ignoredTransferId, routingPath = /* @__PURE__ */ new Set()) {
		return this.transport.canAcceptAtInputPort(node, port, item, sector, lookups, ignoredTransferId, routingPath);
	}
	/** Classify immediately; any required blocked outlet stops this whole Filter. */
	filterBlockage(node, sector, lookups, path = /* @__PURE__ */ new Set([node.id]), candidate) {
		return this.transport.filterBlockage(node, sector, lookups, path, candidate);
	}
	deliverTransfers(nowMs, sectorId) {
		return this.transport.deliverTransfers(nowMs, sectorId);
	}
	migrateBotAssembly() {
		if (this.state.botAssemblyVersion) return;
		const updatedBotRecipes = new Set(MATCHED_BOTS.slice(1));
		const legacyCores = {
			"medium-suppression-bot": "basic-core",
			"heavy-suppression-bot": "hydro-core",
			"command-suppression-bot": "command-core"
		};
		const recovered = this.state.globalPool ??= {};
		const disconnect = /* @__PURE__ */ new Set();
		for (const sector of Object.values(this.state.sectors)) {
			const nodes = new Map(sector.nodes.map((node) => [node.id, node]));
			for (const node of sector.nodes) {
				if (node.recipeId === "robot-gun" && !node.batch && node.progressMs > 0 && (node.input["copper-wire"] ?? 0) >= 1 && (node.input["iron-plate"] ?? 0) >= 2) {
					node.input["copper-wire"]--;
					node.input["iron-plate"] -= 2;
					node.batch = {
						recipeId: node.recipeId,
						outputs: { "simple-robot-gun": 1 }
					};
				}
				if (!node.recipeId || !updatedBotRecipes.has(node.recipeId)) continue;
				const inputs = Object.keys(RECIPES[node.recipeId].inputs);
				const oldInputs = node.recipeId === "final-suppression-bot" ? [
					"command-suppression-bot",
					"command-core",
					"servo-frame"
				] : [...inputs, legacyCores[node.recipeId]];
				const incoming = sector.connections.filter((connection) => connection.to === node.id);
				for (const connection of incoming) {
					const port = connection.toPort ?? 0;
					if (inputs[port] !== oldInputs[port]) disconnect.add(connection.id);
				}
				for (const item of oldInputs.filter((item) => !inputs.includes(item))) {
					const amount = node.input[item] ?? 0;
					if (amount <= 0) continue;
					const connection = incoming.find((edge) => (edge.toPort ?? 0) === oldInputs.indexOf(item) && (!edge.item || edge.item === item));
					const source = connection && nodes.get(connection.from);
					if (source && (getNodeCapabilities(source.kind).behavior === "buffer" || source.recipeId && RECIPES[source.recipeId]?.outputs[item])) returnOutput(source, item, amount);
					else recovered[item] = (recovered[item] ?? 0) + amount;
					delete node.input[item];
				}
				if (node.recipeId === "final-suppression-bot") delete node.inputPortOrder;
				else if (node.inputPortOrder) node.inputPortOrder = node.inputPortOrder.filter((port) => port < inputs.length);
			}
		}
		this.cancelTransfers(disconnect);
		for (const sector of Object.values(this.state.sectors)) sector.connections = sector.connections.filter((edge) => !disconnect.has(edge.id));
		for (const template of this.state.factoryTemplates ?? []) {
			const finalIds = new Set(template.nodes.filter((node) => node.recipeId === "final-suppression-bot").map((node) => node.id));
			const updatedIds = new Set(template.nodes.filter((node) => node.recipeId && updatedBotRecipes.has(node.recipeId)).map((node) => node.id));
			template.connections = template.connections.filter((edge) => !finalIds.has(edge.to) && (!updatedIds.has(edge.to) || (edge.toPort ?? 0) < 2));
		}
		this.state.botAssemblyVersion = 1;
	}
	migrateBasicGunRecipe() {
		if (this.state.basicGunRecipeVersion) return;
		const removed = /* @__PURE__ */ new Set();
		const layouts = [...Object.values(this.state.sectors), ...this.state.factoryTemplates ?? []];
		for (const layout of layouts) {
			const guns = new Set(layout.nodes.filter((node) => node.recipeId === "robot-gun").map((node) => node.id));
			for (const node of layout.nodes.filter((node) => guns.has(node.id))) {
				const iron = node.input["iron-plate"] ?? 0;
				const feed = layout.connections.find((edge) => edge.to === node.id && edge.toPort === 1);
				const source = feed && layout.nodes.find((candidate) => candidate.id === feed.from);
				if (iron > 0 && "id" in layout) {
					if (source && (getNodeCapabilities(source.kind).behavior === "buffer" || source.recipeId && RECIPES[source.recipeId]?.outputs["iron-plate"])) returnOutput(source, "iron-plate", iron);
					else {
						const pool = this.state.globalPool ??= {};
						pool["iron-plate"] = (pool["iron-plate"] ?? 0) + iron;
					}
				}
				delete node.input["iron-plate"];
				if (node.inputPortOrder) node.inputPortOrder = node.inputPortOrder.filter((port) => port !== 1).map((port) => port === 2 ? 1 : port);
			}
			for (const edge of layout.connections.filter((edge) => guns.has(edge.to))) {
				if (edge.toPort === 1) removed.add(edge.id);
				if (edge.toPort === 2) edge.toPort = 1;
			}
		}
		this.cancelTransfers(removed);
		for (const layout of layouts) layout.connections = layout.connections.filter((edge) => !removed.has(edge.id));
		this.state.basicGunRecipeVersion = 1;
	}
	cancelTransfers(connectionIds) {
		return this.transport.cancelTransfers(connectionIds);
	}
	resolveDeliveryRoute(connection, item, sector, lookups) {
		return this.transport.resolveDeliveryRoute(connection, item, sector, lookups);
	}
	routeSector(sector, nowMs = this.state.playTimeMs, lookups = new SimulationLookups(this.state)) {
		return this.transport.routeSector(sector, nowMs, lookups);
	}
	planNodePlacement(kind, x, y, preview = false) {
		return this.nodePlacementPlanner.planNodePlacement(kind, x, y, preview);
	}
	/** Returns the held node, placement validity, and the destination for a Road near its wall. */
	getNodePlacementPreview(kind, x, y) {
		return this.nodePlacementPlanner.getNodePlacementPreview(kind, x, y);
	}
	getNodePlacementError(kind, x, y) {
		return this.nodePlacementPlanner.getNodePlacementError(kind, x, y);
	}
	placeNode(kind, x, y) {
		const def = NODE_DEFINITIONS[kind];
		const plan = this.planNodePlacement(kind, x, y);
		if (!def || !plan?.valid) return;
		this.checkpoint();
		if (plan.roadPair && plan.pairedNode) plan.roadPair.sector.nodes.push(plan.pairedNode);
		const node = plan.node;
		this.getSector().nodes.push(node);
		if (kind === "devSource") this.state.devTutorialPromptsSuppressed = true;
		this.insertNodeOnCable(node);
		this.evaluateMilestones();
		this.event("NodePlaced", `${node.name} placed. Construction started.`);
		this.publish();
		this.feedback("place");
		return node.id;
	}
	createControlGroup(ids, colorValue) {
		const sector = this.getSector();
		const plan = planControlGroupCreation(sector.nodes, ids, colorValue);
		if (!plan) return;
		const { nodeIds, color } = plan;
		this.checkpoint();
		const group = {
			id: makeId("control-group"),
			nodeIds,
			color: color.value,
			colorName: color.name
		};
		sector.controlGroups = regroupControlNodes(sector.controlGroups ?? [], group);
		this.publish();
		this.feedback("configure");
		return group;
	}
	disbandControlGroup(id) {
		const sector = this.getSector();
		const groups = planControlGroupDisband(sector.controlGroups, id);
		if (!groups) return false;
		this.checkpoint();
		sector.controlGroups = groups;
		this.publish();
		this.feedback("configure");
		return true;
	}
	roadPairLayout(sector, node, point) {
		return this.nodeMovementPlanner.roadPairLayout(sector, node, point);
	}
	getRoadMovePreview(id, point) {
		return this.nodeMovementPlanner.getRoadMovePreview(id, point);
	}
	moveNodes(ids, dx, dy) {
		const positions = Object.fromEntries(this.getSector().nodes.filter((node) => ids.includes(node.id)).map((node) => [node.id, {
			x: node.x + dx,
			y: node.y + dy
		}]));
		const before = this.moveSignature();
		if (this.tryMoveNodesTo(positions)) {
			this.publish();
			if (before !== this.moveSignature()) this.feedback("move");
		}
	}
	/** Checks a drag preview against the same collision, cable, and paired-road rules as a committed move. */
	canMoveNodesTo(positions) {
		return this.tryMoveNodesTo(positions, false);
	}
	/** Applies a drag position using the original collision, cable, and paired-road rules. */
	tryMoveNodesTo(positions, apply = true) {
		const plan = this.nodeMovementPlanner.planMove(positions);
		if (!plan) return false;
		if (!apply) return true;
		this.checkpoint();
		if (plan.kind === "road") this.applyRoadMove(plan.sector, plan.node, plan.plan);
		else {
			const { sector, selected, proposals } = plan;
			proposals.forEach(({ node, proposed }) => {
				node.x = proposed.x;
				node.y = proposed.y;
			});
			updateCampEncroachment(sector.nodes);
			if (selected.length === 1 && getNodeModule(selected[0].kind).controls.movable) this.insertNodeOnCable(selected[0]);
		}
		return true;
	}
	applyRoadMove(sector, node, plan) {
		node.x = plan.node.x;
		node.y = plan.node.y;
		node.roadFacing = plan.node.roadFacing;
		const { sector: neighbor, endpoint } = plan.road;
		plan.pair.x = endpoint.x;
		plan.pair.y = endpoint.y;
		plan.pair.roadFacing = endpoint.roadFacing;
		updateCampEncroachment(sector.nodes);
		updateCampEncroachment(neighbor.nodes);
	}
	expandFieldLayouts(projectId) {
		const before = getWorldFieldSize({
			research: {
				...this.state.research,
				completed: this.state.research.completed.filter((id) => id !== projectId)
			},
			fieldSizeScale: this.state.fieldSizeScale
		});
		expandMapsAroundCenter(this.state, before, getWorldFieldSize(this.state));
		this.syncFieldLayouts();
	}
	syncFieldLayouts() {
		syncCornerLayouts(this.state);
		const aligned = /* @__PURE__ */ new Set();
		for (const sector of Object.values(this.state.sectors)) for (const node of sector.nodes) {
			if (!hasNodeBehavior(node.kind, "road") || aligned.has(node)) continue;
			const plan = this.roadPairLayout(sector, node, node);
			if (!plan) continue;
			aligned.add(node);
			aligned.add(plan.pair);
			if ([
				plan.node.x - node.x,
				plan.node.y - node.y,
				plan.road.endpoint.x - plan.pair.x,
				plan.road.endpoint.y - plan.pair.y
			].some((delta) => Math.abs(delta) > 1e-6)) this.applyRoadMove(sector, node, plan);
		}
	}
	getCableInsertionPreview(node) {
		return this.connectionPlanner.getCableInsertionPreview(node);
	}
	insertNodeOnCable(node) {
		const preview = this.getCableInsertionPreview(node);
		if (!preview) return false;
		const [firstCable, secondCable] = preview.connections.map((cable) => ({
			...cable,
			id: makeId("cable")
		}));
		for (const transfer of this.state.inFlightTransfers ?? []) {
			const route = transfer.routeConnectionIds ?? [transfer.connectionId];
			if (!route.includes(preview.replacedConnectionId)) continue;
			transfer.routeConnectionIds = route.flatMap((id) => id === preview.replacedConnectionId ? [firstCable.id, secondCable.id] : [id]);
			transfer.connectionId = transfer.routeConnectionIds[0];
		}
		const sector = this.getSector();
		sector.connections = [
			...sector.connections.filter((cable) => cable.id !== preview.replacedConnectionId),
			firstCable,
			secondCable
		];
		return true;
	}
	moveSignature() {
		return this.getSector().nodes.map((node) => `${node.id}:${node.x}:${node.y}`).join("|");
	}
	beginMove() {
		this.checkpoint();
		this.moveOrigin = this.moveSignature();
	}
	commitMove() {
		const moved = this.moveOrigin !== void 0 && this.moveOrigin !== this.moveSignature();
		this.moveOrigin = void 0;
		this.publish();
		if (moved) this.feedback("move");
	}
	connect(from, to) {
		const plan = this.connectionPlanner.planAutomaticConnection(from, to);
		return plan ? this.connectPorts(from, plan.fromPort, to, plan.toPort) : false;
	}
	getRoadTransportStatus(nodeId) {
		const sector = this.getSector();
		const node = sector.nodes.find((n) => n.id === nodeId);
		return node && hasNodeBehavior(node.kind, "road") ? roadMaterialState(this.state, sector, node) : void 0;
	}
	getRoadConnectionError(from, fromPort, to, toPort, replaceConnectionId) {
		return this.connectionPlanner.getRoadConnectionError(from, fromPort, to, toPort, replaceConnectionId);
	}
	/** Read-only explanation using the same checks as a committed cable. */
	getConnectionFailure(from, fromPort, to, toPort, replaceConnectionId) {
		return this.connectionPlanner.getConnectionFailure(from, fromPort, to, toPort, replaceConnectionId);
	}
	connectPorts(from, fromPort, to, toPort, replaceConnectionId) {
		const plan = this.connectionPlanner.planConnection(from, fromPort, to, toPort, replaceConnectionId);
		if (!plan) return false;
		const { sector, sourceNode, replaced } = plan;
		this.checkpoint();
		this.cancelTransfers(replaced);
		sector.connections = sector.connections.filter((connection) => !replaced.has(connection.id));
		sector.connections.push({
			id: makeId("cable"),
			from,
			to,
			fromPort,
			toPort,
			item: concreteOutputItem(sourceNode, fromPort),
			createdAt: Date.now()
		});
		this.reconcileSectorExtractorStorage(sector);
		this.state.hasCreatedConnection = true;
		this.evaluateMilestones();
		this.publish();
		this.feedback("connect");
		return true;
	}
	deleteConnection(connectionId) {
		const sector = this.getSector();
		if (!sector.connections.some((connection) => connection.id === connectionId)) return;
		this.checkpoint();
		this.cancelTransfers(/* @__PURE__ */ new Set([connectionId]));
		sector.connections = sector.connections.filter((connection) => connection.id !== connectionId);
		this.reconcileSectorExtractorStorage(sector);
		this.publish();
		this.feedback("disconnect");
	}
	deleteNodes(ids) {
		const plan = planNodeDeletion(this.getSector(), ids);
		if (!plan) return;
		const { sector, deletable, removedConnectionIds } = plan;
		this.checkpoint();
		this.cancelTransfers(removedConnectionIds);
		sector.nodes.filter((node) => deletable.includes(node.id) && hasNodeBehavior(node.kind, "road") && node.pairedSectorId && node.pairedRoadId).forEach((road) => {
			const pairSector = this.state.sectors[road.pairedSectorId];
			if (!pairSector) return;
			this.cancelTransfers(new Set(pairSector.connections.filter((connection) => connection.from === road.pairedRoadId || connection.to === road.pairedRoadId).map((connection) => connection.id)));
			pairSector.nodes = pairSector.nodes.filter((node) => node.id !== road.pairedRoadId);
			pairSector.connections = pairSector.connections.filter((connection) => connection.from !== road.pairedRoadId && connection.to !== road.pairedRoadId);
		});
		sector.nodes = sector.nodes.filter((n) => !deletable.includes(n.id));
		sector.connections = sector.connections.filter((c) => !deletable.includes(c.from) && !deletable.includes(c.to));
		for (const map of Object.values(this.state.sectors)) map.controlGroups = normalizeControlGroups(map.controlGroups, map.nodes);
		this.publish();
		this.feedback("delete");
	}
	clearFilledHoles(sector, holes) {
		if (!holes.length) return;
		const ids = new Set(holes.map((hole) => hole.id));
		const removedConnectionIds = new Set(sector.connections.filter((connection) => ids.has(connection.from) || ids.has(connection.to)).map((connection) => connection.id));
		this.cancelTransfers(removedConnectionIds);
		if (usesNewWorldRules(this.state)) for (const hole of holes) {
			const unused = (hole.input.stone ?? 0) + (hole.output.stone ?? 0);
			if (unused > 0) {
				const queue = sector.connections.filter((c) => c.to === hole.id).map((c) => c.from), visited = /* @__PURE__ */ new Set();
				let supplier;
				while (queue.length && !supplier) {
					const id = queue.shift();
					if (visited.has(id)) continue;
					visited.add(id);
					const node = sector.nodes.find((n) => n.id === id);
					if (!node) continue;
					if (!getNodeCapabilities(node.kind).passThrough && !ids.has(id)) supplier = node;
					else queue.push(...sector.connections.filter((c) => c.to === id).map((c) => c.from));
				}
				if (supplier) returnOutput(supplier, "stone", unused);
				else {
					this.state.globalPool ??= {};
					this.state.globalPool.stone = (this.state.globalPool.stone ?? 0) + unused;
				}
			}
			sector.filledHoles ??= [];
			if (!sector.filledHoles.some((patch) => patch.id === hole.id)) sector.filledHoles.push({
				id: hole.id,
				x: hole.x,
				y: hole.y,
				rotation: hole.rotation,
				radius: hole.obstructionRadius ?? 38
			});
			hole.input = {};
			hole.output = {};
		}
		sector.nodes = sector.nodes.filter((node) => !ids.has(node.id));
		sector.connections = sector.connections.filter((connection) => !removedConnectionIds.has(connection.id));
		holes.forEach(() => {
			this.event("NodePlaced", "Deep Hole filled in. The obstruction has been cleared.");
		});
	}
	toggleNodeProcessingPause(nodeId) {
		const node = this.getSector().nodes.find((candidate) => candidate.id === nodeId);
		if (!node || !getNodeModule(node.kind).controls.pauseable || NODE_DEFINITIONS[node.kind].category === "World" || NODE_DEFINITIONS[node.kind].output.length === 0) return;
		node.processingPaused = !node.processingPaused;
		this.publish();
		this.feedback("configure");
	}
	rotateNode(nodeId) {
		const node = this.getSector().nodes.find((candidate) => candidate.id === nodeId);
		if (!node || !getNodeModule(node.kind).controls.rotatable) return;
		this.checkpoint();
		node.rotation = (node.rotation + 90) % 360;
		this.publish();
		this.feedback("configure");
	}
	mirrorProductionConnectors(nodeId) {
		const node = this.getSector().nodes.find((candidate) => candidate.id === nodeId);
		if (!node || node.disabled || !isProductionMachine(node) || !this.state.research.completed.includes("connectorMirroring")) return false;
		this.checkpoint();
		node.connectorsMirrored = !node.connectorsMirrored;
		this.publish();
		this.feedback("configure");
		return true;
	}
	cycleNodeInputOrder(nodeId) {
		const node = this.getSector().nodes.find((candidate) => candidate.id === nodeId);
		if (!node) return;
		const inputs = NODE_DEFINITIONS[node.kind].input;
		if (!(inputs.length > 1 && (getNodeCapabilities(node.kind).behavior === "recipe" || new Set(inputs).size > 1))) return;
		this.checkpoint();
		const current = node.inputPortOrder?.length === inputs.length ? [...node.inputPortOrder] : inputs.map((_, index) => index);
		const last = current.pop();
		if (last === void 0) return;
		node.inputPortOrder = [last, ...current];
		this.publish();
		this.feedback("configure");
	}
	cycleNodeOutputPosition(nodeId) {
		const node = this.getSector().nodes.find((candidate) => candidate.id === nodeId);
		if (!node) return;
		const definition = NODE_DEFINITIONS[node.kind];
		const canCycle = definition.input.length > 1 && (getNodeCapabilities(node.kind).behavior === "recipe" || new Set(definition.input).size > 1);
		const rowCount = Math.max(definition.input.length, definition.output.length, 1);
		if (!canCycle || definition.output.length === 0 || rowCount < 2) return;
		this.checkpoint();
		const maximumOffset = Math.max(0, rowCount - definition.output.length);
		if (maximumOffset > 0) node.outputRowOffset = ((node.outputRowOffset ?? 0) + 1) % (maximumOffset + 1);
		else {
			const current = node.outputPortOrder?.length === definition.output.length ? [...node.outputPortOrder] : definition.output.map((_, index) => index);
			const last = current.pop();
			if (last === void 0) return;
			node.outputPortOrder = [last, ...current];
			node.outputRowOffset = 0;
		}
		this.publish();
		this.feedback("configure");
	}
	captureNodeLayout(ids) {
		const sector = this.getSector();
		const selected = new Set(ids);
		const nodes = sector.nodes.filter((n) => selected.has(n.id) && !n.landmark && !n.protected && isPlayerMovableNode(n.kind) && getNodeCapabilities(n.kind).duplicateAllowed !== false && (!n.recipeId || RECIPE_GROUPS[n.kind]?.includes(n.recipeId)) && (NODE_DEFINITIONS[n.kind].category !== "Storage" && !isCartKind(n.kind) || isNodeUnlocked(n.kind, this.state.research.unlocked)));
		if (!nodes.length) return;
		const copied = new Set(nodes.map((node) => node.id));
		return clone({
			nodes: nodes.map((node) => ({
				...freshLayoutNode(node),
				groupId: void 0
			})),
			connections: sector.connections.filter((cable) => copied.has(cable.from) && copied.has(cable.to)),
			controlGroups: sector.controlGroups?.filter((group) => group.nodeIds.every((id) => copied.has(id)))
		});
	}
	copyNodes(ids) {
		const layout = this.captureNodeLayout(ids);
		if (!layout) return false;
		this.copiedLayout = layout;
		return true;
	}
	hasCopiedNodes() {
		return this.copiedLayout !== void 0;
	}
	getPastePreview(center) {
		const layout = this.copiedLayout;
		if (!layout) return;
		const offset = {
			x: center.x - (Math.min(...layout.nodes.map((node) => node.x)) + Math.max(...layout.nodes.map((node) => node.x))) / 2,
			y: center.y - (Math.min(...layout.nodes.map((node) => node.y)) + Math.max(...layout.nodes.map((node) => node.y))) / 2
		};
		const nodes = this.offsetLayoutNodes(layout, offset);
		const unlocked = layout.nodes.every(({ kind, recipeId }) => isNodeUnlocked(kind, this.state.research.unlocked) && (!recipeId || RECIPE_GROUPS[kind]?.includes(recipeId) && isRecipeUnlocked(recipeId, this.state.research.completed, this.state.research.legacyHalfRecipesUnlocked) && worldRecipeAllowed(recipeId, this.state)));
		return {
			nodes,
			connections: layout.connections,
			valid: unlocked && this.canPlaceNodeLayout(nodes, layout.connections)
		};
	}
	pasteNodes(center) {
		const preview = this.getPastePreview(center);
		return preview?.valid && this.copiedLayout ? this.placeNodeLayout(this.copiedLayout, preview.nodes) : [];
	}
	duplicateNodes(ids) {
		const layout = this.captureNodeLayout(ids);
		if (!layout) return [];
		const step = Math.max(150, ...layout.nodes.map((node) => Math.max(getNodeSize(node).w, getNodeSize(node).h) + 30));
		const offsets = [];
		for (let ring = 1; ring <= 12; ring++) {
			for (let x = -ring; x <= ring; x++) offsets.push({
				x: x * step,
				y: -ring * step
			}, {
				x: x * step,
				y: ring * step
			});
			for (let y = -ring + 1; y < ring; y++) offsets.push({
				x: -ring * step,
				y: y * step
			}, {
				x: ring * step,
				y: y * step
			});
		}
		for (const offset of offsets) {
			const nodes = this.offsetLayoutNodes(layout, offset);
			if (this.canPlaceNodeLayout(nodes, layout.connections)) return this.placeNodeLayout(layout, nodes);
		}
		return [];
	}
	offsetLayoutNodes(layout, offset) {
		return layout.nodes.map((node) => ({
			...node,
			x: node.x + offset.x,
			y: node.y + offset.y
		}));
	}
	canPlaceNodeLayout(nodes, connections) {
		const sector = this.getSector();
		const field = getWorldFieldSize(this.state);
		if (!nodes.every((node) => nodeInsideField(node, field) && !sector.nodes.some((other) => nodesOverlap(node, other)))) return false;
		const byId = new Map(nodes.map((node) => [node.id, node]));
		return connections.every(({ from, to, fromPort = 0, toPort = 0 }) => !connectionBlockedByWorld(byId.get(from), byId.get(to), {
			fromPort,
			toPort
		}, sector.nodes));
	}
	placeNodeLayout(layout, nodes) {
		const sector = this.getSector();
		const now = Date.now();
		const copyIds = new Map(nodes.map((node) => [node.id, makeId(node.kind)]));
		const copies = nodes.map((node) => ({
			...clone(node),
			id: copyIds.get(node.id),
			constructedAt: now
		}));
		this.checkpoint();
		sector.nodes.push(...copies);
		const copiedConnections = layout.connections.map((c) => ({
			...c,
			id: makeId("cable"),
			from: copyIds.get(c.from),
			to: copyIds.get(c.to),
			createdAt: now,
			batchCredit: void 0
		}));
		sector.connections.push(...copiedConnections);
		sector.controlGroups = [...sector.controlGroups ?? [], ...copyControlGroups(layout.controlGroups ?? [], copyIds, () => makeId("control-group"))];
		this.publish();
		this.feedback("place");
		return copies.map((n) => n.id);
	}
	copyRecipe(sourceId, targetId) {
		const nodes = this.getSector().nodes;
		const source = nodes.find((node) => node.id === sourceId);
		const target = nodes.find((node) => node.id === targetId);
		if (!source?.recipeId || !target || source.id === target.id || source.kind !== target.kind || source.kind === "recycler" || source.disabled || target.disabled) return false;
		return this.setRecipe(target.id, source.recipeId);
	}
	setRecipe(nodeId, recipeId) {
		const sector = this.getSector();
		const node = sector.nodes.find((n) => n.id === nodeId);
		if (!node || node.landmark && (!isNodeUnlocked(node.kind, this.state.research.unlocked) || !RECIPES[recipeId] || !landmarkRecipeAllowed(node, RECIPES[recipeId])) || getNodeCapabilities(node.kind).behavior === "bot-assembly" || node.batch || !RECIPES[recipeId] || !RECIPE_GROUPS[node.kind]?.includes(recipeId) || !isRecipeUnlocked(recipeId, this.state.research.completed, this.state.research.legacyHalfRecipesUnlocked) || !worldRecipeAllowed(recipeId, this.state)) return false;
		if ([
			"robot-frame",
			"robot-gun",
			"suppression-bot"
		].includes(recipeId) && !this.state.research.completed.includes("suppressionBot")) return false;
		if (node.recipeId === recipeId) return true;
		this.checkpoint();
		node.recipeId = recipeId;
		node.cycleMs = RECIPES[recipeId].cycleMs;
		node.input = {};
		node.output = {};
		node.progressMs = 0;
		const removed = new Set(sector.connections.filter((connection) => {
			if (connection.from !== node.id && connection.to !== node.id) return false;
			const source = sector.nodes.find((candidate) => candidate.id === connection.from);
			const target = sector.nodes.find((candidate) => candidate.id === connection.to);
			if (!source || !target) return true;
			if (!portFamiliesCompatible(source, connection.fromPort ?? 0, target, connection.toPort ?? 0, this.state.research.completed)) return true;
			return source.kind !== "devSource" && connection.to === node.id && Boolean(connection.item) && !inputPortAcceptsItem(node, connection.toPort ?? 0, connection.item, this.state.research.completed);
		}).map((connection) => connection.id));
		this.cancelTransfers(removed);
		if (removed.size) sector.connections = sector.connections.filter((connection) => !removed.has(connection.id));
		this.publish();
		this.feedback("configure");
		return true;
	}
	saveFactoryTemplate(name, ids) {
		return this.templates.saveFactoryTemplate(name, ids);
	}
	getTemplatePreview(index, x, y) {
		return this.templates.getTemplatePreview(index, x, y);
	}
	placeFactoryTemplate(index, x, y) {
		const placed = this.templates.placeFactoryTemplate(index, x, y);
		if (placed) this.feedback("place");
		return placed;
	}
	acknowledgeRescue() {
		if (this.state.rescue?.pending) {
			delete this.state.rescue.pending;
			this.rescueAccumulator = 1e3;
			this.publish();
		}
	}
	acknowledgeCornerDiscovery(cornerId) {
		if (!cornerDiscoveryPending(this.state, cornerId)) return;
		const endgame = this.state.endgame;
		if (cornerId === void 0) endgame.cornerMapAcknowledged = true;
		else (endgame.acknowledgedCorners ??= []).push(cornerId);
		this.publish();
	}
	acknowledgeVictory() {
		if (this.state.endgame && this.state.research.completed.includes("victory")) {
			this.state.endgame.victoryAcknowledged = true;
			this.publish();
		}
	}
	selectResearch(id) {
		const previous = this.state.research.selected;
		this.research.selectResearch(id);
		if (id && this.state.research.selected === id && previous !== id) this.feedback("queue");
	}
	queueResearch(id, options) {
		const result = this.research.queueResearch(id, options);
		if (result === "added") this.feedback("queue");
		return result;
	}
	removeQueuedResearch(id) {
		this.research.removeQueuedResearch(id);
	}
	releasePriorityResearch(id) {
		this.research.releasePriorityResearch(id);
	}
	setResearchPaused(paused) {
		const previous = Boolean(this.state.research.paused);
		this.research.setResearchPaused(paused);
		if (previous !== paused) this.feedback(paused ? "pause" : "resume");
	}
	startMapResearch(x, y) {
		const started = this.research.startMapResearch(x, y);
		if (started) this.feedback("queue");
		return started;
	}
	setFilterItem(nodeId, filterItem, outputPort) {
		const sector = this.getSector();
		const node = sector.nodes.find((candidate) => candidate.id === nodeId && hasNodeBehavior(candidate.kind, "filter"));
		if (!node || !FILTERABLE_ITEMS.includes(filterItem) || outputPort !== void 0 && outputPort !== 0 && outputPort !== 1) return false;
		const port = outputPort ?? selectedFilterPort(node);
		if (node.filterItem === filterItem && selectedFilterPort(node) === port) return true;
		this.checkpoint();
		node.filterItem = filterItem;
		node.filterOutputPort = port;
		this.reconcileSectorExtractorStorage(sector);
		node.filterBlocked = this.filterBlockage(node, sector, new SimulationLookups(this.state));
		this.publish();
		this.feedback("configure");
		return true;
	}
	setGoblinTributeItem(nodeId, item) {
		const sector = this.getSector();
		const node = sector.nodes.find((candidate) => candidate.id === nodeId);
		const camp = node?.kind === "monster-camp" ? node : node?.kind === "goblinTribute" ? sector.nodes.find((candidate) => candidate.id === node.tributeCampId && candidate.kind === "monster-camp") : void 0;
		if (!camp || !getTributeItems(this.state, camp).includes(item)) return false;
		const tribute = sector.nodes.find((candidate) => candidate.kind === "goblinTribute" && candidate.tributeCampId === camp.id);
		const discardsStock = tribute && Object.entries(tribute.output).some(([stored, amount]) => stored !== item && (amount ?? 0) > 0);
		if (tributeMaterial(camp) === item && !discardsStock) return true;
		this.checkpoint();
		camp.tributeItem = item;
		if (tribute) {
			for (const stored of Object.keys(tribute.output)) if (stored !== item) delete tribute.output[stored];
			tribute.tributeItem = item;
			tribute.progressMs = 0;
		}
		this.publish();
		this.feedback("configure");
		return true;
	}
	setMiningTarget(nodeId, miningTarget) {
		const node = this.getSector().nodes.find((candidate) => candidate.id === nodeId && hasNodeBehavior(candidate.kind, "mining-drill"));
		if (!node || miningTarget === "mythril" || (node.miningProgress ?? 0) > 0) return false;
		if (node.miningTarget === miningTarget) return true;
		this.checkpoint();
		node.miningTarget = miningTarget;
		this.publish();
		this.feedback("configure");
		return true;
	}
	togglePause() {
		if (this.realtimeTickAt !== void 0) {
			const now = performance.now();
			this.realtimePendingMs = Math.min(1e3, this.realtimePendingMs + this.activeTimeSinceTick(now));
			this.realtimeTickAt = now;
		}
		this.state.paused = !this.state.paused;
		this.publish();
		this.feedback(this.state.paused ? "pause" : "resume");
	}
	acknowledgeDwarvenDiscovery() {
		if (!firstSpottedDwarvenCamp(this.state)) return false;
		(this.state.tutorialPromptsSeen ??= []).push(DWARVEN_DISCOVERY_PROMPT);
		this.publish();
		return true;
	}
	acknowledgeTutorialInvitation(kind) {
		if (!isTutorialUnlocked(kind, this.state) || this.state.tutorialPromptsSeen?.includes(kind)) return false;
		(this.state.tutorialPromptsSeen ??= []).push(kind);
		this.publish();
		return true;
	}
	getRoadReversalError(nodeId) {
		return this.roadCommands.getRoadReversalError(nodeId);
	}
	reverseRoad(nodeId) {
		const reversed = this.roadCommands.reverseRoad(nodeId);
		if (reversed) this.feedback("configure");
		return reversed;
	}
	/** Either endpoint selects the single direction for this entire pair. */
	setRoadDirection(nodeId, direction) {
		const previous = this.getSector().nodes.find((node) => node.id === nodeId)?.roadMode;
		const changed = this.roadCommands.setRoadDirection(nodeId, direction);
		if (changed && previous !== direction) this.feedback("configure");
		return changed;
	}
	updatePreferences(patch) {
		Object.assign(this.state.preferences, patch);
		this.publish();
	}
	developerSuppressTutorialPrompts() {
		if (this.state.devTutorialPromptsSuppressed) return;
		this.state.devTutorialPromptsSuppressed = true;
		this.publish();
	}
	developerUnlockAllNodes() {
		this.checkpoint();
		this.state.devTutorialPromptsSuppressed = true;
		const requirements = Object.values(NODE_DEFINITIONS).map((definition) => definition.unlockResearch).filter((id) => Boolean(id));
		this.state.research.unlocked = [.../* @__PURE__ */ new Set([...this.state.research.unlocked, ...requirements])];
		this.publish();
	}
	developerUnlockAllResearch() {
		this.checkpoint();
		const previousField = getWorldFieldSize(this.state);
		this.state.devTutorialPromptsSuppressed = true;
		this.state.devResearchUnlocked = true;
		const permanent = RESEARCH_PROJECTS.filter((project) => !project.repeatable).map((project) => project.id);
		this.state.research.unlocked = [.../* @__PURE__ */ new Set([...this.state.research.unlocked, ...RESEARCH_PROJECTS.map((project) => project.id)])];
		this.state.research.completed = [.../* @__PURE__ */ new Set([...this.state.research.completed, ...permanent])];
		this.state.research.selected = void 0;
		this.state.research.contributed = {};
		this.state.research.mapPoints = Math.max(this.state.research.mapPoints, worldGridSize(this.state) ** 2);
		this.research.resetResearchCycles();
		applyCartUpgrades(this.state);
		expandMapsAroundCenter(this.state, previousField, getWorldFieldSize(this.state));
		this.syncFieldLayouts();
		this.publish();
	}
	developerUnlockAllSectors() {
		this.checkpoint();
		this.state.devTutorialPromptsSuppressed = true;
		this.developerMapRevealUndo.add(this.history[this.history.length - 1]);
		const size = worldGridSize(this.state);
		const { min, max } = worldGridBounds(size);
		for (let y = min; y <= max; y++) for (let x = min; x <= max; x++) {
			const sector = this.ensureSector(x, y);
			sector.unlocked = true;
			sector.visited = true;
			this.state.sectors[sector.id] = sector;
		}
		this.state.devMapSurveysRevealed = true;
		discoverActiveSector(this.state);
		this.state.research.mapPoints = Math.max(this.state.research.mapPoints, size ** 2);
		this.publish();
	}
	setTutorialStep(step) {
		this.state.tutorialStep = step;
		this.publish();
	}
	setCamera(camera) {
		this.getSector().camera = camera;
	}
	renameSector(name, label, sectorId = this.state.activeSectorId) {
		const s = this.state.sectors[sectorId];
		if (!s?.unlocked) return;
		s.name = name.trim().slice(0, 30) || (s.id === "5,5" ? "Home Sector" : `Sector ${s.x}.${s.y}`);
		s.label = label.trim().slice(0, 3).toUpperCase() || (s.id === "5,5" ? "HME" : `S${sectorDistance(s.x, s.y)}`.slice(0, 3));
		this.publish();
	}
	undo() {
		const previous = this.history.pop();
		if (previous) {
			retainUndoKnowledge(previous, this.state, { restoringMapReveal: this.developerMapRevealUndo.has(previous) });
			this.feedbackBlocked = true;
			try {
				this.moveOrigin = void 0;
				this.state = previous;
				if (this.realtimeTickAt !== void 0) this.startRealtimeClock();
				activateMod(this.state.mod);
				initializeProgression(this.state);
				applyCartUpgrades(this.state);
				applyModNames(this.state);
				this.evaluateMilestones();
			} finally {
				this.feedbackBlocked = false;
			}
			this.publish();
			this.feedback();
			this.feedback("move");
		}
	}
	replaceState(state) {
		const next = clone(state);
		if (next.mod) next.mod = validateMod(next.mod);
		this.feedbackBlocked = true;
		this.moveOrigin = void 0;
		try {
			this.state = next;
			if (this.realtimeTickAt !== void 0) this.startRealtimeClock();
			activateMod(this.state.mod);
			applyModNames(this.state);
			initializeStateCollections(this.state);
			this.normalizeExtractorCycles();
			applyModNames(this.state);
			this.research.reconcileResearchSelection();
			this.pruneLockedForestInputs();
			this.history = [];
		} finally {
			this.feedbackBlocked = false;
		}
		this.publish();
		this.feedback();
	}
	unlockSector(x, y) {
		if (usesNewWorldRules(this.state) && mapPurchaseProtected(this.state, sectorId(x, y))) return false;
		if (this.state.research.mapPoints < 1 || !canPurchaseMap(this.state, x, y)) return false;
		this.checkpoint();
		if (!this.openFundedSector(sectorId(x, y))) return false;
		this.state.research.mapPoints--;
		this.publish();
		this.feedback("unlock");
		return true;
	}
	openFundedSector(destination) {
		const [x, y] = destination.split(",").map(Number);
		if (!canPurchaseMap(this.state, x, y)) return false;
		const sector = this.ensureSector(x, y);
		sector.unlocked = true;
		this.state.sectors[destination] = sector;
		return true;
	}
	/** Road travel focuses its reciprocal endpoint instead of the map's saved center. */
	travelThroughRoad(nodeId, viewport, overviewSize) {
		const pair = roadTravelPair(this.state, nodeId);
		if (!pair) return;
		pair.sector.camera = focusedFieldCamera(this.getSector().camera.zoom, pair.road, getWorldFieldSize(this.state), viewport, overviewSize);
		this.switchSector(pair.sector.id);
		return pair.road.id;
	}
	/** Player navigation carries zoom; scripted switches retain their authored views. */
	travelToSector(id, viewport, overviewSize) {
		const sector = this.state.sectors[id];
		if (!sector?.unlocked || id === this.state.activeSectorId) return;
		sector.camera = sectorTravelCamera(this.getSector().camera.zoom, getWorldFieldSize(this.state), viewport, sector.visited ? sector.camera : void 0, overviewSize);
		this.switchSector(id);
	}
	switchSector(id, firstVisitCamera) {
		const sector = this.state.sectors[id];
		if (!sector?.unlocked) return;
		const changed = id !== this.state.activeSectorId;
		syncCornerLayout(sector, getWorldFieldSize(this.state), this.state);
		if (!sector.visited && firstVisitCamera) sector.camera = { ...firstVisitCamera };
		if (id !== this.state.activeSectorId) delete sector.resourceDepletionPending;
		this.state.activeSectorId = id;
		discoverActiveSector(this.state);
		this.evaluateMilestones();
		this.publish();
		if (changed) this.feedback("travel");
	}
	ensureSector(x, y) {
		activateMod(this.state.mod);
		return sectorForState(this.state, x, y);
	}
	sectorLevel() {
		const s = this.getSector();
		return sectorDistance(s.x, s.y);
	}
};
//#endregion
//#region src/simulation/landmarkValidation.ts
var kinds = {
	rapid: [
		"refiner",
		"smelter",
		"assembler",
		"advancedAssembler"
	],
	tri: ["extractor"],
	doubler: [
		"refiner",
		"assembler",
		"advancedAssembler"
	],
	reclaimer: ["recycler"],
	unknown: ["refiner"]
};
function validateNode(node) {
	if (!node.landmark) return;
	if (!kinds[node.landmark]?.includes(node.kind)) throw new Error("Invalid landmark family.");
	if (node.landmark === "tri" && (!Array.isArray(node.triOutput) || node.triOutput.length !== 3 || node.triOutput.some((n) => !Number.isInteger(n) || n < 0))) throw new Error("Invalid landmark output buffers.");
	if (node.activeCore && (node.landmark !== "unknown" || !CORE_ITEMS$1.includes(node.activeCore))) throw new Error("Invalid active Core.");
	if (node.landmark === "unknown" && (node.recipeId || node.batch || [...Object.entries(node.input), ...Object.entries(node.output)].some(([item, n]) => !CORE_ITEMS$1.includes(item) || !Number.isInteger(n) || n < 0))) throw new Error("Invalid Unknown Device stock.");
}
/** Never generates or repairs a missing assignment during loading. */
function validateLandmarks(state) {
	if (state.landmarkVersion !== void 0 && state.landmarkVersion !== 0 && state.landmarkVersion !== 1) throw new Error("Unsupported landmark layout.");
	const nodes = Object.values(state.sectors).flatMap((s) => s.nodes);
	nodes.forEach(validateNode);
	if (state.landmarkVersion !== 1) {
		if (state.landmarkLayout?.length || nodes.some((n) => n.landmark)) throw new Error("Landmarks require their saved layout version.");
		return;
	}
	const layout = state.landmarkLayout;
	if (worldGridSize(state) !== 11 || !Array.isArray(layout) || layout.length !== 17) throw new Error("Invalid landmark world size or count.");
	const sectors = /* @__PURE__ */ new Set(), totals = {}, bands = [
		0,
		0,
		0,
		0
	], families = {};
	for (const entry of layout) {
		const sector = entry?.sector;
		if (!sector || !Array.isArray(sector.nodes) || !Array.isArray(sector.connections) || sector.id !== `${sector.x},${sector.y}` || !Number.isInteger(sector.x) || !Number.isInteger(sector.y) || sector.x < 0 || sector.x > 10 || sector.y < 0 || sector.y > 10 || sectors.has(sector.id)) throw new Error("Invalid landmark sector.");
		sectors.add(sector.id);
		const tier = Math.abs(sector.x - 5) + Math.abs(sector.y - 5);
		const landmark = sector.nodes.filter((n) => n.landmark);
		if (tier < 1 || tier > 9 || landmark.length !== 1 || landmark[0].id !== entry.nodeId) throw new Error("Invalid landmark placement.");
		const node = landmark[0];
		validateNode(node);
		if (node.landmark === "unknown" && tier !== 8 || node.landmark === "reclaimer" && (tier < 5 || tier > 6)) throw new Error("Invalid landmark tier.");
		totals[node.landmark] = (totals[node.landmark] ?? 0) + 1;
		families[`${node.landmark}:${node.kind}`] = (families[`${node.landmark}:${node.kind}`] ?? 0) + 1;
		bands[tier <= 2 ? 0 : tier <= 4 ? 1 : tier <= 6 ? 2 : 3]++;
	}
	if ([
		"rapid:6",
		"tri:6",
		"doubler:3",
		"reclaimer:1",
		"unknown:1"
	].some((rule) => {
		const [type, n] = rule.split(":");
		return totals[type] !== Number(n);
	}) || bands.join() !== "2,5,5,5") throw new Error("Invalid landmark allocation.");
	for (const [key, n] of Object.entries({
		"rapid:refiner": 2,
		"rapid:smelter": 2,
		"rapid:assembler": 1,
		"rapid:advancedAssembler": 1,
		"doubler:refiner": 1,
		"doubler:assembler": 1,
		"doubler:advancedAssembler": 1
	})) if (families[key] !== n) throw new Error("Invalid landmark family allocation.");
}
//#endregion
//#region src/persistence/saveValidation.ts
var record = (value) => value && typeof value === "object" ? value : {};
var number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
var entries = (value) => Object.entries(record(value));
//#endregion
//#region src/persistence/legacyMigration.ts
var LEGACY_ITEMS = {
	IRON: "iron",
	COPPER: "copper",
	MYTHRIL: "mythril",
	STONE: "stone",
	BRICK: "brick",
	WOOD: "wood",
	CHARCOAL: "charcoal",
	IRON_PLATE: "iron-plate",
	COPPER_PLATE: "copper-plate",
	MYTHRIL_PLATE: "mythril-plate",
	IRON_GEAR: "iron-gear",
	COPPER_GEAR: "copper-gear",
	MYTHRIL_GEAR: "mythril-gear",
	IRON_WIRE: "iron-wire",
	COPPER_WIRE: "copper-wire",
	MYTHRIL_WIRE: "mythril-wire",
	MOTOR: "motor",
	CIRCUIT_A: "circuit-a",
	SIMPLE_CORE: "simple-core",
	BASIC_CORE: "basic-core",
	AUTOMATA_CORE: "automata-core",
	SIMPLE_ROBOT_FRAME: "simple-robot-frame",
	SIMPLE_ROBOT_GUN: "simple-robot-gun",
	SMALL_SUPPRESSION_BOT: "suppression-bot",
	SUPPRESSION_BOT: "suppression-bot",
	WATER: "water",
	POWER: "power",
	FOREST_GROWTH: "forest-growth",
	SLAG: "slag",
	METALLIC_FINES: "metallic-fines",
	SPENT_FLUX: "spent-flux",
	GLASSY_CRUST: "glassy-crust"
};
var legacyItem = (value) => typeof value === "string" ? LEGACY_ITEMS[value] ?? (value in LEGACY_ITEMS ? LEGACY_ITEMS[value] : void 0) : void 0;
var legacyBag = (value) => Object.fromEntries(entries(value).flatMap(([key, amount]) => {
	const item = legacyItem(key);
	const count = Math.max(0, Math.floor(number(amount)));
	return item && count ? [[item, count]] : [];
}));
var legacyKind = (value) => {
	if (value === "automataCoreAssembler") return "assembler";
	if (isRetiredWasteNode(value)) return "wasteHopper";
	if (typeof value === "string" && value in NODE_DEFINITIONS) return value;
	if (value === "gearPress" || value === "wireMill") return "refiner";
	if (value === "motorFactory" || value === "circuitAConduit") return "assembler";
};
var RECIPE_IDS = {
	circuitA: "circuit-a",
	basicCore: "basic-core",
	automataCore: "automata-core",
	simpleRobotFrame: "robot-frame",
	simpleRobotGun: "robot-gun",
	smallSuppressionBot: "suppression-bot",
	gear: "iron-gear",
	wire: "iron-wire",
	brick: "brick",
	simpleCore: "simple-core"
};
var recipeForLegacyNode = (kind, state, originalKind) => {
	if (kind === "kiln") return "charcoal";
	if (originalKind === "automataCoreAssembler") return "automata-core";
	const selected = typeof state.assemblerRecipe === "string" ? state.assemblerRecipe : typeof state.refinerRecipe === "string" ? state.refinerRecipe : void 0;
	let recipe = selected ? RECIPE_IDS[selected] : void 0;
	const material = legacyItem(state.materialType);
	if (kind === "smelter") recipe = material === "copper" || material === "copper-plate" ? "smelt-copper" : material === "mythril" || material === "mythril-plate" ? "smelt-mythril" : "smelt-iron";
	if (kind === "refiner" && recipe && (recipe.endsWith("-gear") || recipe.endsWith("-wire"))) recipe = `${material?.startsWith("copper") ? "copper" : material?.startsWith("mythril") ? "mythril" : "iron"}-${selected === "wire" ? "wire" : "gear"}`;
	return recipe;
};
function migrateFactory(factoryValue, sectorKey, unlocked, now) {
	const factory = record(factoryValue);
	const runtime = record(factory.runtime);
	const positions = record(factory.positions);
	const construction = record(runtime.construction);
	const processorStates = record(runtime.processors);
	const extractorStates = record(runtime.extractors);
	const roads = record(runtime.roads);
	const nodes = [];
	for (const rawNode of Array.isArray(factory.nodes) ? factory.nodes : []) {
		const oldNode = record(rawNode);
		const kind = legacyKind(oldNode.kind);
		const id = typeof oldNode.id === "string" ? oldNode.id : void 0;
		if (!kind || !id) continue;
		const position = record(positions[id]);
		const processor = record(processorStates[id]);
		const extractor = record(extractorStates[id]);
		const road = record(roads[id]);
		const constructed = record(construction[id]);
		const recipeId = recipeForLegacyNode(kind, processor, oldNode.kind);
		const outputItem = legacyItem(extractor.materialType ?? processor.materialType);
		const node = {
			id,
			kind,
			name: typeof oldNode.title === "string" ? oldNode.title : NODE_DEFINITIONS[kind].name,
			x: number(position.x, 800),
			y: number(position.y, 600),
			rotation: number(oldNode.portRotation) * 90,
			recipeId,
			input: legacyBag(processor.inputs),
			output: {},
			progressMs: number(processor.progress ?? extractor.progress),
			cycleMs: kind === "researchCenter" ? RESEARCH_CENTER_BASE_CYCLE_MS : recipeId ? RECIPES[recipeId]?.cycleMs ?? 1e3 : 1e3,
			constructedAt: 0,
			constructionMs: constructed.complete === false ? 1500 : 0
		};
		if (oldNode.kind === "automataCoreAssembler" && node.name === "Automata Core Assembler") node.name = "Assembler";
		if (isRetiredWasteNode(oldNode.kind)) node.name = migratedWasteNodeName(node.name);
		if (outputItem) node.output[outputItem] = Math.max(0, Math.floor(number(extractor.stored ?? processor.stored)));
		if (kind === "iron" || kind === "copper" || kind === "mythril" || kind === "stoneDeposit" || kind === "forest") {
			const source = kind === "stoneDeposit" ? record(runtime.stone) : record(runtime[kind]);
			node.resourceItem = kind === "stoneDeposit" ? "stone" : kind === "forest" ? "wood" : kind;
			node.resourceRemaining = number(source.remaining);
			node.resourceCapacity = number(source.capacity, node.resourceRemaining);
			node.cycleMs = 5e3;
			node.capacity = 5;
		}
		if (kind === "charcoalGenerator") {
			const value = record(record(runtime.charcoalGenerators)[id]);
			node.input.charcoal = number(value.charcoal);
			node.output.power = number(value.power);
			node.capacity = 100;
		}
		if (kind === "researchCenter") {
			const value = record(record(runtime.researchCenters)[id]);
			for (const core of Array.isArray(value.coreItems) ? value.coreItems : []) {
				const item = legacyItem(core);
				if (item) node.input[item] = (node.input[item] ?? 0) + 1;
			}
			node.progressMs = number(value.progress);
			node.cycleMs = RESEARCH_CENTER_BASE_CYCLE_MS;
		}
		if (kind === "miningDrill") {
			const value = record(record(runtime.miningDrills)[id]);
			node.miningTarget = legacyItem(value.selectedType);
			node.miningProgress = number(value.iterations);
			node.progressMs = number(value.progress);
		}
		if (kind === "woodenChest") {
			const value = record(record(runtime.woodenChests)[id]);
			const item = legacyItem(value.itemType);
			if (item) node.output[item] = number(value.stored);
			node.capacity = 20;
			node.transferProgressMs = number(value.outputTransferElapsed);
		}
		if (kind === "storage") node.input = legacyBag(record(record(runtime.storages)[id]).items);
		if (kind === "filter") node.filterItem = legacyItem(record(record(runtime.filters)[id]).selectedType);
		if (kind === "splitter") node.alternator = record(record(runtime.splitters)[id]).nextOutput === "b" ? 1 : 0;
		if (kind === "road") {
			node.roadMode = road.mode === "import" ? "import" : "export";
			node.pairedSectorId = typeof road.pairedSector === "string" ? road.pairedSector : void 0;
			node.pairedRoadId = typeof road.pairedRoadId === "string" ? road.pairedRoadId : void 0;
			node.progressMs = number(road.transferElapsed);
		}
		nodes.push(node);
	}
	for (const [id, value] of entries(runtime.bigHoles)) {
		const hole = record(value);
		const holeBaseStone = Math.max(1, Math.ceil(number(hole.stoneRequirement, 250)));
		const holeStoneConsumed = Math.max(0, Math.floor(number(hole.stoneFilled)));
		nodes.push({
			id,
			kind: "big-hole",
			name: "Deep Hole",
			x: number(hole.x),
			y: number(hole.y),
			rotation: number(hole.rotation),
			input: { stone: 0 },
			output: {},
			progressMs: 0,
			cycleMs: 1e3,
			constructedAt: 0,
			constructionMs: 0,
			holeBaseStone,
			holeStoneConsumed,
			resourceRemaining: Math.max(0, holeBaseStone - holeStoneConsumed),
			obstructionRadius: Math.max(1, number(hole.radius, 105))
		});
	}
	for (const [id, value] of entries(runtime.lakes)) {
		const lake = record(value);
		nodes.push({
			id,
			kind: "lake",
			name: "Lake",
			x: number(lake.x),
			y: number(lake.y),
			rotation: 0,
			input: {},
			output: {},
			progressMs: number(lake.productionElapsed),
			cycleMs: 1e3,
			constructedAt: 0,
			constructionMs: 0,
			resourceItem: "water",
			capacity: 5,
			obstructionWidth: Math.max(1, number(lake.width, 350)),
			obstructionHeight: Math.max(1, number(lake.height, 245))
		});
	}
	for (const [id, value] of entries(runtime.monsterCamps)) {
		const camp = record(value);
		nodes.push({
			id,
			kind: "monster-camp",
			name: typeof camp.title === "string" ? camp.title : "Monster Camp",
			x: number(camp.x),
			y: number(camp.y),
			rotation: number(camp.rotation),
			input: { "suppression-bot": number(camp.storedAttackPower) },
			output: {},
			progressMs: number(camp.checkElapsed),
			cycleMs: number(camp.expansionCheckIntervalMs, 6e4),
			constructedAt: 0,
			constructionMs: 0,
			campStrength: Math.max(10, Math.round(number(camp.sizeRatio, .25) * 100)),
			obstructionMaxRadius: Math.max(1, number(camp.maxRadius, 600))
		});
	}
	const connections = (Array.isArray(factory.connections) ? factory.connections : []).flatMap((value) => {
		const connection = record(value);
		const from = connection.sourceNode;
		const to = connection.targetNode;
		return typeof connection.id === "string" && typeof from === "string" && typeof to === "string" ? [{
			id: connection.id,
			from,
			to,
			item: legacyItem(connection.type),
			createdAt: now
		}] : [];
	});
	const [x, y] = sectorKey.split(",").map((part) => number(part, 5));
	const viewport = record(factory.viewport);
	return {
		id: sectorKey,
		x,
		y,
		name: `Sector ${x}.${y}`,
		label: sectorKey === "5,5" ? "HME" : `S${Math.abs(x - 5) + Math.abs(y - 5)}`.slice(0, 3),
		unlocked,
		nodes,
		connections,
		controlGroups: normalizeControlGroups(factory.controlGroups, nodes),
		camera: {
			x: -number(viewport.scrollLeft),
			y: -number(viewport.scrollTop),
			zoom: number(factory.zoom, .72)
		},
		lastSimulatedAt: number(factory.lastSimulatedAt, now)
	};
}
function migrateOriginalPayload(payloadValue) {
	const payload = record(payloadValue);
	if (payload.version !== 1 || !Array.isArray(payload.nodes) || !payload.runtime) return null;
	const now = Date.now();
	const activeSectorId = typeof payload.activeMapSector === "string" ? payload.activeMapSector : "5,5";
	const mapProgress = record(payload.mapNodeProgress);
	const activeFactory = {
		nodes: payload.nodes,
		positions: payload.positions,
		connections: payload.connections,
		controlGroups: payload.controlGroups,
		runtime: payload.runtime,
		zoom: payload.zoom,
		viewport: payload.viewport,
		lastSimulatedAt: now
	};
	const sectors = { [activeSectorId]: migrateFactory(activeFactory, activeSectorId, true, now) };
	for (const [key, factory] of entries(payload.mapFactories)) sectors[key] = migrateFactory(factory, key, record(mapProgress[key]).explored === true || key === activeSectorId, now);
	for (const [key, progressValue] of entries(mapProgress)) {
		if (!sectors[key]) continue;
		const progress = record(progressValue);
		if (typeof progress.customName === "string") sectors[key].name = progress.customName;
		if (typeof progress.mapLabel === "string") sectors[key].label = progress.mapLabel.slice(0, 3).toUpperCase();
	}
	const runtime = record(payload.runtime);
	const oldResearch = record(runtime.research);
	const unlocked = [
		...RESEARCH_PROJECTS.map((project) => project.id),
		...DEFERRED_POWER_RESEARCH,
		...RETIRED_RESEARCH
	].filter((id) => oldResearch[`${id}Unlocked`] === true);
	const activeProject = typeof oldResearch.activeProject === "string" ? oldResearch.activeProject : void 0;
	const repeatableCompletions = { mapNode: Math.max(0, Math.floor(number(oldResearch.mapNodeResearchCompletions))) };
	const contributed = {};
	const research = {
		unlocked: Array.from(/* @__PURE__ */ new Set([
			"extractor",
			"woodenChest",
			...unlocked
		])),
		selected: activeProject,
		contributed,
		completed: unlocked.filter((id) => id !== "mapNode"),
		mapPoints: Math.max(0, Math.floor(number(runtime.mapPoints))),
		repeatableCompletions
	};
	migrateCoreResearch({ research });
	if (activeProject) {
		const project = getResearchProject(activeProject) ?? (DEFERRED_POWER_RESEARCH.has(activeProject) || RETIRED_RESEARCH.has(activeProject) ? LATE_RESEARCH.find((project) => project.id === activeProject) : void 0);
		let progress = Math.max(0, Math.floor(number(record(oldResearch.progress)[activeProject])));
		if (project) for (const [item, cost] of Object.entries(getResearchCosts(project, repeatableCompletions.mapNode, research.completed))) {
			const amount = Math.min(progress, cost ?? 0);
			contributed[item] = amount;
			progress -= amount;
		}
	}
	return {
		version: 1,
		seed: 1,
		activeSectorId,
		sectors,
		coreResearchVersion: 1,
		research,
		paused: payload.isRunning === false,
		playTimeMs: Math.max(0, number(payload.gameElapsedMs)),
		achievements: Array.isArray(payload.achievements) ? payload.achievements.filter((value) => typeof value === "string") : [],
		preferences: {
			autosaveMinutes: 5,
			confirmDelete: !record(payload.promptPreferences).skipNodeDestructionConfirmation,
			particles: true,
			showGrid: true,
			snapToGrid: false,
			sound: false,
			skipMultiConnectionTooltip: Boolean(record(payload.promptPreferences).skipMultiConnectionTooltip)
		},
		tutorialStep: 0,
		events: [],
		revision: 1,
		produced: legacyBag(runtime.produced),
		extracted: legacyBag(runtime.extractorProduced),
		hasCreatedConnection: sectors[activeSectorId].connections.length > 0,
		discoveryTimes: Object.fromEntries(entries(payload.unlockTimes).filter(([kind, time]) => kind in NODE_DEFINITIONS && Number.isFinite(Number(time))).map(([kind, time]) => [kind, Math.max(0, Number(time))]))
	};
}
function normalizeGameState(value) {
	if (value.research.endgameUnlockVersion !== void 0 && value.research.endgameUnlockVersion !== 1) return null;
	if (value.research.legacyHalfRecipesUnlocked !== void 0 && value.research.legacyHalfRecipesUnlocked !== true) return null;
	if (value.research.legacyCornerLocationsRevealed !== void 0 && value.research.legacyCornerLocationsRevealed !== true) return null;
	if (value.mapResearchMode !== void 0 && value.mapResearchMode !== "points") return null;
	if (value.worldGridSize !== void 0 && !isWorldGridSize(value.worldGridSize)) return null;
	if (value.worldRulesVersion !== void 0 && value.worldRulesVersion !== 1 && value.worldRulesVersion !== 2) return null;
	const state = structuredClone(value);
	try {
		validateLandmarks(state);
	} catch {
		return null;
	}
	if (state.researchHintHistory !== void 0) {
		const history = normalizeResearchHintHistory(state.researchHintHistory);
		if (history) state.researchHintHistory = history;
		else delete state.researchHintHistory;
	}
	try {
		normalizeMapTerrains(state);
	} catch {
		return null;
	}
	try {
		Object.assign(state, normalizeBorderLayout(state.borderObstructionVersion, state.borderObstructions, worldGridSize(state)));
	} catch {
		return null;
	}
	state.worldRulesVersion ??= 1;
	if (state.mod) try {
		state.mod = validateMod(state.mod);
	} catch {
		return null;
	}
	migrateRetiredNodes(state);
	for (const sector of Object.values(state.sectors)) if (sector.controlGroups !== void 0) sector.controlGroups = normalizeControlGroups(sector.controlGroups, sector.nodes);
	state.produced ??= {};
	state.extracted ??= {};
	state.hasCreatedConnection ??= false;
	state.research.completed ??= [];
	state.research.repeatableCompletions ??= {};
	migrateCoreResearch(state);
	migrateUpgrades(state);
	if (!borderRoadPermissionsValid(state)) return null;
	state.preferences ??= {
		autosaveMinutes: 5,
		confirmDelete: true,
		particles: true,
		showGrid: true,
		snapToGrid: false,
		sound: false
	};
	Object.assign(state.preferences, audioPreferences(state.preferences));
	state.preferences.snapToGrid ??= false;
	state.events ??= [];
	state.achievements ??= [];
	return state;
}
function normalizeLegacy(payload) {
	if (!payload || typeof payload !== "object") return null;
	const value = payload;
	if (value.version === 1 && value.sectors && value.activeSectorId && value.research) return normalizeGameState(value);
	const migrated = migrateOriginalPayload(payload);
	return migrated ? normalizeGameState(migrated) : null;
}
//#endregion
export { BOT_BUILDS, GameEngine, RECIPES, RECIPE_GROUPS, RESEARCH_PROJECTS, activateMod, createInitialState, emptyMod, normalizeLegacy, simulateExtendedRecipe };
