import { drillProgress } from '../content/miningDrill';
import {afterEach,expect,it,vi} from 'vitest';
import {getResearchProject,isResearchAvailable} from '../content/research';
import {BUILDABLE_NODES,isNodeUnlocked} from '../content/nodes';
import {designKind} from './blueprints';
import {NodePlacementPlanner} from './nodePlacementPlanner';
import {normalizeLegacy, parseSaveFile, readSlots, saveSlot, serializeSaveFile} from '../persistence/saves';
import {dispatchTime} from '../content/expeditions';
import {expeditionCenter} from './expeditions';
import {personalDesigns,savePersonal,deletePersonal} from '../persistence/blueprintLibrary';
import {captureDesign,decodeBlueprint,encodeBlueprint,hasBlueprints,hasWorkshop,openSockets,rebuildBlueprint,unavailable} from './blueprints';
import {createWorkshop,workshopClocks} from './blueprintWorkshop';
import {newWorkshopCounter,workshopEstimate,workshopReadings} from './workshopCounter';
import {getNodeDisplayDefinition,NODE_DEFINITIONS,WORKSHOP_ACCENT} from '../content/nodes';
import {createInitialState,GameEngine} from './engine';
import {example,capture,encode} from '../../previews/blueprints/model';

function campaign(workshop=true){
  const s=createInitialState(137);
  s.sectors['5,5'].nodes=[];
  const ids=['kiln','smelter','refiner','researchCenter','assembler','basicCore','exploration','automataCore','splitter','merger','joint',...(workshop?['factoryTemplates']:[])];
  s.research.completed=ids.slice();s.research.unlocked.push(...ids);
  return new GameEngine(s,{autosave:false});
}
function sample(){
  const demo=example();
  return captureDesign(demo.getSector(),demo.getSector().nodes.map(n=>n.id),'Line Ω');
}

function meter(lab:GameEngine,id:string){
  const counter=lab.getSector().nodes.find(n=>n.id===id)?.workshop;
  if(counter?.role!=='out')throw Error('Expected an Out node');
  return workshopReadings(counter,lab.getState().playTimeMs);
}

it('uses distinctive In and Out names and accents from preview through placement only in the Workshop',()=>{
  const e=campaign(),lab=createWorkshop(e.getState());
  for(const [kind,name,x] of [['devSource','In',400],['storage','Out',900]] as const){
    const preview=lab.getNodePlacementPreview(kind,x,400)!.node;
    const id=lab.placeNode(kind,x,400);
    for(const n of [preview,lab.getSector().nodes.find(n=>n.id===id)!]){
      expect(n.name).toBe(name);
      expect(getNodeDisplayDefinition(n)).toMatchObject({name,...WORKSHOP_ACCENT});
    }
    expect(getNodeDisplayDefinition(e.getNodePlacementPreview(kind,x,400)!.node)).toEqual(NODE_DEFINITIONS[kind]);
  }
  expect(Object.values(NODE_DEFINITIONS).some(d=>d.accent===WORKSHOP_ACCENT.accent)).toBe(false);
});

it('measures mixed batches per Out in running time and expires old rates without losing counts',()=>{
  const lab=createWorkshop(campaign().getState());
  const a=lab.placeNode('storage',900,400)!, b=lab.placeNode('storage',1400,400)!;
  const [first,second]=lab.getSector().nodes;
  first.input={wood:3,'simple-core':2};second.input={wood:1};
  lab.tick(1000);
  expect(first.input).toEqual({});
  expect(meter(lab,a)[0].rate).toBe('—');
  for(let i=0;i<30;i++)lab.tick(1000);
  const expected=[{item:'wood',name:'Wood',count:3,rate:'6.0'},{item:'simple-core',name:'Simple Core',count:2,rate:'4.0'}];
  expect(meter(lab,a)).toEqual(expected);
  lab.togglePause();
  for(let i=0;i<60;i++)lab.tick(1000);
  expect(meter(lab,a)).toEqual(expected);
  lab.emptyWorkshopBuffers();
  expect(meter(lab,a)).toEqual(expected);
  lab.resetWorkshopCounter(a);
  expect(meter(lab,a)).toEqual([]);
  expect(meter(lab,b)[0]).toMatchObject({count:1,rate:'2.0'});
  lab.undo();
  expect(meter(lab,a)).toEqual(expected);
  lab.togglePause();
  for(let i=0;i<30;i++)lab.tick(1000);
  expect(meter(lab,a)).toEqual(expected.map(row=>({...row,rate:'0.0'})));
});

