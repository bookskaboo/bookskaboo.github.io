import { GameEngine, createInitialState } from '../../src/simulation/engine';
import type { MachineNode, NodeKind } from '../../src/domain/types';
import { getEffectiveNodeInputFamilies, getEffectiveNodeOutputFamilies, NODE_DEFINITIONS } from '../../src/content/nodes';
import { getNodeSize, getPortAnchor } from '../../src/domain/nodeGeometry';
import { RECIPES } from '../../src/content/recipes';

export const catalog: Partial<Record<NodeKind,string[]>> = {
  extractor: [], kiln: ['charcoal'], smelter: ['smelt-copper','smelt-iron'],
  refiner: ['copper-wire','iron-wire','copper-gear','iron-gear','brick','simple-core'],
  assembler: ['circuit-a','basic-core','automata-core'], splitter: [], merger: [], joint: []
};
export const testNames: Partial<Record<NodeKind,string>> = {devSource:'Test input',storage:'Test output'};
export const nameOf = (kind:NodeKind)=>testNames[kind] ?? NODE_DEFINITIONS[kind].name;
export const recipeName = (r:string)=>RECIPES[r].name;
export function factory(empty=true) {
  const initial = createInitialState(37);
  const engine = new GameEngine(initial,{autosave:false});
  const state=engine.getState(), sector=engine.getSector();
  state.paused=false;
  state.preferences.showGrid=true;
  // Each workshop sink is backed by an independent Storage inlet.
  if(empty)state.research.repeatableCompletions={...state.research.repeatableCompletions,storagePlacementCapacity:79};
  const unlocks=['kiln','smelter','refiner','assembler','splitter','merger','joint','basicCore','automataCore','exploration','factoryTemplates','autonomousLogistics'];
  for(const list of [state.research.completed,state.research.unlocked]) for(const id of unlocks) if(!list.includes(id)) list.push(id);
  if(empty) { sector.nodes=[]; sector.connections=[]; }
  return engine;
}

export function addNode(e:GameEngine,kind:NodeKind,x:number,y:number,recipe?:string){
  const id=e.placeNode(kind,x,y);
  if(!id) throw Error(e.getNodePlacementError(kind,x,y)||'Choose a clear spot.');
  const node=e.getSector().nodes.find(n=>n.id===id)!;
  if(testNames[kind])node.name=nameOf(kind);
  if(recipe && !e.setRecipe(id,recipe))throw Error('Recipe unavailable.');
  return node;
}

export function example(){
  const e=factory();
  const node=(kind:NodeKind,x:number,y:number,r?:string)=>addNode(e,kind,x,y,r);
  const copper=node('devSource',920,890), iron=node('devSource',1360,1210), stone=node('devSource',1360,1530);
  const wire=node('refiner',1360,890,'copper-wire'), circuit=node('assembler',1800,1050,'circuit-a');
  const brick=node('refiner',1800,1530,'brick'), core=node('assembler',2240,1210,'automata-core'), sink=node('storage',2680,1210);
  function link(a:MachineNode,b:MachineNode,port=0){
    if(!e.connectPorts(a.id,0,b.id,port))throw Error(e.getConnectionFailure(a.id,0,b.id,port)?.detail||'Check sample wiring');
  }
  link(copper,wire);link(wire,circuit);link(iron,circuit,1);link(stone,brick);link(circuit,core);link(brick,core,1);link(core,sink);
  for(const n of e.getSector().nodes)n.constructionMs=0;
  return e;
}

// The isolated test output uses Storage's normal delivery path and discards the received goods.
export function drain(e:GameEngine){
  e.getState().globalPool={};
  for(const n of e.getSector().nodes)if(n.kind==='storage'){n.input={};n.output={};}
}

type Part = [NodeKind,number,number,string,number,number[],number[],number];
type Wire = [number,number,number,number];
export type Plan = {name:string;parts:Part[];wires:Wire[]};
export function capture(e:GameEngine,title:string,selected:string[]=[]):Plan{
  const nodes=e.getSector().nodes.filter(n=>catalog[n.kind] && (!selected.length||selected.includes(n.id)));
  if(!nodes.length)throw Error('Select production or routing nodes. Test equipment stays here.');
  const x=Math.min(...nodes.map(n=>n.x)), y=Math.min(...nodes.map(n=>n.y));
  const ids=nodes.map(n=>n.id);
  return {name:title.trim(),parts:nodes.map(n=>[n.kind,Math.round(n.x-x),Math.round(n.y-y),n.recipeId??'',n.rotation,n.inputPortOrder??[],n.outputPortOrder??[],n.outputRowOffset??0]),
    wires:e.getSector().connections.filter(c=>ids.includes(c.from)&&ids.includes(c.to)).map(c=>[ids.indexOf(c.from),c.fromPort??0,ids.indexOf(c.to),c.toPort??0])};
}
const check=(ok:unknown)=>{if(!ok)throw Error('Invalid or unsupported blueprint for this test factory.')};
const integer=(n:number,max:number)=>Number.isInteger(n)&&n>=0&&n<=max;
const order=(a:number[],n:number)=>Array.isArray(a)&&(!a.length||a.length===n&&a.every(i=>integer(i,n-1))&&new Set(a).size===n);

