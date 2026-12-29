import type { ItemId, ResearchProject, ResearchState } from '../domain/types';

type Cargo = [ItemId, number];
type Route = { name:string; gate:string; points:number; fixed:Cargo[]; rotation:Cargo[]; targets:string[] };
export const routes: Record<string,Route> = {
  local: { name:'Local Survey', gate:'exploration', points:1, fixed:[['wood',10],['copper-plate',8]], rotation:[], targets:[] },
  basic: { name:'Basic', gate:'basicCore', points:2, fixed:[['iron-plate',8],['motor',4]], rotation:[['brick',6],['copper-wire',8],['iron-gear',4]], targets:['resources'] },
  automata: { name:'Automata', gate:'automataCore', points:3, fixed:[['circuit-a',10],['simple-robot-frame',4]], rotation:[['motor',5],['brick',10],['iron-gear',6]], targets:['lake','dwarven','goblin'] },
  hydro: { name:'Hydro', gate:'hydroCore', points:4, fixed:[['ceramic-electrode',8],['hydraulic-actuator',5]], rotation:[['circuit-a',8],['motor',6],['brick',12]], targets:['landmark','lake','dwarven'] },
  shiny: { name:'Shiny', gate:'shinyCore', points:5, fixed:[['mithril-mesh',5],['sealed-frame',3]], rotation:[['circuit-a',12],['ceramic-electrode',6],['hydraulic-actuator',4]], targets:['golem','landmark'] },
  complex: { name:'Complex', gate:'complexCore', points:7, fixed:[['precision-controller',4],['advanced-actuator',4]], rotation:[['logic-substrate',4],['mythril-gear',8],['mythril-wire',8]], targets:['golem','iron','copper','stone','mythril','landmark','rapid','doubler','tri','reclaimer'] },
  final: { name:'Final', gate:'finalCoreProduction', points:10, fixed:[['final-core',1],['precision-controller',3]], rotation:[['logic-substrate',3],['advanced-actuator',3]], targets:['landmark','rapid','tri','doubler','reclaimer','unknown','iron','copper','stone','mythril','dwarven','goblin','lake','resources'] },
  patrol: { name:'Foot Patrol', gate:'exploration', points:1, fixed:[['wood',60]], rotation:[], targets:[] },
};
export const objectives:Record<string,string> = {
  resources:'Resource report',lake:'Lake',dwarven:'Dwarven settlement',goblin:'Goblin settlement',landmark:'Landmark',golem:'Golem',
  iron:'Iron Golem',copper:'Copper Golem',stone:'Stone Golem',mythril:'Mythril Golem',rapid:'Rapid machine',tri:'Tri Extractor',doubler:'Doubler',reclaimer:'Reclaimer',unknown:'Unknown Device',
};
export const supplies = new Set(Object.values(routes).flatMap(r=>[...r.fixed,...r.rotation].map(([id])=>id)));
export type Dispatch = { route:string; target?:string; repeat?:boolean; elapsed:number };
export interface ExpeditionState {
  queue:Dispatch[];
  completed:Record<string,number>;
  reports:Record<string,string[]>;
  last?:string;
  paused?:boolean;
  queuedOnly?:boolean;
}
export function validExpeditions(e: ExpeditionState) {
  const dictionary = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
  return dictionary(e) && Array.isArray(e.queue) && e.queue.length <= 6 &&
    e.queue.every(t => dictionary(t) && typeof t.route === 'string' && Object.hasOwn(routes,t.route) &&
      (t.target === undefined || routes[t.route].targets.includes(t.target)) &&
      (t.repeat === undefined || typeof t.repeat === 'boolean') &&
      Number.isFinite(t.elapsed) && t.elapsed >= 0 && t.elapsed < dispatchTime(t.route)) &&
    dictionary(e.completed) && Object.entries(e.completed).every(([id,n]) =>
      Object.hasOwn(routes,id) && Number.isSafeInteger(n) && n >= 0) &&
    dictionary(e.reports) && Object.entries(e.reports).every(([id,items]) =>
      /^-?\d+,-?\d+$/.test(id) && Array.isArray(items) && items.every(t => typeof t === 'string')) &&
    (e.last === undefined || typeof e.last === 'string') &&
    (e.paused === undefined || typeof e.paused === 'boolean') &&
    (e.queuedOnly === undefined || typeof e.queuedOnly === 'boolean');
}

