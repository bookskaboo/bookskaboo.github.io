import {modRule} from '../mods/modRules';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {getNodeModule} from '../content/nodeModules';
import {BUILDABLE_NODES, getBuildNodeDefinition, isNodeUnlocked, workshopTool, WORKSHOP_ACCENT} from '../content/nodes';
import {workshopEstimate,workshopReadings} from '../simulation/workshopCounter';
import {isProductionMachine} from '../content/productionNodes';
import {getNodeSize} from '../domain/nodeGeometry';
import type {CameraState,NodeKind,WorkshopCounter} from '../domain/types';
import {PixiPlayfield} from '../renderer/PixiPlayfield';
import {captureDesign,designKind,type Blueprint} from '../simulation/blueprints';
import {createWorkshop,workshopClocks} from '../simulation/blueprintWorkshop';
import {getWorldFieldSize} from '../simulation/worldGeneration';
import type {GameEngine} from '../simulation/engine';
import {BlueprintLibrary,SocketRings} from './BlueprintLibrary';
import {FilterPicker} from './FilterPicker';
import {BotPlantInspector} from './BotPlantPanel';
import {NodeRecipePicker} from './NodeRecipePicker';
import {NodeIcon} from './NodeIcon';
import {UiTooltipLayer} from './components/UiTooltipLayer';
import {PanelHeader} from './PanelHeader';
import {Dialog} from './components/Dialog';
import {AutosaveWarning} from './components/AutosaveWarning';
import '../styles/workshop.css';