// Reconstruct in a disposable engine. Imported data never supplies live machine state.
export function prepare(p:Plan){
  check(p && typeof p.name==='string' && p.name.trim() && p.name.length<=40 && Array.isArray(p.parts)&&p.parts.length&&p.parts.length<=80 && Array.isArray(p.wires)&&p.wires.length<=160);
  const e=factory();
  const left=getMargin(p,'x'),top=getMargin(p,'y');
  const nodes=p.parts.map(part=>{
    check(Array.isArray(part)&&part.length===8);
    const [kind,x,y,r,turn,inputs,outputs,offset]=part;
    check(typeof kind==='string'&&Object.hasOwn(catalog,kind)&&integer(x,3599)&&integer(y,2399)&&integer(turn,3)&&typeof r==='string'&&(!r||catalog[kind]?.includes(r)));
    const def=NODE_DEFINITIONS[kind];
    check(order(inputs,def.input.length)&&order(outputs,def.output.length)&&integer(offset,Math.max(0,def.input.length-def.output.length)));
    const n=addNode(e,kind,x+left,y+top,r||undefined);
    n.rotation=turn;
    if(inputs.length)n.inputPortOrder=inputs;
    if(outputs.length)n.outputPortOrder=outputs;
    n.outputRowOffset=offset;
    return n;
  });
  for(const link of p.wires){
    check(Array.isArray(link)&&link.length===4);
    const [i,a,j,b]=link;
    check(integer(i,nodes.length-1)&&integer(j,nodes.length-1)&&integer(a,3)&&integer(b,3)&&
      e.connectPorts(nodes[i].id,a,nodes[j].id,b));
  }
  check(e.getSector().connections.length===p.wires.length);
  check(e.saveFactoryTemplate(p.name,nodes.map(n=>n.id)));
  const t=e.getState().factoryTemplates![0];
  check(t.nodes.length===p.parts.length);
  return t;
}
function getMargin(p:Plan,axis:'x'|'y'){
  const index=axis==='x'?1:2;
  return ((index===1?3600:2400)-Math.max(...p.parts.map(n=>n[index])))/2;
}
export function stage(e:GameEngine,p:Plan){
  const template=prepare(p);
  e.getState().factoryTemplates=[template];
  return {dx:getMargin(p,'x')-1800,dy:getMargin(p,'y')-1200};
}
export function openPorts(e:GameEngine,ids:string[]){
  const s=e.getSector();
  return s.nodes.filter(n=>ids.includes(n.id)).flatMap(n=> (['input','output'] as const).flatMap(dir=>{
    const ports=dir==='input'?getEffectiveNodeInputFamilies(n,e.getState().research.completed):getEffectiveNodeOutputFamilies(n);
    return ports.flatMap((_,i)=>{
      if(s.connections.some(c=>dir==='input'?c.to===n.id&&(c.toPort??0)===i:c.from===n.id&&(c.fromPort??0)===i))return [];
      const pt=getPortAnchor(n,dir,i);
      return [{x:n.x+pt.x,y:n.y+pt.y}];
    });
  }));
}
export function bounds(nodes:MachineNode[]){
  const edge=(d:'x'|'y',sign:number)=>nodes.map(n=>n[d]+sign*getNodeSize(n)[d==='x'?'w':'h']/2);
  return nodes.length?{left:Math.min(...edge('x',-1)),right:Math.max(...edge('x',1)),top:Math.min(...edge('y',-1)),bottom:Math.max(...edge('y',1))}:{left:600,right:3000,top:500,bottom:1900};
}
function checksum(bytes:Uint8Array){
  let hash=2166136261;
  for(const b of bytes) hash=Math.imul(hash^b,16777619);
  return (hash>>>0).toString(16).padStart(8,'0');
}
export function encode(p:Plan){
  const bytes=new TextEncoder().encode(JSON.stringify(p));
  let raw='';for(const b of bytes)raw+=String.fromCharCode(b);
  return 'NODEBP1.'+btoa(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')+'.'+checksum(bytes);
}
export function decode(code:string):Plan{
  if(code.length>64000)throw Error('Code is too long.');
  const m=/^NODEBP1\.([\w-]+)\.([\da-f]{8})$/.exec(code.replace(/\s/g,''));
  if(!m)throw Error('Paste a complete NODEBP1 code.');
  const bytes=Uint8Array.from(atob(m[1].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  if(checksum(bytes)!==m[2])throw Error('Damaged blueprint. Copy the entire code again.');
  const plan:Plan=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  prepare(plan);
  return {name:plan.name,parts:plan.parts,wires:plan.wires};
}
