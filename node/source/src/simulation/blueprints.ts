import { FILTERABLE_ITEMS } from '../content/items';
import { getNodeCapabilities, hasNodeBehavior } from '../content/nodeCapabilities';
import { getNodeModule, isPlayerMovableNode } from '../content/nodeModules';
import { getEffectiveNodeInputFamilies, getEffectiveNodeOutputFamilies, isNodeUnlocked, NODE_DEFINITIONS } from '../content/nodes';
import { isRecipeUnlocked, RECIPES, RECIPE_GROUPS } from '../content/recipes';
import { CONNECTOR_MIRRORING_RESEARCH, isProductionMachine } from '../content/productionNodes';
import { worldRecipeAllowed } from '../content/endgame';
import { getPortAnchor } from '../domain/nodeGeometry';
import { nodesOverlap } from './collisions';
import type { GameState, MachineNode, NodeKind, SectorState } from '../domain/types';
import { NodePlacementPlanner } from './nodePlacementPlanner';
import { ConnectionPlanner } from './connectionPlanner';

export type Blueprint = NonNullable<GameState['factoryTemplates']>[number];
export const hasWorkshop = (game:GameState) => game.research.completed.includes('factoryTemplates');
export const hasBlueprints = (game:GameState) => hasWorkshop(game) || game.research.completed.includes('exploration');
export const shareLimit = 500000;

const canonicalKind = (kind:NodeKind):NodeKind =>
  kind==='chest'?'woodenChest':kind==='tree-planter'?'treePlanter':kind;

export function designKind(kind:NodeKind) {
  kind=canonicalKind(kind);
  if (!Object.hasOwn(NODE_DEFINITIONS,kind) || NODE_DEFINITIONS[kind].hidden) return false;
  const caps=getNodeCapabilities(kind);
  return isPlayerMovableNode(kind) && !caps.pairedSectorPlacement && !caps.globallyUnique &&
    !caps.worldObstacle && caps.duplicateAllowed!==false && !['storage','inventory','devSource'].includes(kind)
    && !['research','dev-source','inventory','storage','resource','tribute'].includes(caps.behavior);
}

export function captureDesign(sector:SectorState,ids:string[],name:string):Blueprint {
  const chosen=new Set(ids);
  const nodes=sector.nodes.filter(n=>chosen.has(n.id)&&!n.protected&&!n.landmark&&designKind(n.kind));
  if(!nodes.length) throw Error('Select production or routing nodes. Test equipment stays here.');
  const x=Math.min(...nodes.map(n=>n.x)),y=Math.min(...nodes.map(n=>n.y));
  const keep=new Set(nodes.map(n=>n.id));
  return {name,nodes:nodes.map(n=>({...n,x:n.x-x,y:n.y-y})),
    connections:sector.connections.filter(c=>keep.has(c.from)&&keep.has(c.to))};
}