interface Props{ campaign:GameEngine;initial:GameEngine;onExit(paste:boolean):void }
export function BlueprintWorkshop({campaign,initial,onExit}:Props){
  const lab=initial;
  const [selected,select]=useState<string[]>([]),[marked,mark]=useState<string[]>([]);
  const [cable,setCable]=useState<string>(),[placing,place]=useState<NodeKind>(),[paste,setPaste]=useState(false);
  const [focus,setFocus]=useState<{camera:CameraState;nonce:number}>();
  const [revision,refresh]=useState(0),[message,say]=useState('');
  const [library,show]=useState<Blueprint|true>(),[config,configure]=useState<string>();
  const [confirm,ask]=useState<'clear'|'exit'|Blueprint>();
  const [tray,expand]=useState(()=>innerWidth>800),[skip,setSkip]=useState(false);
  const viewport=useRef<HTMLDivElement>(null),field=useRef<HTMLElement>(null);
  const main=campaign.getState(),pause=!!main.preferences.pauseDuringWorkshop;
  const game=lab.getState(),s=lab.getSector(),node=s.nodes.find(n=>n.id===config);
  const chosen=s.nodes.find(n=>selected.length===1&&n.id===selected[0]);
  const counter=chosen?.workshop?.role==='out'?chosen.workshop:undefined;
  const readings=counter&&workshopReadings(counter,game.playTimeMs);
  const estimate=counter&&workshopEstimate(counter,game.playTimeMs);
  const canReset=(c:WorkshopCounter)=>c.startedAtMs!==undefined&&(c.startedAtMs<game.playTimeMs||c.recent.length>0);
  const canResetAll=s.nodes.some(n=>n.workshop?.role==='out'&&canReset(n.workshop));
  const toolPane=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    if(tray && selected.length && toolPane.current) toolPane.current.scrollTop=0;
  },[selected,tray]);
  const saveSelection=s.nodes.some(n=>selected.includes(n.id)&&designKind(n.kind));
  const redraw=()=>refresh(i=>i+1);
  const cancel=()=>{place(undefined);setPaste(false);say('')};
  const reset=()=>{cancel();select([]);mark([]);setCable(undefined);configure(undefined)};
  const fit=()=>{
    const rect=field.current!.getBoundingClientRect(),world=getWorldFieldSize(lab.getState());
    const nodes=lab.getSector().nodes;
    const ext=(axis:'x'|'y',sign:number)=>nodes.map(n=>n[axis]+sign*getNodeSize(n)[axis==='x'?'w':'h']/2);
    const left=nodes.length?Math.min(...ext('x',-1)):world.width/2;
    const right=nodes.length?Math.max(...ext('x',1)):world.width/2;
    const top=nodes.length?Math.min(...ext('y',-1)):world.height/2;
    const bottom=nodes.length?Math.max(...ext('y',1)):world.height/2;
    const zoom=nodes.length
      ? Math.max(.15,Math.min(.9,(rect.width-50)/(right-left+180),Math.max(100,rect.height-120)/(bottom-top+180)))
      : Math.max(.55,Math.min(.8,rect.width/1100));
    const camera={zoom,x:rect.width/2-(right+left)*zoom/2,y:rect.top+rect.height/2+20-(bottom+top)*zoom/2};
    lab.setCamera(camera);setFocus(old=>({camera,nonce:(old?.nonce??0)+1}));
  };
  // Frame the initial layout once. Showing tools or placing nodes must not reframe the line.
  useLayoutEffect(()=>{fit()},[lab]);
  useEffect(()=>lab.subscribe(redraw),[lab]);
  useEffect(()=>campaign.subscribe(redraw),[campaign]);
  useEffect(()=>workshopClocks(campaign,lab,pause),[campaign,lab,pause]);
  useEffect(()=>{if(!message)return;const timer=setTimeout(()=>say(''),4500);return()=>clearTimeout(timer)},[message]);
  const remove=()=>{if(cable)lab.deleteConnection(cable);else lab.deleteNodes(selected);reset()};
  const undo=()=>{reset();lab.undo();redraw()};
  const dismiss=()=>configure(undefined);
  const inspect=(id:string)=>{
    const n=s.nodes.find(n=>n.id===id);
    if(!n)return;
    if(n.kind==='miningDrill'||n.workshop?.role==='out'){expand(true);return}
    if(n.kind==='filter'||n.kind==='botPlant'||getNodeModule(n.kind,n).controls.configuration==='recipe')configure(id);
  };
  useEffect(()=>{
    const key=(ev:KeyboardEvent)=>{
      if(library||config||confirm||/INPUT|TEXTAREA|SELECT/.test((ev.target as HTMLElement)?.tagName))return;
      if(ev.key==='Escape')reset();
      if(ev.key==='Delete'||ev.key==='Backspace')remove();
      if((ev.ctrlKey||ev.metaKey)&&ev.key==='z'){ev.preventDefault();undo()}
    };
    window.addEventListener('keydown',key);
    return()=>window.removeEventListener('keydown',key);
  });
  const begin=(k:NodeKind)=>{reset();place(placing===k?undefined:k);if(innerWidth<=800)expand(false)};
  const tool=(kind:NodeKind)=>{
    const equipment=workshopTool(kind);
    return <button key={kind} className={equipment?'tool equipment':'tool'}
      data-tooltip={equipment?.name} data-tooltip-detail={equipment?.description}
      aria-pressed={placing===kind} onClick={()=>begin(kind)}>
      <NodeIcon kind={kind} inheritColor={!!equipment} completedResearch={game.research.completed}/>
      {equipment?.name??getBuildNodeDefinition(kind,game.research.completed).name}</button>;
  };
  const tools=BUILDABLE_NODES.filter(n=>designKind(n.kind)&&isNodeUnlocked(n.kind,main.research.unlocked));
  function save(){
    try{show(captureDesign(s,saveSelection?selected:s.nodes.map(n=>n.id),'Factory line'))}
    catch(error){say((error as Error).message)}
  }
  const leave=(plan?:Blueprint)=>{
    try {
      if(plan)campaign.holdBlueprint(plan);
      onExit(!!plan);
    } catch(error){ask(undefined);say((error as Error).message)}
  };
  const exit=(plan?:Blueprint)=>{
    if(s.nodes.length)ask(plan??'exit');else leave(plan);
  };
  const confirmTitle=confirm==='clear'?'Clear workshop?':'Leave workshop?';
  return <main className={'bp'+(tray?' expanded':'')}>
    <AutosaveWarning engine={campaign}/>
    <UiTooltipLayer/>
    <header>
      <div className="brandline"><NodeIcon kind="assembler"/><div><h1>Blueprint Workshop</h1>
        <small>Factory {pause||main.paused?'paused':'running'}</small></div></div>
      <div className="actions"><button onClick={()=>{cancel();show(true)}}>Blueprints</button>
        <button className="primary" onClick={save}>{saveSelection?'Save selection':'Save blueprint'}</button>
        <button onClick={()=>exit()}>Return to factory</button></div>
    </header>
    <section className="field" ref={field} onContextMenu={cancel}>
      <PixiPlayfield engine={lab} viewportRef={viewport} revision={revision} selectedIds={selected} selectedConnection={cable}
        placing={placing} snapToGrid={game.preferences.snapToGrid} showRecipeIcons showDistantNodeDetails cameraFocus={focus}
        onSelect={ids=>{select(ids);if(ids.length)mark([]);if(ids.length===1)inspect(ids[0])}}
        onConnectionSelect={setCable} onNodeContextMenu={id=>{if(!lab.mirrorProductionConnectors(id))lab.rotateNode(id)}} onCopyRecipe={()=>false}
        onPlace={(k,x,y,repeat)=>{
          const id=lab.placeNode(k,x,y);if(!id){say(lab.getNodePlacementError(k,x,y)||'Choose a clear spot.');return}
          if(!repeat){place(undefined);select([id]);inspect(id)}
        }}
        onPaste={paste?p=>{const ids=lab.pasteNodes(p);if(ids.length){cancel();mark(ids);say('Drag cables to the highlighted sockets.')}}:undefined}
        onConnect={(a,b,i,j,replace)=>{
          const connected=lab.connectPorts(a,i,b,j,replace);
          if(connected)say('');
          return connected;
        }} onConnectionRejected={f=>say(f.detail)}
        onDeleteConnection={id=>{lab.deleteConnection(id);setCable(undefined)}} onDeleteNode={id=>{lab.deleteNodes([id]);select([])}}
        onCycleInputPorts={id=>lab.cycleNodeInputOrder(id)} onCycleOutputPorts={id=>lab.cycleNodeOutputPosition(id)}
        onRotate={id=>lab.rotateNode(id)} onConfigure={inspect} onClonePlacement={k=>{if(tools.some(n=>n.kind===k)||k==='devSource'||k==='storage')begin(k)}}
        onCamera={cam=>{lab.setCamera(cam);redraw()}}/>
      <SocketRings engine={lab} ids={marked}/>
      <div className="float"><div className="controls">
        <button data-tooltip={game.paused?'Resume test':'Pause test'} data-tooltip-detail="The factory clock is controlled separately." onClick={()=>lab.togglePause()}><span className={game.paused?'idle':'live'}/>{game.paused?'Resume':'Pause'}</button>
        <button onClick={fit}>Fit view</button><button onClick={undo}>Undo</button>
        <button onClick={()=>ask('clear')}>Clear</button>
      </div><button onClick={()=>expand(!tray)} aria-expanded={tray}>{tray?'Hide tools':'Show tools'}</button></div>
      {(message||placing||paste)&&<div className="toast" role="status">{message||(paste?'Place blueprint':'Click to place')}{(paste||placing)&&<button onClick={cancel}>Cancel</button>}</div>}
    </section>
    {tray&&<aside ref={toolPane} className="workshop-tools"><div className="panels" style={{'--equipment':WORKSHOP_ACCENT.accentCss} as React.CSSProperties}>
      {!!(selected.length||cable)&&<section><h2>{cable?'Cable':chosen?.name??selected.length+' nodes'}<button onClick={reset}>Done</button></h2>
        {chosen&&counter&&readings&&!cable&&<div className="out-counter">
          {readings.length?<table aria-label="Out deliveries">
            <thead><tr><th>Item</th><th>Qty</th><th>Items/min</th></tr></thead>
            <tbody>{readings.map(row=><tr key={row.item}><td>{row.name}</td><td>{row.count}</td><td>{row.rate}</td></tr>)}</tbody>
          </table>:<p>Waiting for deliveries.</p>}
          {estimate&&<p className="out-estimate">{estimate}</p>}
          <p>Rates use the last minute of running test time.</p>
          <button disabled={!canReset(counter)} data-tooltip="Reset counter" data-tooltip-detail="Restart counts and rates for this Out. Items on cables keep moving."
            onClick={()=>lab.resetWorkshopCounter(chosen.id)}>Reset counter</button>
        </div>}
        {chosen?.kind==='miningDrill'&&<div className="workshop-drill">
          <label>Mineral<select aria-describedby="drill-help" disabled={!!chosen.miningProgress} value={chosen.miningTarget} onChange={ev=>{if(!lab.setMiningTarget(chosen.id,ev.target.value as 'iron'|'copper'|'stone'))say('Mining has already started.')}}>{['iron','copper','stone'].map(k=><option value={k} key={k}>{k[0].toUpperCase()+k.slice(1)}</option>)}</select></label>
          <small id="drill-help">Motors installed · {chosen.miningProgress??0} / {modRule('drillMotors')}<br/>
            Test Drills stay in the layout. Pause, then empty buffers to change the mineral.</small>
        </div>}
        <button className="bp-danger" onClick={remove}>Delete</button></section>}
      <section><h2>Test equipment</h2><div className="tools">{tool('devSource')}{tool('storage')}</div>
      <p>In supplies your line. Out counts and consumes deliveries. Neither comes along for the ride.</p>
      <button className="reset-all-counters" disabled={!canResetAll} data-tooltip="Reset all counters" data-tooltip-detail="Restart every Out at the same time. Keep stock, cables and items in transit."
        onClick={()=>{lab.resetAllWorkshopCounters();say('All counters reset.')}}>Reset all counters</button></section>
      <section><button data-tooltip="Empty buffers" data-tooltip-detail="Reset test stock and installed Motors. Keep the layout and cables." disabled={!s.nodes.length} onClick={()=>{lab.emptyWorkshopBuffers();say('Buffers emptied. Cables and settings kept.')}}>Empty buffers</button></section>
      <section><label className="check"><input type="checkbox" checked={pause} onChange={ev=>campaign.updatePreferences({pauseDuringWorkshop:ev.target.checked})}/>Pause factory while here</label></section>
      {[true,false].map(production=><section key={String(production)}><h2>{production?'Production':'Logistics and storage'}</h2>
        <div className="tools">{tools.filter(n=>isProductionMachine(n)===production).map(n=>tool(n.kind))}</div></section>)}
    </div></aside>}
    <footer><span>Drag between sockets to wire · Drag a box to select · Scroll to zoom</span><span>Save a blueprint before leaving. Test stock stays here.</span></footer>
    {node?.kind==='botPlant'?<BotPlantInspector node={node} completed={game.research.completed} onClose={dismiss}/>:
      node?.kind==='filter'?<FilterPicker engine={lab} node={node} onClose={dismiss}/>:node&&<NodeRecipePicker key={node.id} node={node} engine={lab} game={game} skipWarnings={skip} onSkipWarnings={setSkip} onClose={dismiss}/>}
    {library&&<BlueprintLibrary campaign={campaign} initial={library===true?undefined:library} onClose={()=>show(undefined)}
      onPlace={t=>{lab.holdBlueprint(t);show(undefined);reset();setPaste(true)}}
      onFactory={t=>{show(undefined);exit(t)}}/>}
    {confirm&&<div className="modal-backdrop bp-shade"><Dialog className="bp-library" aria-label={confirmTitle} onDismiss={()=>ask(undefined)}>
      <PanelHeader title={confirmTitle} onClose={()=>ask(undefined)}/>
      <div className="bp-body"><p className="bp-confirm">Unsaved changes to this test layout will be lost. Saved blueprints stay put.</p>
      <div className="bp-row"><button onClick={()=>ask(undefined)}>Cancel</button><button className="bp-danger" onClick={()=>{
        if(confirm==='clear'){reset();lab.replaceState(createWorkshop(campaign.getState()).getState());fit();ask(undefined)}else leave(confirm==='exit'?undefined:confirm);
      }}>{confirm==='clear'?'Clear field':'Leave workshop'}</button></div></div></Dialog></div>}
  </main>
}
