// Maintained gameplay catalog. Edit directly with the owning content modules; see docs/systems/recipes.md.
// The historical proposal compiler is retired; see scripts/archive/progression-proposal/README.md.
import type { ItemId, NodeKind, NodeDefinition, Recipe, ResearchProject } from '../domain/types';
import type { NodeCapabilities } from './nodeCapabilities';
import type { NodeModule } from './nodeModules';
export { BOT_STRENGTH } from './botAssembly';
export const LATE_ITEM_NAMES = {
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
export const LATE_ITEM_COLORS = {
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
export const LATE_RECIPES = {
  "coolant": {
    "id": "coolant",
    "name": "Coolant",
    "inputs": {
      "water": 4,
      "iron-plate": 1
    },
    "outputs": {
      "coolant": 2
    },
    "cycleMs": 6000,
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
    "outputs": {
      "conductive-slurry": 2
    },
    "cycleMs": 8000,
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
    "outputs": {
      "hydraulic-actuator": 1
    },
    "cycleMs": 10000,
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
    "outputs": {
      "hydro-core": 1
    },
    "cycleMs": 20000,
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
    "outputs": {
      "refined-mithril": 2
    },
    "cycleMs": 12000,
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
    "outputs": {
      "shiny-core": 1
    },
    "cycleMs": 30000,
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
    "cycleMs": 36000,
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
    "outputs": {
      "advanced-actuator": 1
    },
    "cycleMs": 36000,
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
    "outputs": {
      "command-core": 1
    },
    "cycleMs": 45000,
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
    "outputs": {
      "ceramic-electrode": 1
    },
    "cycleMs": 10000,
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
    "outputs": {
      "mithril-mesh": 1
    },
    "cycleMs": 18000,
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
    "outputs": {
      "logic-substrate": 1
    },
    "cycleMs": 36000,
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
    "outputs": {
      "sealed-frame": 1
    },
    "cycleMs": 60000,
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
    "outputs": {
      "cooled-gun": 1
    },
    "cycleMs": 50000,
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
    "outputs": {
      "mithril-frame": 1
    },
    "cycleMs": 110000,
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
    "outputs": {
      "focused-gun": 1
    },
    "cycleMs": 100000,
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
    "outputs": {
      "servo-frame": 1
    },
    "cycleMs": 120000,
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
    "outputs": {
      "pulse-cannon": 1
    },
    "cycleMs": 110000,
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
    "cycleMs": 12000,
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
    "outputs": {
      "metal-residue": 3
    },
    "cycleMs": 10000,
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
    "outputs": {
      "mineral-aggregate": 2
    },
    "cycleMs": 12000,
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
    "outputs": {
      "mineral-aggregate": 3
    },
    "cycleMs": 14000,
    "unlockResearch": "precisionControl",
    "recovery": true
  },
  "recoveredbrick": {
    "id": "recoveredbrick",
    "name": "Recovered brick",
    "inputs": {
      "mineral-aggregate": 2
    },
    "outputs": {
      "brick": 1
    },
    "cycleMs": 4000,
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
    "outputs": {
      "iron-plate": 1
    },
    "cycleMs": 6000,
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
    "outputs": {
      "iron-plate": 1
    },
    "cycleMs": 10000,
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
    "outputs": {
      "coolant": 1
    },
    "cycleMs": 10000,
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
    "outputs": {
      "copper-plate": 1
    },
    "cycleMs": 10000,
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
    "outputs": {
      "brick": 1
    },
    "cycleMs": 10000,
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
    "cycleMs": 6000,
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
    "cycleMs": 6000,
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
    "cycleMs": 9000,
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
    "cycleMs": 16000,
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
    "cycleMs": 27000,
    "unlockResearch": "efficientHigherIntermediates"
  }
} satisfies Record<string,Recipe>;
export const LATE_GROUPS: Partial<Record<NodeKind,string[]>> = {
  "hydroProcessor": [
    "coolant",
    "conductive-slurry"
  ],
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
export const LATE_RESEARCH = [
  {
    "id": "lakeTools",
    "name": "Water Tools",
    "category": "Discovery",
    "description": "Draw Water from a Lake with a Pump, then use a Hydro Plant to make Coolant.",
    "unlock": "Unlocks the Pump, Hydro Plant, and Coolant recipe.",
    "costs": {},
    "trigger": {
      "id": "encounter",
      "kinds": [
        "lake"
      ],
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
    "prerequisites": [
      "automataCore"
    ]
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
    "prerequisites": [
      "automataCore",
      "basicElectricity"
    ]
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
    "prerequisites": [
      "hydrochemistry"
    ]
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
    "prerequisites": [
      "hydraulicAssembly"
    ]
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
    "prerequisites": [
      "hydraulicAssembly",
      "suppressionBot"
    ]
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
    "prerequisites": [
      "fluidRouting"
    ]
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
    "prerequisites": [
      "oreSeparation"
    ]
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
    "prerequisites": [
      "sealedRobotics",
      "oreSeparation"
    ]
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
    "prerequisites": [
      "oreSeparation"
    ]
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
    "prerequisites": [
      "precisionControl",
      "finalCoreProduction"
    ]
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
    "prerequisites": [
      "precisionControl",
      "heavyRobotics"
    ]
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
    "prerequisites": [
      "mineralRegeneration",
      "precisionControl"
    ]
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
    "prerequisites": [
      "pressureSystems",
      "precisionControl"
    ]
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
    "name": "Blueprint Workshop",
    "category": "Logistics",
    "description": "Test blueprints with automatic inputs and outputs in a separate workshop. Your factory keeps its floor space.",
    "unlock": "Unlocks the Blueprint Workshop in Build.",
    "costs": {
      "simple-core": 5,
      "basic-core": 5,
      "automata-core": 5
    },
    "prerequisites": [
      "automataCore"
    ]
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
    "prerequisites": [
      "hydraulicAssembly"
    ]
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
    "prerequisites": [
      "hydraulicAssembly"
    ]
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
    "prerequisites": [
      "basicElectricity",
      "hydraulicAssembly"
    ]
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
    "prerequisites": [
      "treePlanter",
      "powerDistribution"
    ]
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
    "prerequisites": [
      "oreSeparation",
      "researchCenter1"
    ]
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
    "prerequisites": [
      "mineralRecovery",
      "hydraulicAssembly"
    ]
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
    "prerequisites": [
      "oreSeparation",
      "fluidRouting"
    ]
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
    "prerequisites": [
      "road",
      "hydraulicAssembly"
    ]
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
    "prerequisites": [
      "hydroProcessor1",
      "precisionControl"
    ]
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
    "prerequisites": [
      "advancedAssembler1",
      "precisionControl"
    ]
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
    "prerequisites": [
      "areaExpansion1",
      "precisionControl"
    ]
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
    "prerequisites": [
      "sealedRobotics"
    ]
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
    "prerequisites": [
      "oreSeparation"
    ]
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
    "prerequisites": [
      "roadChannels1",
      "oreSeparation"
    ]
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
    "prerequisites": [
      "mineralRegeneration2"
    ],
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
    "prerequisites": [
      "autonomousLogistics"
    ],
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
    "prerequisites": [
      "autonomousLogistics"
    ],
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
    "prerequisites": [
      "autonomousLogistics"
    ],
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
    "prerequisites": [
      "autonomousLogistics"
    ],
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
    "prerequisites": [
      "precisionControl"
    ]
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
    "prerequisites": [
      "precisionControl"
    ]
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
    "prerequisites": [
      "precisionControl",
      "treePlanter"
    ]
  }
] satisfies ResearchProject[];
export const LATE_NODES = {
  "hydroProcessor": {
    "kind": "hydroProcessor",
    "name": "Hydro Plant",
    "category": "Production",
    "input": [
      "water",
      "ANY",
      "ANY"
    ],
    "output": [
      "ANY",
      "ANY"
    ],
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
    "output": [
      "ANY"
    ],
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
    "output": [
      "ANY"
    ],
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
    "input": [
      "WASTE"
    ],
    "output": [
      "WASTE"
    ],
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
    "input": [
      "FLUID"
    ],
    "output": [
      "FLUID"
    ],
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
    "input": [
      "ANY"
    ],
    "output": [
      "ANY"
    ],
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
    "input": [
      "FLUID"
    ],
    "output": [
      "FLUID"
    ],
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
    "input": [
      "POWER"
    ],
    "output": [
      "POWER"
    ],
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
    "input": [
      "ATTACK_POWER"
    ],
    "output": [
      "RESOURCE",
      "RESOURCE"
    ],
    "description": "Deliver Suppression Bots to the camp. Defeating the Golem creates an infinite mineral reserve with a star connection on each face for Extractors.",
    "accent": 7716801,
    "accentCss": "#75bfc1",
    "icon": "◆",
    "hidden": true,
    "size": "large"
  }
} satisfies Partial<Record<NodeKind,NodeDefinition>>;
export const LATE_CAPABILITIES = {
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
    "inputCapacity": 1000
  }
} satisfies Partial<Record<NodeKind,NodeCapabilities>>;
export const LATE_MODULES = {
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
} satisfies Partial<Record<NodeKind,NodeModule>>;
export const CORE_ITEMS: ItemId[] = ['simple-core','basic-core','automata-core','hydro-core','shiny-core','command-core','final-core'];
export const WASTE_ITEMS: ItemId[] = ['slag','metallic-fines','spent-flux','glassy-crust'];
