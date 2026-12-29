import { expeditionCards } from '../renderer/expeditionCenterView';
import { getNodeSize } from '../domain/nodeGeometry';
import { describe, expect, it } from 'vitest';
import { dispatchTime, newExpeditions, expeditionIntake, expeditionQuote, routes, expeditionCapacity } from '../content/expeditions';
import { normalizeLegacy } from '../persistence/legacyMigration';
import { createInitialState, GameEngine } from './engine';
import { expeditionCenter, expeditionStatus, expeditionBudget, finishSurvey, simulateExpeditions } from './expeditions';
import { inputPortAcceptsItem } from './connectionRules';
import { destinationMapCosts } from './mapExpansion';

function fixture() {
  const state = createInitialState(884937203);
  const engine = new GameEngine(state, { autosave:false });
  const game = engine.getState(), r = game.research;
  const place = () => {
    for (let x=300;x<2800;x+=300) for (let y=300;y<1800;y+=300) {
      const id=engine.placeNode('expeditionCenter',x,y);
      if (id) return id;
    }
  };
  const unlock = (...ids:string[]) => { r.completed.push(...ids); r.unlocked.push(...ids); };
  const build = () => {
    unlock('exploration');
    expect(place()).toBeTruthy();
    return expeditionCenter(game)!;
  };
  return {engine,game,r,place,unlock,build};
}