it.each([100,200])('rejects a direct In bypass and keeps the Extractor delivering at %i ms ticks',dt=>{
  const lab=createWorkshop(campaign().getState());
  const input=lab.placeNode('devSource',400,400)!,extractor=lab.placeNode('extractor',900,400)!,out=lab.placeNode('storage',1400,400)!;
  lab.getSector().nodes[1].constructionMs=0;
  expect(lab.connect(input,extractor)).toBe(true);
  expect(lab.connect(extractor,out)).toBe(true);
  const wire=lab.getSector().connections[1];
  expect(lab.connect(input,out)).toBe(false);
  expect(lab.connectPorts(input,0,out,0,wire.id)).toBe(false);
  expect(lab.getConnectionFailure(input,0,out,0)?.detail).toContain('between In and Out');
  expect(lab.getSector().connections[1]).toBe(wire);
  for(let i=0;i<120000;i+=dt)lab.tick(dt);
  expect(lab.getState().extracted?.iron).toBe(24);
  expect(meter(lab,out)).toEqual([{item:'iron',name:'Iron',count:23,rate:'12.0'}]);
});

it('still permits a routing test and ordinary Dev Source to Storage connections',()=>{
  const e=campaign(),g=e.getState();
  g.research.completed.push('autonomousLogistics');
  g.research.unlocked.push('autonomousLogistics');
  const lab=createWorkshop(g);
  expect(e.connect(e.placeNode('devSource',400,400)!,e.placeNode('storage',900,400)!)).toBe(true);
  const a=lab.placeNode('devSource',400,400)!,j=lab.placeNode('joint',900,400)!,b=lab.placeNode('storage',1400,400)!;
  lab.getSector().nodes[1].constructionMs=0;
  expect(lab.connect(a,j)).toBe(true);
  expect(lab.connect(j,b)).toBe(true);
  for(let i=0;i<100;i++)lab.tick(100);
  expect(meter(lab,b)[0].count).toBeGreaterThan(0);
});

it('promotes active materials above three idle ones while retaining every count',()=>{
  const lab=createWorkshop(campaign().getState()),id=lab.placeNode('storage',400,400)!;
  const out=lab.getSector().nodes[0];
  out.input={wood:4,iron:2,stone:3};
  lab.tick(100);
  for(let i=0;i<59;i++)lab.tick(1000);
  out.input={charcoal:12,'simple-core':4};
  lab.tick(1000);
  expect(meter(lab,id).map(r=>[r.item,r.count,r.rate])).toEqual([
    ['charcoal',12,'12.0'],['simple-core',4,'4.0'],['wood',4,'0.0'],['iron',2,'0.0'],['stone',3,'0.0']
  ]);
});

it('labels partial minutes, including zero, and drops the estimate at exactly one minute',()=>{
  expect(workshopEstimate(newWorkshopCounter(),90000)).toBe('');
  const counter=newWorkshopCounter(5000);
  expect(workshopEstimate(counter,5000)).toBe('Estimating · 0/60 s');
  expect(workshopEstimate(counter,64999)).toBe('Estimating · 59/60 s');
  expect(workshopEstimate(counter,65000)).toBe('');
});

