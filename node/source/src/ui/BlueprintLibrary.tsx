import {useMemo,useState} from 'react';
import {createPortal} from 'react-dom';
import {familyLabel} from '../renderer/playfieldNodeState';
import {getNodeSize} from '../domain/nodeGeometry';
import type {GameState} from '../domain/types';
import {decodeBlueprint,encodeBlueprint,hasWorkshop,openSockets,rebuildBlueprint,unavailable,type Blueprint} from '../simulation/blueprints';
import type {GameEngine} from '../simulation/engine';
import {deletePersonal,personalDesigns,savePersonal,type Entry} from '../persistence/blueprintLibrary';
import {Dialog} from './components/Dialog';
import {PanelHeader} from './PanelHeader';
import '../styles/blueprints.css';

export function LayoutPreview({plan,game}:{plan:Blueprint;game:GameState}){
  const left=Math.min(...plan.nodes.map(n=>n.x-getNodeSize(n).w/2));
  const top=Math.min(...plan.nodes.map(n=>n.y-getNodeSize(n).h/2));
  const width=Math.max(...plan.nodes.map(n=>n.x+getNodeSize(n).w/2))-left;
  const height=Math.max(...plan.nodes.map(n=>n.y+getNodeSize(n).h/2))-top;
  const nodes=new Map(plan.nodes.map(n=>[n.id,n]));
  const ports=openSockets(game,plan.nodes,plan.connections);
  const materials=(dir:'input'|'output')=>ports.filter(p=>p.dir===dir).map(p=>p.item==='ANY'?'Any item':familyLabel(p.item)).join(', ')||'None';
  return <div className="bp-preview"><svg viewBox={[left-24,top-24,width+48,height+48].join(' ')} aria-label="Layout">
    {plan.connections.map(c=>{const a=nodes.get(c.from),b=nodes.get(c.to);return a&&b&&<line key={c.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#86cabc" strokeWidth={12}/>})}
    {plan.nodes.map(n=>{const {w,h}=getNodeSize(n);return <rect key={n.id} x={n.x-w/2} y={n.y-h/2} width={w} height={h} stroke="#96daca" strokeWidth={7} fill="#345e61" rx={18}/>})}
    {ports.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={14} fill="#ffdf91"/>)}
  </svg><div><b>{plan.name}</b><p>{plan.nodes.length} node{plan.nodes.length===1?'':'s'} · {plan.connections.length} cable{plan.connections.length===1?'':'s'} · {Math.ceil(width)} × {Math.ceil(height)}</p>
  <p>Inputs · {materials('input')}</p><p>Outputs · {materials('output')}</p></div></div>
}

export function SocketRings({engine,ids}:{engine:GameEngine;ids:string[]}){
  const s=engine.getSector(),cam=s.camera;
  if(!ids.length)return null;
  const points=openSockets(engine.getState(),s.nodes.filter(n=>ids.includes(n.id)),s.connections);
  return <svg className="bp-rings" aria-hidden="true">{points.map((p,i)=><circle key={i} cx={cam.x+p.x*cam.zoom} cy={cam.y+p.y*cam.zoom} r={Math.max(8,cam.zoom*22)} stroke="#ffda8a" strokeWidth={2.5} fill="none"/>)}</svg>
}

interface Props{
  campaign:GameEngine;
  initial?:Blueprint;
  onClose():void;
  onPlace(plan:Blueprint):void;
  onWorkshop?(plan:Blueprint):void;
  onFactory?(plan:Blueprint):void;
}
export function BlueprintLibrary({campaign,initial,onClose,onPlace,onWorkshop,onFactory}:Props){
  const game=campaign.getState();
  const [personal,setPersonal]=useState(false),[revision,refresh]=useState(0);
  const [mode,setMode]=useState<'library'|'share'|'save'|'import'|'delete'>(initial?'save':'library');
  const [code,setCode]=useState(''),[name,setName]=useState(initial?.name??'');
  const [chosen,choose]=useState<Blueprint|undefined>(initial);
  const [entry,setEntry]=useState<Entry>();
  const [message,say]=useState('');
  const library=useMemo(()=>personal?personalDesigns(game):undefined,[personal,game,revision]);
  const rows:{design?:Blueprint;entry?:Entry;reason?:string}[]=library?.items??(game.factoryTemplates??[]).map(design=>({design}));
  const guard=(action:()=>void)=>{try{say('');action()}catch(err){say(err instanceof Error?err.message:'Could not save. Check browser storage.')}};
  const back=()=>{setMode('library');choose(undefined);setEntry(undefined);setCode('');say('');refresh(i=>i+1)};
  const save=(plan:Blueprint,toPersonal:boolean)=>{
    const clean=rebuildBlueprint(game,plan);
    if(toPersonal)savePersonal(clean);else campaign.storeBlueprint(clean);
    setPersonal(toPersonal);back();
  };
  const share=(text:string)=>{setCode(text);setMode('share');say('')};
  const tabs=<div className="bp-row bp-tabs">{['This factory','Personal library'].map((label,i)=><button key={label} aria-pressed={personal===!!i} onClick={()=>{setPersonal(!!i);say('')}}>{label}</button>)}</div>;
  const title={save:'Save blueprint',library:'Blueprints',share:'Share blueprint',import:'Import blueprint',delete:'Delete blueprint?'}[mode];
  return createPortal(<div className="modal-backdrop bp-shade"><Dialog className="bp-library" aria-label={title} onDismiss={onClose}>
    <PanelHeader title={title} onClose={onClose}/>
    <div className="bp-body" key={mode}>
    {['library','save','import'].includes(mode)&&tabs}
    {library?.error&&<p role="alert">{library.error}</p>}
    {mode==='library'&&<>
      <div className="bp-row"><button onClick={()=>{say('');setMode('import')}}>Import code</button>
        <p>{personal?'Available in this browser across worlds.':'Included with this save.'}</p></div>
      {!rows.length&&<p>{onFactory?'Choose Save blueprint on the field to keep your design.':'Select nodes on the field, then open Build and choose Save selection.'} The cables will come along quietly.</p>}
      {rows.map(({design,entry,reason},i)=>{
        const needs=design?unavailable(game,design):[];
        return <article key={i} aria-label={design?.name??entry?.name}>
          {design?.nodes.length?<LayoutPreview game={game} plan={design}/>:<b>{entry?.name??design?.name}</b>}
          {reason&&<p>{reason}</p>}
          {!!needs.length&&<p>Unavailable here · {needs.join(', ')}</p>}
          <div className="bp-row">
            {!!design?.nodes.length&&<>
              <button className="bp-main" disabled={!!needs.length} onClick={()=>guard(()=>onPlace(design))}>Place here</button>
              {onWorkshop&&hasWorkshop(game)&&<button disabled={!!needs.length} onClick={()=>guard(()=>onWorkshop(design))}>Test in workshop</button>}
              {onFactory&&<button disabled={!!needs.length} onClick={()=>guard(()=>onFactory(design))}>Place in factory</button>}
              <button onClick={()=>guard(()=>save(design,!personal))}>Copy to {personal?'factory':'personal'}</button>
            </>}
            <button onClick={()=>guard(()=>share(entry?.code??encodeBlueprint(design!)))}>Share</button>
            <button className="bp-danger" onClick={()=>{setEntry(entry);choose(design);setMode('delete');say('')}}>Delete</button>
          </div>
        </article>
      })}
    </>}
    {mode==='save'&&<label>Blueprint name<input maxLength={40} value={name} onChange={ev=>setName(ev.target.value)}/></label>}
    {(mode==='share'||mode==='import')&&<label>Blueprint code<textarea spellCheck={false} autoCapitalize="none" readOnly={mode==='share'} placeholder="NODEBP1.…" value={code} onFocus={ev=>ev.target.select()} onChange={ev=>{choose(undefined);say('');setCode(ev.target.value)}}/></label>}
    {mode==='import'&&!chosen&&<div className="bp-row"><button onClick={back}>Back</button><button className="bp-main" disabled={!code.trim()} onClick={()=>guard(()=>choose(decodeBlueprint(game,code)))}>Preview</button></div>}
    {mode==='share'&&<div className="bp-row"><button onClick={back}>Back</button><button className="bp-main" onClick={async()=>{try{await navigator.clipboard.writeText(code);say('Code copied.')}catch{say('Select the code and copy it manually.')}}}>Copy code</button></div>}
    {(mode==='save'||mode==='import')&&chosen&&<>
      <LayoutPreview plan={mode==='save'?{...chosen,name}:chosen} game={game}/>
      {!!unavailable(game,chosen).length&&<p>Save for later · Requires {unavailable(game,chosen).join(', ')}</p>}
      <p>Only machines, settings and internal cables travel. Stock, Roads, global storage and test equipment stay behind.</p>
      <div className="bp-row">
      {mode==='import'&&<button onClick={back}>Back</button>}
      <button className="bp-main" disabled={mode==='save'&&!name.trim()} onClick={()=>guard(()=>save(mode==='save'?{...chosen,name}:chosen,personal))}>{mode==='save'?'Save copy':'Import copy'}</button></div>
    </>}
    {mode==='delete'&&<><p className="bp-confirm">Remove “{entry?.name??chosen?.name}” from {personal?'the personal library':'this factory'}? Placed machines stay put.</p>
      <div className="bp-row"><button onClick={back}>Cancel</button><button className="bp-danger" onClick={()=>guard(()=>{if(entry)deletePersonal(entry);else if(chosen)campaign.removeBlueprint(chosen);back()})}>Delete</button></div></>}
    {message&&<p role="status">{message}</p>}
    </div>
  </Dialog></div>,document.body);
}
