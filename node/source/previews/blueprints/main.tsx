import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {PixiPlayfield} from '../../src/renderer/PixiPlayfield';
import {getNodeSize} from '../../src/domain/nodeGeometry';
import type {CameraState,NodeKind} from '../../src/domain/types';
import {NodeIcon} from '../../src/ui/NodeIcon';
import {addNode,bounds,capture,catalog,decode,drain,encode,example,factory,nameOf,openPorts,prepare,recipeName,stage,type Plan} from './model';
import '../../src/styles.css';
import './style.css';

type Modal='save'|'library'|'share'|'import'|'clear'|'example';
const keys=['node.bp.preview.world.1','node.bp.preview.personal.1'];
function load(i:number){
  try {return (JSON.parse(localStorage.getItem(keys[i])||'[]') as string[]).map(decode)}
  catch{return []}
}
function diagram(p:Plan){
  const w=Math.max(...p.parts.map(n=>n[1]))+320,h=Math.max(...p.parts.map(n=>n[2]))+300;
  return <svg className="diagram" viewBox={[-160,-150,w,h].join(' ')} aria-label="Blueprint layout">
    {p.wires.map(([a,,b],i)=><line key={i} x1={p.parts[a][1]} y1={p.parts[a][2]} x2={p.parts[b][1]} y2={p.parts[b][2]} stroke="#8edbc5" strokeWidth={14}/>)}
    {p.parts.map(([k,x,y],i)=><rect key={i} x={x-106} y={y-78} width={212} height={156} rx={22} fill={k==='assembler'?'#7998cb':'#497e79'} stroke="#9bdbd0" strokeWidth={9}/>)}
  </svg>
}
function App(){
  const [lab,setLab]=useState(example),[world]=useState(()=>factory(false));
  const [testing,setTesting]=useState(true),e=testing?lab:world;
  const [stop,setStop]=useState(()=>localStorage.getItem('node.bp.preview.pause')==='yes');
  const [revision,refresh]=useState(0),[focus,setFocus]=useState<{camera:CameraState;nonce:number}>();
  const [selected,select]=useState<string[]>([]),[marked,mark]=useState<string[]>([]);
  const [placing,place]=useState<NodeKind>(),[cable,setCable]=useState<string>();
  const [ghost,setGhost]=useState<{dx:number;dy:number;name:string}>(),[cursor,move]=useState({x:0,y:0});
  const [modal,show]=useState<Modal>(),[message,say]=useState(''),[error,fail]=useState('');
  const [title,rename]=useState('Automata Core line'),[code,setCode]=useState(''),[candidate,preview]=useState<Plan>();
  const [shelf,switchShelf]=useState(0),[library,update]=useState(()=>keys.map((_,i)=>load(i)));
  const [tray,expand]=useState(()=>innerWidth>800);
  const viewport=useRef<HTMLDivElement>(null),field=useRef<HTMLElement>(null),dialog=useRef<HTMLDialogElement>(null);
  const sector=e.getSector(),current=sector.nodes.find(n=>selected.length===1&&n.id===selected[0]);
  const camera=sector.camera;
  const redraw=()=>refresh(x=>x+1);
  const cancel=()=>{place(undefined);setGhost(undefined);say('')};
  const clearSelection=()=>{select([]);setCable(undefined);mark([]);cancel()};
  const open=(m?:Modal)=>{fail('');show(m)};
  const setMode=(work:boolean)=>{clearSelection();setTesting(work)};
  const attempt=(fn:()=>void)=>{try{fail('');fn()}catch(err){const s=err instanceof Error?err.message:'Check the layout.';if(modal)fail(s);else say(s)}};
  const fit=()=>{
    const rect=field.current!.getBoundingClientRect();
    const b=testing?bounds(sector.nodes):{left:0,right:3600,top:0,bottom:2400};
    const zoom=Math.min(.95,(rect.width-55)/(b.right-b.left+80),Math.max(90,rect.height-(testing?150:80))/(b.bottom-b.top+100));
    const camera={zoom,x:rect.width/2-(b.right+b.left)*zoom/2,y:rect.top+rect.height/2+15-(b.top+b.bottom)*zoom/2};
    e.setCamera(camera);setFocus(old=>({camera,nonce:(old?.nonce??0)+1}));
  };
  useLayoutEffect(()=>{
    fit();const observer=new ResizeObserver(fit);observer.observe(field.current!);return()=>observer.disconnect();
  },[e]);
  useEffect(()=>e.subscribe(redraw),[e]);
  useEffect(()=>{
    const active=testing?(stop?[lab]:[world,lab]):[world];
    active.forEach(x=>x.startRealtimeClock());
    const timer=setInterval(()=>{active.forEach(x=>x.tickRealtime());if(testing)drain(lab)},100);
    return()=>{clearInterval(timer);active.forEach(x=>x.stopRealtimeClock())};
  },[testing,stop,lab,world]);
  useEffect(()=>{if(modal)dialog.current?.showModal();else dialog.current?.close()},[modal]);
  useEffect(()=>{if(!message)return;const timeout=setTimeout(()=>say(''),4300);return()=>clearTimeout(timeout)},[message]);
  const remove=()=>{if(cable)e.deleteConnection(cable);else e.deleteNodes(selected);clearSelection()};
  const undo=()=>{clearSelection();e.undo();redraw()};
  useEffect(()=>{
    const onKey=(event:KeyboardEvent)=>{
      if(modal||/INPUT|TEXTAREA|SELECT/.test((event.target as HTMLElement)?.tagName))return;
      if(event.key==='Escape')clearSelection();
      if(event.key==='Delete'||event.key==='Backspace')remove();
      if(event.ctrlKey&&event.key==='z'){event.preventDefault();undo()}
    };
    window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);
  });
  function write(plans:Plan[],index=shelf){
    localStorage.setItem(keys[index],JSON.stringify(plans.map(encode)));
    update(prev=>prev.map((list,i)=>i===index?plans:list));
  }
  function storePlan(p:Plan,index=shelf){
    prepare(p);
    let name=p.name,n=2;
    while(library[index].some(b=>b.name===name))name=p.name.slice(0,33)+' ('+(n++)+')';
    write([{...p,name},...library[index]],index);switchShelf(index);open('library');
  }
  function startPaste(p:Plan,work:boolean){
    const target=work?lab:world;
    const offset=stage(target,p);
    setMode(work);open();setGhost({...offset,name:p.name});
    const rect=field.current!.getBoundingClientRect();move({x:rect.width/2,y:rect.top+rect.height/2});
  }
  function position(x:number,y:number){
    return {x:Math.round((x-camera.x)/camera.zoom+ghost!.dx),y:Math.round((y-camera.y)/camera.zoom+ghost!.dy)};
  }
  const at=ghost&&position(cursor.x,cursor.y);
  const batch=at&&e.getTemplatePreview(0,at.x,at.y);
  const grab=(id:string)=>{select([id]);setCable(undefined);if(innerWidth<=800)expand(true)};
  const drawTool=(k:NodeKind)=><button key={k} className="tool" aria-pressed={placing===k} onClick={()=>{clearSelection();place(placing===k?undefined:k);if(innerWidth<=800)expand(false)}}>
    <NodeIcon kind={k}/>{nameOf(k)}</button>;
  const save=()=>attempt(()=>{const p=capture(e,title,selected);preview(p);switchShelf(0);open('save')});
  const tabs=<div className="seg shelves">{['This factory','Personal library'].map((s,i)=><button key={s} aria-pressed={shelf===i} onClick={()=>switchShelf(i)}>{s}</button>)}</div>;
  const mode=e.getState().paused;
  return <main className={'bp'+(tray?' expanded':'')}>
    <header>
      <div className="brandline"><svg width="31" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 9 16 3l11 6v14l-11 6-11-6Z M5 9l11 7 11-7M16 16v13M10 6l12 7v7"/></svg>
        <div><h1>Blueprint Workshop</h1><small>NODE · Isolated preview</small></div></div>
      <div className="seg">{['Workshop','Test factory'].map((label,i)=><button key={label} aria-pressed={testing===(i===0)} onClick={()=>setMode(!i)}>{label}</button>)}</div>
      <div className="actions"><button onClick={()=>{cancel();open('library')}}>Blueprints</button><button className="primary" onClick={save}>Save blueprint</button></div>
    </header>
    <section ref={field} className="field" onContextMenu={ev=>{ev.preventDefault();cancel()}}>
      <PixiPlayfield key={testing?'lab':'world'} engine={e} revision={revision} viewportRef={viewport} selectedIds={selected} selectedConnection={cable} placing={placing} snapToGrid={false} showRecipeIcons showDistantNodeDetails cameraFocus={focus}
        onSelect={ids=>{select(ids);if(ids.length)mark([])}} onConnectionSelect={setCable} onNodeContextMenu={id=>e.rotateNode(id)} onCopyRecipe={()=>false}
        onPlace={(k,x,y,repeat)=>attempt(()=>{const n=addNode(e,k,x,y,catalog[k]?.[0]);if(!repeat)place(undefined);select([n.id]);if(catalog[k]?.length&&innerWidth<=800)expand(true)})}
        onConnect={(a,b,i,j,replace)=>e.connectPorts(a,i,b,j,replace)} onConnectionRejected={f=>say(f.detail)}
        onDeleteConnection={id=>{e.deleteConnection(id);setCable(undefined)}} onDeleteNode={id=>{e.deleteNodes([id]);select([])}}
        onCycleInputPorts={id=>e.cycleNodeInputOrder(id)} onCycleOutputPorts={id=>e.cycleNodeOutputPosition(id)} onRotate={id=>e.rotateNode(id)} onConfigure={grab} onClonePlacement={place}
        onCamera={cam=>{e.setCamera(cam);redraw()}}/>
      <svg className="marks" aria-hidden="true">
        <g transform={'translate('+camera.x+' '+camera.y+') scale('+camera.zoom+')'}>
         {openPorts(e,marked).map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={22} stroke="#ffdb89" strokeWidth={3/camera.zoom} fill="none"/>)}
         {batch&&<g stroke={batch.valid?'#8ef9d1':'#ff9494'} strokeWidth="5">
         {batch.connections.map((c,i)=>{const a=batch.nodes.find(n=>n.id===c.from)!,b=batch.nodes.find(n=>n.id===c.to)!;return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>})}
         {batch.nodes.map(n=>{const {w,h}=getNodeSize(n);return <g key={n.id} transform={'translate('+n.x+' '+n.y+')'}><rect x={-w/2} y={-h/2} width={w} height={h} rx={16} fill={batch.valid?'#184f49ed':'#652f3aed'}/><text stroke="none" fill="white" textAnchor="middle" fontSize={Math.min(w/8,Math.max(23,12/camera.zoom))}>{n.recipeId?recipeName(n.recipeId):nameOf(n.kind)}</text></g>})}</g>}
        </g></svg>
      {ghost&&<div className="drop" onPointerMove={ev=>move({x:ev.clientX,y:ev.clientY})} onPointerDown={ev=>{
        if(ev.button!==0)return;const p=position(ev.clientX,ev.clientY),first=sector.nodes.length;
        if(!e.placeFactoryTemplate(0,p.x,p.y)){say('Choose a clear space inside the field.');return}
        mark(sector.nodes.slice(first).map(n=>n.id));cancel();say('Placed. Drag cables to the highlighted sockets.');
      }}/>}
      <div className="float"><div className="controls">
        <button onClick={()=>e.togglePause()}><span className={mode?'idle':'live'}></span>{mode?'Resume':'Pause'}</button>
        <button onClick={fit}>Fit view</button><button onClick={undo}>Undo</button>
        {testing&&<button onClick={()=>open('clear')}>Clear</button>}
        </div><button onClick={()=>expand(!tray)} aria-expanded={tray}>{tray?'Hide tools':'Show tools'}</button></div>
      {(message||placing||ghost)&&<div className="toast" role="status">{message||(ghost?'Place '+ghost.name: 'Place '+nameOf(placing!))}{(placing||ghost)&&<button onClick={cancel}>Cancel</button>}</div>}
    </section>
    {tray&&<aside><div className="panels">
      {selected.length||cable?<section><h2>{cable?'Cable':current?nameOf(current.kind):selected.length+' nodes'}<button onClick={clearSelection}>Done</button></h2>
        {current&&!!catalog[current.kind]?.length&&<label>Recipe<select value={current.recipeId??''} onChange={ev=>{if(!e.setRecipe(current.id,ev.target.value))say('Let the current batch finish before changing recipes.')}}>
        {!current.recipeId&&<option value="">Choose recipe</option>}{catalog[current.kind]!.map(r=><option key={r} value={r}>{recipeName(r)}</option>)}</select></label>}
        <div className="row">{!cable&&<button onClick={save}>Save selection</button>}<button onClick={remove}>Delete</button></div>
      </section>:null}
      {testing&&<section><h2>Test equipment</h2><div className="tools">{drawTool('devSource')}{drawTool('storage')}</div>
        <p>Inputs supply what you connect. Outputs consume it. Neither comes along for the ride.</p></section>}
      <section><h2>Production</h2><div className="tools">{(['extractor','kiln','smelter','refiner','assembler'] as NodeKind[]).map(drawTool)}</div></section>
      <section><h2>Logistics</h2><div className="tools">{(['splitter','merger','joint'] as NodeKind[]).map(drawTool)}</div></section>
      {testing&&<section><h2>Workshop settings</h2>
        <label className="check"><input type="checkbox" checked={stop} onChange={ev=>{setStop(ev.target.checked);localStorage.setItem('node.bp.preview.pause',ev.target.checked?'yes':'no')}}/>Pause test factory while here</label>
        <button onClick={()=>open('example')}>Reload example</button></section>}
      </div></aside>}
    <footer><span>Drag between sockets to wire · Drag a box to select · Scroll to zoom</span><span>{testing?'Test factory '+(stop||world.getState().paused?'paused':'running'):'Demo world'} · Campaign saves untouched</span></footer>
    <dialog ref={dialog} onCancel={()=>open()} aria-labelledby="dialog-title">
    {modal&&<><h2 id="dialog-title">{{save:'Save blueprint',library:'Blueprints',share:'Share blueprint',import:'Import blueprint',clear:'Clear workshop?',example:'Reload example?'}[modal]}<button onClick={()=>open()} aria-label="Close">×</button></h2>
    {(modal==='save'||modal==='library'||modal==='import')&&tabs}
    {modal==='library'&&<>
      <div className="list">{library[shelf].length===0&&<p>No blueprints here yet. Save a selection or import a code.</p>}
      {library[shelf].map((p,i)=><article key={i}>{diagram(p)}<div><strong>{p.name}</strong><p>{p.parts.length} nodes · {p.wires.length} cables</p>
        <div className="row"><button className="primary" onClick={()=>attempt(()=>startPaste(p,testing))}>Place here</button>
        <button onClick={()=>attempt(()=>startPaste(p,!testing))}>{testing?'Place in factory':'Place in workshop'}</button>
        <button onClick={()=>attempt(()=>storePlan(p,1-shelf))}>Copy to {shelf?'factory':'personal'}</button>
        <button onClick={()=>{setCode(encode(p));open('share')}}>Share</button>
        <button onClick={()=>{if(confirm('Remove '+p.name+' from this library?'))attempt(()=>write(library[shelf].filter(b=>b!==p)))}}>Delete</button></div></div></article>)}</div>
      <button onClick={()=>{preview(undefined);setCode('');open('import')}}>Import code</button></>}
    {modal==='save'&&<label>Blueprint name<input autoFocus maxLength={40} value={title} onChange={ev=>rename(ev.target.value)}/></label>}
    {(modal==='share'||modal==='import')&&<label>Blueprint code<textarea value={code} readOnly={modal==='share'} placeholder="NODEBP1.…" onFocus={ev=>ev.target.select()} onChange={ev=>{setCode(ev.target.value);preview(undefined);fail('')}}/></label>}
    {modal==='share'&&<div className="row"><button onClick={()=>open('library')}>Back</button><button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(code);fail('Copied to clipboard.')}catch{fail('Select the code and copy it manually.')}}}>Copy code</button></div>}
    {modal==='import'&&!candidate&&<button className="primary" onClick={()=>attempt(()=>preview(decode(code)))}>Preview</button>}
    {(modal==='save'||modal==='import')&&candidate&&<>
      <article>{diagram(candidate)}<div><strong>{modal==='save'?title:candidate.name}</strong><p>{candidate.parts.length} nodes · {candidate.wires.length} cables</p>
      <p>{candidate.parts.map(n=>n[3]?recipeName(n[3]):nameOf(n[0])).join(' · ')}</p></div></article>
      <p>Only the layout travels. Test equipment and stock stay behind.</p>
      <button className="primary" disabled={modal==='save'&&!title.trim()} onClick={()=>attempt(()=>storePlan(modal==='save'?{...candidate,name:title.trim()}:candidate))}>{modal==='save'?'Save copy':'Import copy'}</button></>}
    {(modal==='clear'||modal==='example')&&<><p>This replaces the workshop field. Saved blueprints and the test factory stay intact.</p><div className="row"><button onClick={()=>open()}>Cancel</button><button className="primary" onClick={()=>{clearSelection();setLab(modal==='example'?example():factory());open()}}>{modal==='clear'?'Clear field':'Reload example'}</button></div></>}
    {error&&<p role="status">{error}</p>}</>}</dialog>
  </main>;
}
const root=createRoot(document.getElementById('root')!);
root.render(<App/>);
if(import.meta.hot)import.meta.hot.dispose(()=>root.unmount());