it('publishes the same live sample to Tools on delivery, estimate updates and expiry',()=>{
  const lab=createWorkshop(campaign().getState()),id=lab.placeNode('storage',400,400)!;
  const out=lab.getSector().nodes[0];
  let observed:ReturnType<typeof meter>=[];
  const stop=lab.subscribe(()=>{observed=meter(lab,id)});
  out.input={wood:3};
  lab.tick(100);
  expect(observed[0].count).toBe(3);
  for(let i=0;i<601;i++){
    lab.tick(100);
    expect(observed).toEqual(meter(lab,id));
  }
  expect(observed[0].rate).toBe('0.0');
  stop();
});

it('resets all wired counters together and restores all readings with one Undo',()=>{
  const lab=createWorkshop(campaign().getState());
  const a=lab.placeNode('kiln',400,400)!,b=lab.placeNode('kiln',400,900)!;
  const x=lab.placeNode('storage',900,400)!,y=lab.placeNode('storage',900,900)!;
  lab.placeNode('storage',1400,400);
  const s=lab.getSector();
  s.nodes[0].constructionMs=s.nodes[1].constructionMs=0;
  expect(lab.connect(a,x)).toBe(true);
  lab.tick(1000);
  expect(lab.connect(b,y)).toBe(true);
  s.nodes[2].input={charcoal:3};s.nodes[3].input={charcoal:5};
  s.nodes[0].output={charcoal:2};
  for(let i=0;i<20&&!lab.getState().inFlightTransfers?.length;i++)lab.tick(100);
  lab.togglePause();
  const before=[meter(lab,x),meter(lab,y)];
  const transfers=structuredClone(lab.getState().inFlightTransfers);
  expect(transfers?.length).toBeGreaterThan(0);
  const now=lab.getState().playTimeMs;
  lab.resetAllWorkshopCounters();
  expect([meter(lab,x),meter(lab,y)]).toEqual([[],[]]);
  expect(s.nodes.slice(2).map(n=>n.workshop)).toEqual([newWorkshopCounter(now),newWorkshopCounter(now),newWorkshopCounter()]);
  expect(lab.getState().inFlightTransfers).toEqual(transfers);
  expect(s.nodes[0].output.charcoal).toBe(1);
  expect(s.connections).toHaveLength(2);
  lab.undo();
  expect([meter(lab,x),meter(lab,y)]).toEqual(before);
});