describe('Home expeditions',()=>{
  it('shows current loads, countdowns and reserved stock on the Center',()=>{
    const {engine,game,r,build,unlock}=fixture();
    const center=build();
    const cards=()=>expeditionCards(center,game);
    expect(getNodeSize(center)).toMatchObject({w:384,h:320});
    expect(cards()[0]).toMatchObject({title:'Local Survey',status:'Preview',rows:[
      {item:'wood',have:0,need:10},{item:'copper-plate',have:0,need:8},
    ]});
    unlock('expParallel');
    engine.queueExpedition('local');
    engine.queueExpedition('patrol');
    center.input={wood:60,'copper-plate':8};
    expect(cards()[0].status).toBe('15s left');
    expect(cards()[1]).toMatchObject({title:'Foot Patrol',status:'Loading',rows:[{have:50,need:60}]});
    engine.editExpedition('pause');
    expect(cards().map(c=>c.status)).toEqual(['Paused','Paused']);
    engine.editExpedition('pause');
    simulateExpeditions(game,center,dispatchTime('local'));
    expect(r.expeditions!.completed.local).toBe(1);
    engine.editExpedition('cancel');
    expect(cards()[0]).toMatchObject({title:'No trip queued',rows:[]});
    r.mapPoints=120;
    expect(cards()[0].title).toBe('All points funded');
  });
  it('switches once, preserves points and excludes the old project and destination prices',()=>{
    const {game,r,engine,build}=fixture();
    expect(engine.queueResearch('expGoblin')).toBe('unavailable');
    r.mapPoints=2;
    const center=build();
    expect(r.mapPoints).toBe(2);
    expect(engine.placeNode('expeditionCenter',1800,1800)).toBeFalsy();
    engine.deleteNodes([center.id]);
    expect(expeditionCenter(game)).toBe(center);
    expect(engine.queueResearch('mapNode')).toBe('unavailable');
    r.mapPoints=0;
    expect(destinationMapCosts(game,4,5)).toBeUndefined();
    expect(inputPortAcceptsItem(center,0,'wood')).toBe(true);
    expect(inputPortAcceptsItem(center,0,'coolant')).toBe(false);
  });
  it('protects paid map research while allowing a discarded empty quote',()=>{
    const {r,unlock,place}=fixture();
    unlock('exploration');
    r.mapNodeQuote={completion:0,costs:{'simple-core':5}};
    r.projectContributions={mapNode:{'simple-core':1}};
    expect(place()).toBeUndefined();
    r.projectContributions={};
    expect(place()).toBeTruthy();
    expect(r.mapNodeQuote).toBeUndefined();
  });
  it('reserves only the outstanding orders and keeps stock across cancellation',()=>{
    const {r,build,engine}=fixture();
    const center=build();
    expect(expeditionIntake(r,'wood')).toBe(0);
    expect(engine.queueExpedition('local')).toBe(true);
    expect(engine.queueExpedition('local')).toBe(true);
    expect(expeditionIntake(r,'wood')).toBe(22);
    expect(expeditionIntake(r,'iron-gear')).toBe(0);
    center.input.wood=12;
    engine.editExpedition('cancel',1);
    expect(expeditionIntake(r,'wood')).toBe(10);
    expect(center.input.wood).toBe(12);
    engine.editExpedition('intake');
    expect(expeditionIntake(r,'wood')).toBe(60);
  });
  it('rejects an unknown route in an imported queue',()=>{
    const {game,build,r}=fixture();
    build();
    r.expeditions!.queue.push({route:'missing',elapsed:0});
    expect(normalizeLegacy(JSON.parse(JSON.stringify(game)))).toBeNull();
  });
  it('waits for supplies, resumes across a save and charges once on completion',()=>{
    const {game,r,build,engine}=fixture();
    const center=build();
    expect(engine.queueExpedition('shiny','golem')).toBe(false);
    expect(engine.queueExpedition('local','golem')).toBe(false);
    engine.queueExpedition('local',undefined,true);
    center.input.wood=10;
    simulateExpeditions(game,center,15000);
    expect(r.expeditions!.queue[0].elapsed).toBe(0);
    center.input['copper-plate']=8;
    simulateExpeditions(game,center,7000);
    engine.editExpedition('pause');
    simulateExpeditions(game,center,10000);
    const copy=new GameEngine(normalizeLegacy(JSON.parse(JSON.stringify(game)))!,{autosave:false});
    const saved=copy.getState(),node=expeditionCenter(saved)!;
    expect(saved.research.expeditions?.queue[0].elapsed).toBe(7000);
    copy.editExpedition('pause');
    simulateExpeditions(saved,node,8000);
    expect(saved.research.mapPoints).toBe(1);
    expect(node.input.wood).toBe(0);
    expect(saved.research.expeditions?.queue[0].elapsed).toBe(0);
    expect(expeditionQuote(saved.research,'local')[0]).toEqual(['wood',12]);
  });
  it('finds genuine sites without activating or visiting them, and caps the last award',()=>{
    const {game,r,build,engine,unlock}=fixture();
    const center=build();
    unlock('shinyCore','expRecon');
    const before=Object.keys(game.sectors);
    r.mapPoints=119;
    expect(engine.queueExpedition('shiny','golem',true)).toBe(true);
    for(const [k,n] of expeditionQuote(r,'shiny'))center.input[k]=n;
    simulateExpeditions(game,center,15000);
    expect(r.mapPoints).toBe(120);
    expect(r.expeditions!.queue).toHaveLength(0);
    expect(Object.keys(r.expeditions!.reports)).toHaveLength(2);
    finishSurvey(game,'expGolem');
    expect(Object.keys(r.expeditions!.reports).length).toBeGreaterThan(2);
    expect(Object.keys(game.sectors)).toEqual(before);
    expect(engine.queueExpedition('local')).toBe(false);
  });
  it('limits repeat prices, rotates inputs and permits distinct parallel trips',()=>{
    const {game,r,build,engine,unlock}=fixture();
    const center=build();
    for(const id of Object.keys(routes))for(let i=0;i<12;i++)
      for(const [,n] of expeditionQuote(r,id,i))expect(n).toBeLessThanOrEqual(expeditionCapacity(r));
    expect(expeditionQuote(r,'basic',1)[2]).toEqual(['copper-wire',10]);
    unlock('basicCore','expParallel');
    for(const key of ['local','local','patrol'])expect(engine.queueExpedition(key)).toBe(true);
    expect(engine.queueExpedition('basic')).toBe(false);
    center.input={wood:60,'copper-plate':8};
    simulateExpeditions(game,center,5000);
    expect(r.expeditions!.queue.map(q=>q.elapsed)).toEqual([5000,0,0]);
    expect(expeditionStatus(r,center)).toContain('Foot Patrol · Needs 10 Wood');
    simulateExpeditions(game,center,10000);
    expect(r.mapPoints).toBe(1);
    expect(center.input.wood).toBe(50);
  });
  it('leaves a Final Core on its Cart when the last point is already queued, even with Repeat',()=>{
    const {engine,game,build,unlock,r}=fixture();
    const center=build();
    unlock('finalCoreProduction','road');
    const sector=engine.getSector();
    const cart=engine.placeNode('woodenChest',900,300)!;
    const source=sector.nodes.find(n=>n.id===cart)!;
    source.output={'final-core':1};
    center.input={wood:10,'copper-plate':8};
    center.constructionMs=source.constructionMs=0;
    expect(engine.connect(cart,center.id)).toBe(true);
    r.mapPoints=119;
    expect(engine.queueExpedition('local',undefined,true)).toBe(true);
    expect(engine.queueExpedition('final','landmark')).toBe(false);
    expect(expeditionIntake(r,'final-core')).toBe(0);
    for(let i=0;i<160;i++)engine.tick(100);
    expect(r.mapPoints).toBe(120);
    expect(r.expeditions!.queue).toEqual([]);
    engine.editExpedition('intake');
    for(let i=0;i<50;i++)engine.tick(100);
    expect(source.output['final-core']).toBe(1);
    expect(center.input['final-core']).toBeUndefined();
    expect(expeditionBudget(game).free).toBe(0);
  });
  it('keeps earlier awards when a later parallel route finishes first and prevents overbooking on Repeat',()=>{
    const {engine,game,build,unlock,r}=fixture();
    const c=build();
    unlock('basicCore','expParallel','expPlanning');
    r.mapPoints=118;
    engine.queueExpedition('patrol');
    engine.queueExpedition('basic','resources',true);
    c.input={wood:60,'iron-plate':8,motor:4,brick:6};
    simulateExpeditions(game,c,15000);
    expect(r.mapPoints).toBe(119);
    expect(r.expeditions!.queue.map(q=>q.route)).toEqual(['patrol']);
    expect(engine.queueExpedition('local')).toBe(false);
    engine.editExpedition('cancel');
    expect(engine.queueExpedition('local')).toBe(true);
  });
  it('reserves shared Motors for the trip already running through pause, reload and cancellation',()=>{
    const {engine,game,build,unlock,r}=fixture();
    const c=build();
    unlock('basicCore','automataCore','expParallel','expPlanning');
    engine.queueExpedition('basic');
    engine.queueExpedition('automata');
    c.input={'iron-plate':8,motor:5,'circuit-a':10,'simple-robot-frame':4};
    simulateExpeditions(game,c,5000);
    expect(expeditionStatus(r,c)).toContain('Needs 4 Motor');
    c.input.brick=6;
    engine.editExpedition('pause');
    const copy=new GameEngine(normalizeLegacy(JSON.parse(JSON.stringify(game)))!,{autosave:false});
    copy.editExpedition('pause');
    const g=copy.getState(),node=expeditionCenter(g)!;
    simulateExpeditions(g,node,5000);
    expect(g.research.expeditions!.queue.map(t=>t.elapsed)).toEqual([0,10000]);
    copy.editExpedition('cancel',1);
    simulateExpeditions(g,node,15000);
    expect(node.input.motor).toBe(1);
    expect(g.research.mapPoints).toBe(2);
  });
  it.each(['developerUnlockAllResearch','developerUnlockAllSectors'] as const)('clears a paused queue immediately on %s and restores it with Undo',command=>{
    const {engine,build}=fixture();
    const c=build();
    c.input.wood=9;
    engine.queueExpedition('local',undefined,true);
    engine.editExpedition('pause');
    engine[command]();
    expect(engine.getState().research.expeditions!.queue).toEqual([]);
    expect(expeditionCenter(engine.getState())!.input.wood).toBe(9);
    engine.undo();
    expect(engine.getState().research.expeditions).toMatchObject({paused:true,queue:[{route:'local',repeat:true}]});
    expect(expeditionCenter(engine.getState())!.input.wood).toBe(9);
  });
  it('rejects inconsistent Center and queue data in current saves',()=>{
    const {game,build,r}=fixture();
    const c=build();
    r.mapPoints=119;
    r.expeditions!.queue=[{route:'local',elapsed:123},{route:'patrol',elapsed:0}];
    const reload=()=>normalizeLegacy(JSON.parse(JSON.stringify(game)));
    expect(reload()).toBeNull();
    r.mapPoints=0;
    r.expeditions!.queue[1].route='final';
    expect(reload()).toBeNull();
    r.expeditions!.queue.pop();
    const home=game.sectors['5,5'];
    home.nodes.push({...c,id:'extra-center'});
    expect(reload()).toBeNull();
    home.nodes=home.nodes.filter(n=>n.kind!=='expeditionCenter');
    expect(reload()).toBeNull();
  });
  it('accounts for every ordered route pair, including duplicate routes, shared supplies and clipped awards',()=>{
    const {engine,game,build,unlock,r}=fixture();
    const c=build();
    unlock(...Object.values(routes).map(route=>route.gate),'expParallel','expPlanning');
    for (const first of Object.keys(routes)) for (const second of Object.keys(routes)) {
      r.expeditions=newExpeditions();
      r.mapPoints=119-routes[first].points;
      const test=first+' then '+second;
      expect(engine.queueExpedition(first,undefined,true),test).toBe(true);
      expect(engine.queueExpedition(second,undefined,true),test).toBe(true);
      expect(engine.queueExpedition('local'),test).toBe(false);
      const [a,b]=r.expeditions.queue;
      expect(expeditionBudget(game).awards.get(b),test).toBe(1);
      const supply=(id:string,rank=0)=>{
        for(const [item,q] of expeditionQuote(r,id,rank)) c.input[item]=(c.input[item]??0)+q;
      };
      c.input={};
      supply(first);
      if(first!==second)supply(second);
      simulateExpeditions(game,c,1000);
      expect([a.elapsed,b.elapsed],test).toEqual([1000,first===second?0:1000]);
      simulateExpeditions(game,c,Math.min(dispatchTime(first),dispatchTime(second))-1000);
      if(first===second)supply(second);
      if(r.expeditions.queue.length)simulateExpeditions(game,c,120000);
      expect(r.mapPoints,test).toBe(120);
      expect(r.expeditions.queue,test).toEqual([]);
      expect(Object.values(c.input).every(n=>n===0),test).toBe(true);
      expect(Object.values(r.expeditions.completed).reduce((sum,n)=>sum+n,0),test).toBe(2);
    }
  });
  it.each(['cancel','disconnect'] as const)('refunds cargo once after %s during a delivery across a reload',action=>{
    const {engine,game,build,unlock}=fixture();
    const center=build();
    unlock('road','finalCoreProduction');
    const sector=engine.getSector();
    const cart=engine.placeNode('woodenChest',900,300)!;
    const source=sector.nodes.find(n=>n.id===cart)!;
    source.output={'final-core':1};
    center.constructionMs=source.constructionMs=0;
    expect(engine.connect(cart,center.id)).toBe(true);
    engine.queueExpedition('final');
    for(let i=0;i<30&&!game.inFlightTransfers?.length;i++)engine.tick(100);
    expect(game.inFlightTransfers?.[0].item).toBe('final-core');
    const copy=new GameEngine(normalizeLegacy(JSON.parse(JSON.stringify(game)))!,{autosave:false});
    if(action==='cancel')copy.editExpedition('cancel');
    else copy.deleteConnection(copy.getSector().connections.find(link=>link.from===cart)!.id);
    for(let i=0;i<50;i++)copy.tick(100);
    expect(copy.getSector().nodes.find(n=>n.id===cart)!.output['final-core']).toBe(1);
    expect(expeditionCenter(copy.getState())!.input['final-core']??0).toBe(0);
    expect(copy.getState().inFlightTransfers).toEqual([]);
  });
  it('pays a worldwide survey through the lab while the Center runs independently',()=>{
    const {engine,game,build,unlock,r}=fixture();
    const node=build();
    unlock('basicCore','researchCenter');
    const id=engine.placeNode('researchCenter',1450,1200);
    const lab=engine.getSector().nodes.find(n=>n.id===id)!;
    expect(lab).toBeDefined();
    lab.constructionMs=0;
    node.constructionMs=0;
    lab.input={'simple-core':5,'basic-core':5};
    node.input={wood:10,'copper-plate':8};
    expect(engine.queueExpedition('local')).toBe(true);
    expect(engine.queueResearch('expGoblin')).toBe('added');
    for(let i=0;i<100;i++)engine.tick(1000);
    expect(r.completed).toContain('expGoblin');
    expect(lab.input['simple-core']).toBe(0);
    expect(r.mapPoints).toBe(1);
    expect(Object.values(game.research.expeditions!.reports).flat()).toContain('Goblin settlement');
  });
});
