import type { GameState,ItemId,MachineNode,ResearchState } from '../domain/types';
import { type Dispatch,routes,objectives,expeditionQuote,queueSize,dispatchTime } from '../content/expeditions';
import { remainingMapNodePurchases } from '../content/research';
import { isWorldGridCell, mapNodePosition, worldGridSize } from '../domain/worldGrid';
import { landmarkName } from '../content/landmarks';
import { ITEM_NAMES } from '../content/items';
import { expeditionLayout,sectorForState } from './worldGeneration';

export const expeditionCenter=(game:GameState)=>game.sectors['5,5']?.nodes.find(n=>n.kind==='expeditionCenter');
const surveys: Record<string,string>={expGoblin:'goblin',expLake:'lake',expDwarven:'dwarven',expLandmark:'landmark',expGolem:'golem'};
const position=(id:string)=>mapNodePosition(...id.split(',').map(Number) as [number,number]);
function recordSites(game:GameState, target:string, all=false) {
  const e=game.research.expeditions!;
  const sites=new Map<string,string>();
  const layout=expeditionLayout(game);
  if(target==='resources'){
    for(const s of Object.values(game.sectors)) if(s.unlocked) for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const x=s.x+dx,y=s.y+dy,id=x+','+y;
      if(!isWorldGridCell(x,y,worldGridSize(game))||game.sectors[id]?.visited||e.reports[id]||sites.has(id))continue;
      const report=sectorForState(game,x,y).nodes.filter(n=>n.resourceItem&&!n.guardedCampId&&n.resourceRemaining)
        .map(n=>n.resourceRemaining+' '+ITEM_NAMES[n.resourceItem!]).join(', ');
      if(report)sites.set(id,report);
    }
  } else if(['lake','goblin','dwarven'].includes(target)){
    for(const id of target==='lake'?layout.lakes:target==='goblin'?layout.camps:layout.lizards)sites.set(id,objectives[target]);
  } else {
    for(const [id,k] of layout.golems)if(target==='golem'||target===k)sites.set(id,objectives[k]);
    for(const {sector,nodeId} of game.landmarkLayout??[]){
      const n=sector.nodes.find(n=>n.id===nodeId);
      if(n?.landmark&&(target==='landmark'||n.landmark===target))sites.set(sector.id,landmarkName(n));
    }
  }
  const found:string[]=[];
  const frontier=Object.values(game.sectors).filter(s=>s.unlocked);
  const distance=(id:string)=>{const [x,y]=id.split(',').map(Number);return Math.min(...frontier.map(s=>Math.abs(s.x-x)+Math.abs(s.y-y)))};
  for(const [id,label] of [...sites].sort(([a],[b])=>distance(a)-distance(b)||a.localeCompare(b))){
    if(game.sectors[id]?.visited||e.reports[id]?.includes(label))continue;
    (e.reports[id]??=[]).push(label);
    found.push(position(id)+' · '+label);
    if(!all&&found.length>=(game.research.completed.includes('expRecon')?2:1))break;
  }
  return found;
}

export function finishSurvey(game:GameState,id:string){
  if(game.research.expeditions&&surveys[id])recordSites(game,surveys[id],true);
}

// Reserve the last, possibly partial award in queue order even if a faster trip finishes first.
export function expeditionBudget(game: GameState) {
  let free = remainingMapNodePurchases(game);
  const awards = new Map<Dispatch, number>();
  for (const trip of game.research.expeditions?.queue ?? []) {
    if (!free) break;
    const points = Math.min(free, routes[trip.route].points);
    awards.set(trip, points);
    free -= points;
  }
  return { free, awards };
}

export function startDispatch(game:GameState,id:string,target?:string,repeat=false){
  const r=game.research,e=r.expeditions,route=routes[id];
  if(!e||!Object.hasOwn(routes,id)||!r.completed.includes(route.gate)||!expeditionCenter(game)||!expeditionBudget(game).free||
     e.queue.length>=queueSize(r)||(target!==undefined&&!route.targets.includes(target)))return false;
  e.queue.push({route:id,target:target??route.targets[0],repeat,elapsed:0});
  return true;
}

export function activeTrips(r:ResearchState){
  const q=r.expeditions?.queue??[];
  const active=q.slice(0,1);
  const other=q.find(trip=>trip.route!==q[0].route);
  if(other&&r.completed.includes('expParallel'))active.push(other);
  return active;
}
// Existing preparations keep their supplies. An incomplete order never holds
// partial stock, so a fully stocked second route can still start.
export function expeditionOrders(r: ResearchState, center: MachineNode) {
  const available = {...center.input};
  const orders = activeTrips(r).map(trip => ({
    trip, bill: expeditionQuote(r, trip.route), missing: [] as [ItemId, number][],
  }));
  const priority = [...orders].sort((a,b) => Number(b.trip.elapsed > 0) - Number(a.trip.elapsed > 0));
  const waiting: typeof orders = [];
  for (const order of priority) {
    if (order.bill.some(([item,count]) => (available[item] ?? 0) < count)) {
      waiting.push(order);
      continue;
    }
    for (const [item,count] of order.bill) available[item]! -= count;
  }
  // A later ready order can claim stock the earlier incomplete order also needs.
  for (const order of waiting) {
    for (const [item,count] of order.bill) {
      const short = count - (available[item] ?? 0);
      if (short > 0) order.missing.push([item,short]);
    }
  }
  return orders;
}

export function expeditionStatus(r: ResearchState, center: MachineNode) {
  const e = r.expeditions;
  if (e?.paused) return 'Dispatch paused';
  if (!e?.queue.length) return 'No trip queued';
  return expeditionOrders(r,center).map(({trip,missing:shortages}) => {
    const missing = shortages.map(([item,count]) => count + ' ' + ITEM_NAMES[item]);
    const seconds = Math.ceil((dispatchTime(trip.route) - trip.elapsed) / 1000);
    return routes[trip.route].name + ' · ' + (missing.length ? 'Needs ' + missing.join(', ') : seconds + 's left');
  }).join(' / ');
}

export function simulateExpeditions(game:GameState,node:MachineNode,dt:number){
  const r=game.research,e=r.expeditions;
  if(!e||e.paused||!e.queue.length)return;
  const {awards} = expeditionBudget(game);
  if (e.queue.length > awards.size) e.queue.length = awards.size;
  for(const {trip,bill,missing} of expeditionOrders(r,node)){
    if(missing.length)continue;
    trip.elapsed+=dt;
    if(trip.elapsed<dispatchTime(trip.route))continue;
    for(const [k,n] of bill)node.input[k]! -= n;
    const route=routes[trip.route],points=awards.get(trip)!;
    r.mapPoints+=points;
    e.completed[trip.route]=(e.completed[trip.route]??0)+1;
    const results=trip.target?recordSites(game,trip.target):[];
    e.last=route.name+' · +'+points+' Map Point'+(points===1?'':'s')+(results.length?' · '+results.join(' · '):trip.target?' · No new matching site':'');
    e.queue.splice(e.queue.indexOf(trip),1);
    if(trip.repeat && expeditionBudget(game).free)e.queue.push({...trip,elapsed:0});
  }
}