it('only counts arrivals and keeps in-flight deliveries and wiring across a reset',()=>{
  const lab=createWorkshop(campaign().getState());
  const kiln=lab.placeNode('kiln',400,400)!,out=lab.placeNode('storage',900,400)!;
  const source=lab.getSector().nodes[0];
  source.constructionMs=0;
  source.output={charcoal:2};
  expect(lab.connectPorts(kiln,0,out,0)).toBe(true);
  for(let i=0;i<20&&!lab.getState().inFlightTransfers?.length;i++)lab.tick(100);
  expect(lab.getState().inFlightTransfers?.length).toBeGreaterThan(0);
  expect(meter(lab,out)).toEqual([]);
  lab.resetWorkshopCounter(out);
  for(let i=0;i<100;i++)lab.tick(100);
  expect(meter(lab,out)).toEqual([{item:'charcoal',name:'Charcoal',count:2,rate:'12.0'}]);
  lab.resetWorkshopCounter(out);
  expect(meter(lab,out)).toEqual([]);
  expect(lab.getSector().connections).toHaveLength(1);
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()});
it('restores a usable blueprint and finishes a partly dispatched survey once from a slot or file',()=>{
  const storage = new Map<string,string>();
  vi.stubGlobal('localStorage',{
    getItem:(key:string)=>storage.get(key)??null,
    setItem:(key:string,value:string)=>storage.set(key,value),
  });
  const engine=campaign(), state=engine.getState();
  engine.storeBlueprint(sample());
  expect(engine.placeNode('expeditionCenter',350,350)).toBeTruthy();
  const center=expeditionCenter(state)!;
  center.constructedAt=0;
  center.constructionMs=0;
  center.input={wood:10,'copper-plate':8};
  engine.queueExpedition('local');
  for(let i=0;i<50;i++) engine.tick(100);
  const before=state.research.mapPoints;
  expect(state.research.expeditions!.queue[0].elapsed).toBe(5000);
  saveSlot(0,state,'In transit');
  const file=serializeSaveFile(state);
  for(const slot of [readSlots()[0]!,parseSaveFile(file)]){
    const resumed=new GameEngine(createInitialState(19),{autosave:false});
    resumed.replaceState(slot.state);
    const game=resumed.getState(), r=game.research, cargo=expeditionCenter(game)!;
    expect(r.expeditions).toEqual(state.research.expeditions);
    expect(cargo.input).toEqual(center.input);
    const design=game.factoryTemplates![0];
    expect(design.name).toBe('Line Ω');
    resumed.holdBlueprint(design);
    const ids=resumed.pasteNodes({x:1600,y:1100});
    expect(ids).toHaveLength(4);
    expect(resumed.getSector().connections.filter(c=>ids.includes(c.from)&&ids.includes(c.to))).toHaveLength(3);
    for(let ms=5000;ms<dispatchTime('local')-100;ms+=100) resumed.tick(100);
    expect(r.mapPoints).toBe(before);
    resumed.tick(100);
    expect(r.mapPoints).toBe(before+1);
    expect(cargo.input).toMatchObject({wood:0,'copper-plate':0});
    for(let i=0;i<160;i++) resumed.tick(100);
    expect(r.mapPoints).toBe(before+1);
    expect(r.expeditions!.completed.local).toBe(1);
    expect(r.expeditions!.queue).toEqual([]);
  }
});
it('gates placement and workshop independently and charges 5 through Automata',()=>{
  const t=sample(),before=new GameEngine(createInitialState(19),{autosave:false});
  expect(hasBlueprints(before.getState())).toBe(false);
  expect(()=>before.storeBlueprint(t)).toThrow();
  const e=campaign(false),g=e.getState();
  expect(hasBlueprints(g)).toBe(true);
  expect(()=>createWorkshop(g)).toThrow();
  e.storeBlueprint(t);e.holdBlueprint(t);
  const project=getResearchProject('factoryTemplates')!;
  expect(project.costs).toEqual({'simple-core':5,'basic-core':5,'automata-core':5});
  expect(isResearchAvailable(project,['exploration'])).toBe(false);
  expect(isResearchAvailable(project,g.research.completed)).toBe(true);
  const id=e.placeNode('researchCenter',300,300)!;
  const center=e.getSector().nodes.find(n=>n.id===id)!;
  center.constructedAt=0;center.input={...project.costs};
  expect(e.queueResearch(project.id)).toBe('added');
  for(let i=0;i<260;i++)e.tick(100);
  expect(hasWorkshop(g)).toBe(true);
  expect(Object.values(center.input).reduce<number>((a,b)=>a+(b??0),0)).toBe(0);
});
it('keeps existing templates, earned access and parked payments across load',()=>{
  const e=campaign(),g=e.getState();
  e.updatePreferences({pauseDuringWorkshop:true});
  e.storeBlueprint(sample());
  const saved=normalizeLegacy(structuredClone(g))!;
  expect(saved.preferences.pauseDuringWorkshop).toBe(true);
  e.updatePreferences({pauseDuringWorkshop:false});
  e.undo();
  expect(e.getState().preferences.pauseDuringWorkshop).toBe(false);
  expect(hasWorkshop(saved)).toBe(true);
  expect(saved.factoryTemplates?.[0].name).toBe('Line Ω');
  const older=campaign(false).getState();
  older.research.projectContributions={factoryTemplates:{'simple-core':4,'basic-core':4,'automata-core':4}};
  const reload=new GameEngine(normalizeLegacy(structuredClone(older))!,{autosave:false});
  reload.queueResearch('factoryTemplates');
  expect(reload.getState().research.contributed['automata-core']).toBe(4);
});
it('round-trips preview codes, keeps fresh machines and exposes only external sockets',()=>{
  const demo=example(),raw=encode(capture(demo,'Design'));
  const e=campaign(false),g=e.getState();
  const t=decodeBlueprint(g,raw.replace('.','.\n'));
  expect(t.nodes).toHaveLength(4);expect(t.connections).toHaveLength(3);
  t.nodes[0].output={'copper-wire':5};t.nodes[0].progressMs=1000;
  expect(e.storeBlueprint(t)).toBe('Design');expect(e.storeBlueprint(t)).toBe('Design (2)');
  e.holdBlueprint(t);
  expect(e.pasteNodes({x:5,y:5})).toEqual([]);
  expect(e.pasteNodes({x:1600,y:1100})).toHaveLength(4);
  expect(e.pasteNodes({x:1600,y:1100})).toEqual([]);
  const s=e.getSector();
  expect(s.nodes[0].output).toEqual({});expect(s.nodes[0].progressMs).toBe(0);
  expect(openSockets(g,s.nodes,s.connections)).toHaveLength(4);
  e.undo();expect(e.getSector().nodes).toHaveLength(0);
});
it('keeps locked designs for later and rejects unsafe graphs without touching the world',()=>{
  const t=sample(),e=campaign(false),g=e.getState();
  g.research.completed=g.research.completed.filter(id=>id!=='automataCore');
  expect(unavailable(g,t)).toContain('Automata Core');
  e.storeBlueprint(t);expect(()=>e.holdBlueprint(t)).toThrow();
  const code=encodeBlueprint(t);
  expect(()=>decodeBlueprint(g,code.slice(0,-1)+'?')).toThrow();
  for(const kind of ['devSource','storage','inventory','road','forest','researchCenter'] as const){
    const copy=structuredClone(t);copy.nodes[0].kind=kind;
    expect(()=>decodeBlueprint(g,encodeBlueprint(copy))).toThrow();
  }
  t.connections[0].fromPort=42;
  expect(()=>rebuildBlueprint(g,t)).toThrow();
  expect(e.getSector().nodes).toHaveLength(0);
});
it('runs a separate field, drains outputs and prevents test production or discoveries from leaving it',()=>{
  const e=campaign(),g=e.getState();
  const baseline=structuredClone(g);
  const lab=createWorkshop(g);
  expect(lab.getState().research.unlocked).toEqual(g.research.unlocked);
  expect(lab.getState().research.repeatableCompletions).toEqual(g.research.repeatableCompletions);
  const a=lab.placeNode('devSource',400,400)!,b=lab.placeNode('refiner',900,400)!,c=lab.placeNode('storage',1400,400)!;
  expect(lab.setRecipe(b,'simple-core')).toBe(true);
  expect(lab.connectPorts(a,0,b,0)).toBe(true);expect(lab.connectPorts(b,0,c,0)).toBe(true);
  for(const n of lab.getSector().nodes)n.constructionMs=0;
  for(let i=0;i<450;i++)lab.tick(100);
  expect(lab.getState().produced?.['simple-core']).toBeGreaterThan(4);
  expect(lab.getState().globalPool).toEqual({});
  expect(lab.placeNode('storage',1900,400)).toBeTruthy();
  expect(e.placeNode('storage',1900,400)).toBeUndefined();
  lab.emptyWorkshopBuffers();
  expect(lab.getState().inFlightTransfers).toEqual([]);
  expect(lab.getSector().connections).toHaveLength(2);
  expect(lab.getSector().nodes.find(n=>n.id===b)).toMatchObject({recipeId:'simple-core',input:{},output:{},progressMs:0});
  expect(captureDesign(lab.getSector(),[a,b,c],'Only refiner').nodes).toHaveLength(1);
  expect(g).toEqual(baseline);
  expect(createWorkshop(g,sample()).getSector().nodes).toHaveLength(4);
});
it('rechecks a held blueprint after Undo removes its unlock and clears it across world replacement',()=>{
  const e=campaign(),g=e.getState(),plan=sample();
  g.research.completed=g.research.completed.filter(id=>id!=='automataCore');
  e.storeBlueprint(plan);
  g.research.completed.push('automataCore');
  e.holdBlueprint(plan);
  e.undo();
  expect(e.getPastePreview({x:1600,y:1100})?.valid).toBe(false);
  expect(e.pasteNodes({x:1600,y:1100})).toEqual([]);
  e.replaceState(createInitialState(123));
  expect(e.hasCopiedNodes()).toBe(false);
  expect(e.holdingBlueprint()).toBe(false);
});
it('keeps the Center and its supplies out of saved, shared and tested layouts',()=>{
  const e=campaign(),game=e.getState();
  const center=e.placeNode('expeditionCenter',350,400)!;
  const kiln=e.placeNode('kiln',1000,400)!;
  expect(center).toBeTruthy();
  e.getSector().nodes.find(n=>n.id===center)!.input={wood:10,'copper-plate':8};
  e.queueExpedition('local');
  const t=captureDesign(e.getSector(),[center,kiln],'Kiln');
  expect(t.nodes.map(n=>n.kind)).toEqual(['kiln']);
  expect(()=>captureDesign(e.getSector(),[center],'Center')).toThrow();
  expect(e.copyNodes([center])).toBe(false);
  expect(e.duplicateNodes([center])).toEqual([]);
  const lab=createWorkshop(game,decodeBlueprint(game,encodeBlueprint(t)));
  expect(lab.getSector().nodes.map(n=>n.kind)).toEqual(['kiln']);
  expect(lab.placeNode('expeditionCenter',350,400)).toBeUndefined();
  expect(lab.queueExpedition('local')).toBe(false);
  expect(lab.getState().research.expeditions).toBeUndefined();
  const baseline=structuredClone(game);
  for(let i=0;i<20;i++)lab.tick(1000);
  expect(game).toEqual(baseline);
});
it('keeps completed Workshop Drills, settings and internal wiring through reset, sharing and placement',()=>{
  const e=campaign(),game=e.getState();
  game.research.completed.push('miningDrill','road');
  game.research.unlocked.push('miningDrill','road');
  const lab=createWorkshop(game),s=lab.getSector();
  const source=lab.placeNode('devSource',350,400)!;
  const drill=lab.placeNode('miningDrill',1250,400)!;
  expect(lab.setMiningTarget(drill,'copper')).toBe(true);
  expect(lab.connect(source,drill)).toBe(true);
  for(const n of s.nodes)n.constructionMs=0;
  for(let i=0;i<350;i++)lab.tick(100);
  const machine=s.nodes.find(n=>n.id===drill)!;
  expect(machine).toMatchObject({kind:'miningDrill',miningProgress:20,miningTarget:'copper'});
  expect(drillProgress(machine)).toBe(1);
  expect(machine.input.motor??0).toBe(0);
  lab.deleteConnection(s.connections[0].id);
  const cart=lab.placeNode('woodenChest',800,400)!;
  expect(lab.connect(cart,drill)).toBe(true);
  const t=decodeBlueprint(game,encodeBlueprint(captureDesign(s,[source,cart,drill],'Copper')));
  expect(t.connections).toHaveLength(1);
  expect(t.nodes).toHaveLength(2);
  lab.emptyWorkshopBuffers();
  expect(drillProgress(machine)).toBe(0);
  expect(machine.miningProgress??0).toBe(0);
  expect(lab.setMiningTarget(drill,'iron')).toBe(true);
  e.holdBlueprint(t);
  expect(e.pasteNodes({x:1200,y:600})).toHaveLength(2);
  const placed=e.getSector().nodes.find(n=>n.kind==='miningDrill')!;
  expect(placed).toMatchObject({input:{},miningTarget:'copper',miningProgress:0});
  const supply=e.getSector().nodes.find(n=>n.kind==='woodenChest')!;
  supply.output.motor=12;
  supply.constructionMs=placed.constructionMs=0;
  placed.miningProgress=11;
  expect(drillProgress(placed)).toBe(.55);
  for(let i=0;i<240;i++)e.tick(100);
  expect(supply.output.motor).toBe(3);
  expect(e.getSector().connections).toHaveLength(0);
  expect(placed.resourceRemaining).toBe(1000);
  expect(placed.kind).toBe('copper');
});