// Only transferable settings cross the boundary. Never serialize a MachineNode or a save.
function payload(t:Blueprint) {
  const indices=new Map(t.nodes.map((n,i)=>[n.id,i]));
  return {name:t.name.trim(),parts:t.nodes.map(n=>[
    canonicalKind(n.kind),n.x,n.y,n.kind==='recycler'||n.kind==='botPlant'?'':n.recipeId??'',n.rotation??0,
    n.inputPortOrder??[],n.outputPortOrder??[],n.outputRowOffset??0,
    !!n.connectorsMirrored,n.filterItem??null,n.filterOutputPort??null,n.miningTarget??null
  ]), wires:t.connections.map(c=>[indices.get(c.from),c.fromPort??0,indices.get(c.to),c.toPort??0])};
}
function checksum(bytes:Uint8Array) {
  let h=2166136261;
  for(const b of bytes)h=Math.imul(h^b,16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
export function encodeBlueprint(t:Blueprint) {
  const bytes=new TextEncoder().encode(JSON.stringify(payload(t)));
  let binary='';
  for(const b of bytes)binary+=String.fromCharCode(b);
  const code='NODEBP1.'+btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')+'.'+checksum(bytes);
  if(code.length>shareLimit)throw Error('This layout is too large to share. Select a smaller section.');
  return code;
}
function check(ok:unknown,reason='Invalid blueprint settings.'):asserts ok {if(!ok)throw Error(reason)}
const integer=(n:unknown,max:number)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=max;
function order(value:unknown,count:number){
  check(Array.isArray(value)&&(!value.length||value.length===count&&value.every(i=>integer(i,count-1))&&new Set(value).size===count));
  return value.length?value.slice():undefined;
}

// Use the receiving world's constructors, capacities, recipes, upgrades and wire rules.
// Nothing is inserted into the active sector during validation.
function rebuild(game:GameState,data:unknown):Blueprint {
  check(data && typeof data==='object');
  const {name,parts,wires}=data as ReturnType<typeof payload>;
  check(typeof name==='string'&&name.trim()&&name.length<=40);
  check(Array.isArray(parts)&&parts.length>0&&parts.length<=500&&Array.isArray(wires)&&wires.length<=1500,'Use a layout with 1–500 nodes and up to 1,500 cables.');
  const sector:SectorState={...game.sectors[game.activeSectorId],nodes:[],connections:[]};
  const scratch={...game,sectors:{[sector.id]:sector}};
  const builder=new NodePlacementPlanner(()=>scratch,()=>sector,()=>'');
  for(const part of parts){
    check(Array.isArray(part)&&(part.length===8||part.length===12));
    const [k,x,y,r,turn,inputs,outputs,offset,mirror=false,filter=null,outlet=null,target=null]=part;
    check(typeof k==='string'&&Object.hasOwn(NODE_DEFINITIONS,k),'This design needs a node missing from this factory. Check the active mod.');
    const kind=canonicalKind(k as NodeKind);
    check(designKind(kind),'This blueprint includes a node that cannot be copied.');
    check(typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100000&&typeof y==='number'&&Number.isFinite(y)&&y>=0&&y<=100000);
    const n=builder.planNodePlacement(kind,x,y,true)?.node;
    check(n);
    n.id='bp-'+sector.nodes.length;
    const def=NODE_DEFINITIONS[kind];
    check(typeof r==='string');
    if(r){
      check(Object.hasOwn(RECIPES,r)&&RECIPE_GROUPS[kind]?.includes(r)&&!hasNodeBehavior(kind,'bot-assembly')&&kind!=='recycler','Recipe unavailable. Check the active mod or game version.');
      n.recipeId=r;n.cycleMs=RECIPES[r].cycleMs;
    }
    check(typeof turn==='number'&&[0,90,180,270].includes(turn)&&(!turn||getNodeModule(kind).controls.rotatable));
    n.rotation=turn;
    check(typeof mirror==='boolean'&&(!mirror||isProductionMachine(n)));
    if(mirror)n.connectorsMirrored=true;
    n.inputPortOrder=order(inputs,def.input.length);
    n.outputPortOrder=order(outputs,def.output.length);
    check(typeof offset==='number'&&integer(offset,Math.max(0,def.input.length-def.output.length)));
    n.outputRowOffset=offset;
    if(filter!==null){
      check(hasNodeBehavior(kind,'filter')&&FILTERABLE_ITEMS.some(i=>i===filter));
      n.filterItem=filter as MachineNode['filterItem'];
    }
    if(outlet!==null){check(hasNodeBehavior(kind,'filter')&&(outlet===0||outlet===1));n.filterOutputPort=outlet;}
    if(target!==null){
      check(hasNodeBehavior(kind,'mining-drill')&&(target==='stone'||target==='iron'||target==='copper'));
      n.miningTarget=target;
    }
    check(!sector.nodes.some(other=>nodesOverlap(other,n)),'Blueprint nodes overlap.');
    sector.nodes.push(n);
  }
  const planner=new ConnectionPlanner(()=>scratch,()=>sector);
  for(const wire of wires){
    check(Array.isArray(wire)&&wire.length===4);
    const [i,a,j,b]=wire;
    check(typeof i==='number'&&typeof j==='number'&&typeof a==='number'&&typeof b==='number'&&integer(i,parts.length-1)&&integer(j,parts.length-1));
    const source=sector.nodes[i],dest=sector.nodes[j];
    check(integer(a,getEffectiveNodeOutputFamilies(source).length-1)&&integer(b,getEffectiveNodeInputFamilies(dest,game.research.completed).length-1));
    const plan=planner.planConnection(source.id,a,dest.id,b);
    check(plan&&!plan.replaced.size,'A cable is incompatible with this factory. Check its recipes, research and mod.');
    sector.connections.push({id:'link-'+sector.connections.length,from:source.id,fromPort:a,to:dest.id,toPort:b,createdAt:0});
  }
  return {name:name.trim(),nodes:sector.nodes,connections:sector.connections};
}
export function rebuildBlueprint(game:GameState,t:Blueprint){
  check(!t.nodes.some(n=>n.landmark||n.protected||n.infiniteResource||n.guardedCampId),'World features cannot be copied.');
  return rebuild(game,payload(t));
}
export function decodeBlueprint(game:GameState,raw:string){
  check(raw.length<=shareLimit+10000,'Blueprint code is too long.');
  const code=raw.replace(/\s/g,'');
  const match=/^NODEBP1\.([\w-]+)\.([a-f0-9]{8})$/.exec(code);
  check(match&&code.length<=shareLimit,'Paste a complete NODEBP1 code.');
  let data:unknown;
  try{
    const bytes=Uint8Array.from(atob(match[1].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
    check(checksum(bytes)===match[2]);
    data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }catch{throw Error('Damaged blueprint. Copy the complete code again.')}
  return rebuild(game,data);
}
export function unavailable(game:GameState,t:Pick<Blueprint,'nodes'>) {
  const needs=new Set<string>();
  for(const n of t.nodes){
    if(!isNodeUnlocked(n.kind,game.research.unlocked))needs.add(NODE_DEFINITIONS[n.kind]?.name??n.kind);
    if(n.connectorsMirrored&&!game.research.completed.includes(CONNECTOR_MIRRORING_RESEARCH))needs.add('Connector Mirroring');
    if(n.recipeId&&(!isRecipeUnlocked(n.recipeId,game.research.completed,game.research.legacyHalfRecipesUnlocked)||!worldRecipeAllowed(n.recipeId,game)))needs.add(RECIPES[n.recipeId]?.name??n.recipeId);
  }
  return [...needs];
}
export function openSockets(game:GameState,nodes:MachineNode[],wires:Blueprint['connections']){
  const used=new Set(wires.flatMap(c=>[c.from+'-output-'+(c.fromPort??0),c.to+'-input-'+(c.toPort??0)]));
  return nodes.flatMap(n=>(['input','output'] as const).flatMap(dir=>{
    const ports=dir==='input'?getEffectiveNodeInputFamilies(n,game.research.completed):getEffectiveNodeOutputFamilies(n);
    return ports.flatMap((item,i)=>{
      if(used.has(n.id+'-'+dir+'-'+i))return [];
      const pt=getPortAnchor(n,dir,i);
      return [{x:n.x+pt.x,y:n.y+pt.y,item,dir}];
    });
  }));
}