export const newExpeditions = ():ExpeditionState => ({queue:[],completed:{},reports:{},queuedOnly:true});
export const expeditionCapacity = (r:ResearchState) => r.completed.includes('expStorage2') ? 160 : r.completed.includes('expStorage1') ? 100 : 60;
export const queueSize = (r:ResearchState) => r.completed.includes('expPlanning') ? 6 : 3;
export const dispatchTime = (id:string) => id==='patrol'? 120000 : 15000;
export function expeditionQuote(r:ResearchState, id:string, offset=0): Cargo[] {
  const route=routes[id];
  const n=(r.expeditions?.completed[id]??0)+offset;
  const factor=id==='patrol'?1:[1,1.2,1.5,1.9,2.4,3,3.8,5][Math.min(n,7)];
  const packing=r.completed.includes('expPacking')?.85:1;
  return [...route.fixed,...(route.rotation.length?[route.rotation[n%route.rotation.length]]:[])].map(([k,q])=>
    [k,k==='final-core'?1:Math.ceil(q*factor*packing-1e-8)]);
}
// Limit new shipments to actual orders. Existing cargo survives cancellation.
export function expeditionIntake(r:ResearchState,item:ItemId) {
  const e=r.expeditions;
  const capacity=expeditionCapacity(r);
  if (!e?.queuedOnly) return capacity;
  const offsets:Record<string,number>={};
  let requested=0;
  for(const {route} of e.queue) {
    const rank=offsets[route]??0;
    offsets[route]=rank+1;
    requested+=expeditionQuote(r,route,rank).find(([key])=>key===item)?.[1]??0;
  }
  return Math.min(capacity,requested);
}
const cores: ItemId[]=['simple-core','basic-core','automata-core','hydro-core','shiny-core','command-core','final-core'];
const gates=['','basicCore','automataCore','hydroCore','shinyCore','complexCore','finalCoreProduction'];
const upgrades:[string,string,number,string,string?][]=[
 ['expStorage1','Expedition Storage I',2,'Store 100 of each supply at Home.'],
 ['expStorage2','Expedition Storage II',4,'Store 160 of each supply at Home.','expStorage1'],
 ['expPlanning','Expedition Planning',2,'Queue six trips, including the active trip.'],
 ['expPacking','Efficient Packing',3,'Use 15% fewer supplies, rounded up. Final Cores stay whole.'],
 ['expRecon','Advanced Reconnaissance',4,'Locate a second matching site when available.'],
 ['expParallel','Parallel Expeditions',5,'Prepare two different routes at once.','expPlanning'],
 ['expGoblin','Goblin survey',1,'Locate all Goblin settlements.'],
 ['expLake','Lake survey',2,'Locate all Lakes.'],
 ['expDwarven','Dwarven survey',3,'Locate all Dwarven settlements.'],
 ['expBorders','Border survey',4,'Show all river, mountain and chasm crossings.'],
 ['expLandmark','Landmark survey',5,'Locate all Production landmarks.'],
 ['expGolem','Golem survey',6,'Locate all mineral Golems.'],
];
export const expeditionProjects: ResearchProject[]=upgrades.map(([id,name,tier,unlock,previous])=>({
 id,name,unlock,description:unlock,category:'World',prerequisite:'exploration',prerequisites:[gates[tier],...(previous?[previous]:[])],
 costs:Object.fromEntries(cores.slice(0,tier+1).map(k=>[k,5]))
}));
export const isExpeditionProject=(id:string)=>expeditionProjects.some(p=>p.id===id);
export const mapProject=(id:string)=>isExpeditionProject(id)||['road','riverBridges','mountainTunnels','chasmSpans','areaExpansion1','areaExpansion2','roadChannels1','roadChannels2','advancedRoadChannels','resourceRelocation','lakeRelocation','campRelocation','efficientLandfill'].includes(id);