it('accepts Forest Growth at a test inlet only, even after Undo',()=>{
  const e=campaign(),game=e.getState();
  game.research.completed.push('treePlanter','autonomousLogistics');
  game.research.unlocked.push('treePlanter','autonomousLogistics');
  const lab=createWorkshop(game);
  for(const engine of [e,lab]){
    const a=engine.placeNode('treePlanter',400,400)!,b=engine.placeNode('storage',1000,400)!;
    expect(engine.connectPorts(a,0,b,0)).toBe(engine===lab);
    if(engine===lab){
      engine.undo();
      expect(engine.connectPorts(a,0,b,0)).toBe(true);
    }
  }
});
it.each([[false,false],[true,false],[false,true],[true,true]])('preserves pause preference %s and prior pause %s', (stop,paused)=>{
  vi.useFakeTimers();
  const e=campaign(),g=e.getState();g.paused=paused;
  const lab=createWorkshop(g);
  const close=workshopClocks(e,lab,stop);
  vi.advanceTimersByTime(2000);
  expect(g.playTimeMs).toBe(stop||paused?0:2000);
  expect(lab.getState().playTimeMs).toBe(2000);
  close();vi.advanceTimersByTime(1000);
  expect(lab.getState().playTimeMs).toBe(2000);expect(g.paused).toBe(paused);
});
it('keeps independent copies and does not overwrite an unreadable library',()=>{
  let data='[]';
  vi.stubGlobal('localStorage',{getItem:()=>data,setItem:(_:string,value:string)=>{data=value}});
  const e=campaign(),g=e.getState();
  const t=sample();savePersonal(t);savePersonal(t);
  expect(personalDesigns(g).items).toHaveLength(2);
  deletePersonal(personalDesigns(g).items[0].entry);
  expect(personalDesigns(g).items).toHaveLength(1);
  data='garbled';expect(()=>savePersonal(t)).toThrow();expect(data).toBe('garbled');
  data='[]';vi.stubGlobal('localStorage',{getItem:()=>data,setItem:()=>{throw Error('Storage full')}});
  expect(()=>savePersonal(t)).toThrow('Storage full');expect(data).toBe('[]');
});

it('round-trips the build catalog, routing choices and socket order in another world',()=>{
  const e=campaign(),g=e.getState(),s=e.getSector();
  const planner=new NodePlacementPlanner(()=>g,()=>s,()=>'');
  const all=BUILDABLE_NODES.map(n=>n.unlockResearch??'');
  const kinds=BUILDABLE_NODES.filter(n=>designKind(n.kind)&&isNodeUnlocked(n.kind,all)).map(n=>n.kind);
  for(const [i,kind] of kinds.entries()){
    const n=planner.planNodePlacement(kind,500*i,0,true)!.node;
    n.id=kind;
    s.nodes.push(n);
  }
  expect(kinds).toEqual(expect.arrayContaining(['filter','assembler','kiln','miningDrill','woodenChest','splitter']));
  const filter=s.nodes.find(n=>n.kind==='filter')!;
  filter.filterItem='iron';filter.filterOutputPort=1;
  e.cycleNodeInputOrder('assembler');
  e.cycleNodeOutputPosition('assembler');
  const t=captureDesign(s,kinds,'Reusable line');
  const world=createInitialState(231);
  const loaded=decodeBlueprint(world,encodeBlueprint(t));
  expect(loaded.nodes.map(n=>n.kind)).toEqual(kinds);
  expect(loaded.nodes.find(n=>n.kind==='filter')).toMatchObject({filterItem:'iron',filterOutputPort:1});
  const assembler=loaded.nodes.find(n=>n.kind==='assembler')!;
  expect(assembler.inputPortOrder).toBeDefined();
  expect(assembler.outputRowOffset).toBe(1);
  expect(encodeBlueprint(loaded)).toBe(encodeBlueprint(t));
});
