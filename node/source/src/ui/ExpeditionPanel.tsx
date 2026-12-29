import { MaterialIcon } from './MaterialIcon';
import { RESEARCH_FILTER_OPTIONS } from './researchUiConfig';
import { useState, type CSSProperties } from 'react';
import { ITEM_NAMES } from '../content/items';
import { mapNodePosition } from '../domain/worldGrid';
import { expeditionOrders, expeditionStatus, expeditionCenter, expeditionBudget } from '../simulation/expeditions';
import { expeditionProjects,dispatchTime, expeditionCapacity, expeditionQuote, mapProject, objectives, queueSize, routes } from '../content/expeditions';
import { getResearchCostsForState, getResearchProject, isResearchAvailable, remainingMapNodePurchases, RESEARCH_PROJECTS } from '../content/research';
import { atResearchCap, FINAL_CORE_PRODUCTION } from '../content/endgame';
import type { GameState, ItemId } from '../domain/types';
import type { GameEngine } from '../simulation/engine';
import './expeditionPanel.css';

type Props = {game:GameState;engine:GameEngine};
export function SupplyStatus({game}:{game:GameState}) {
  const e=game.research.expeditions,center=expeditionCenter(game);
  if(!e||!center)return null;
  return <div className="trip-status">{remainingMapNodePurchases(game)===0?'All points funded':expeditionStatus(game.research,center)}</div>;
}

export function ExpeditionPanel({game,engine,home,place,inspect}:{inspect?:(sector:string)=>void;home:()=>void;place?:()=>void}&Props){
  const [id,choose]=useState(game.research.expeditions?.queue[0]?.route??'local');
  const [objective,target]=useState('');
  const [repeat,setRepeat]=useState(false);
  const r=game.research,e=r.expeditions,center=expeditionCenter(game);
  const pending=r.selected==='mapNode'||r.queue?.includes('mapNode')||Object.values(r.projectContributions?.mapNode??{}).some(Boolean);
  if(!e||!center)return <section className="exp-panel exp-setup">
    <h2>Expedition Center</h2>
    <p>Build this permanent Logistics node at Home to switch this factory from Extra Map Point research to supply deliveries. Keep all banked points. The Research Center can work on other projects while you explore.</p>
    <p>Connect Wood and Copper Plates to the star. Queue a Local Survey to earn one Map Point. The first ten Wood go toward a very short walk.</p>
    {pending?<p>Finish your existing Map Point project first.</p>:<button className="exp-primary" disabled={!place} onClick={place}>Place at Home</button>}
  </section>;
  const current=expeditionOrders(r,center).find(({trip})=>trip.route===id);
  const supplies = (key:string, rank=0) => expeditionQuote(r,key,rank).map(([k,n])=>{
    const have=current ? n-(current.missing.find(([item])=>item===k)?.[1]??0) : center.input[k]??0;
    return <div className="exp-supply" key={k}>
      <span className="exp-material"><MaterialIcon item={k}/>{ITEM_NAMES[k]}</span>
      <progress aria-label={ITEM_NAMES[k]} value={Math.min(n,have)} max={n}/>
      <span>{have} / {n}</span>
    </div>;
  });
  if (game.isTraining) {
    const queued = e.queue.length > 0;
    return <section className="exp-panel">
      <h2>Expedition Center</h2>
      <div className="exp-card">
        <div className="exp-row"><h3>Local Survey</h3><strong>+1 Map Point</strong></div>
        <p>Only queued supplies enter the Center. The survey takes {dispatchTime('local')/1000} seconds once everything arrives.</p>
        {supplies('local')}
        <div className="exp-row">
          <SupplyStatus game={game}/>
          <button className="exp-primary" disabled={queued || !!e.completed.local}
            onClick={()=>{ if (!e.queue.length && !e.completed.local) engine.queueExpedition('local'); }}>
            {queued ? 'Trip queued' : 'Queue trip'}
          </button>
        </div>
      </div>
    </section>;
  }
  const reports = Object.entries(e.reports).filter(([key]) => !game.sectors[key]?.visited);
  const route=routes[id],offset=e.queue.filter(t=>t.route===id).length;
  const {free:left,awards}=expeditionBudget(game);
  const funded=remainingMapNodePurchases(game)===0;
  const available=r.completed.includes(route.gate);
  const selected=route.targets.includes(objective)?objective:route.targets[0];
  const costs=(key:string,i=0)=>expeditionQuote(r,key,i).map(([k,n])=>n+' '+ITEM_NAMES[k]).join(' · ');
  return <section className="exp-panel">
    <div className="exp-row"><div><h2>Expedition Center</h2><SupplyStatus game={game}/></div><button onClick={home}>Return Home</button></div>
    {funded?<div className="exp-card">
      <p>All Map Points funded. Deliveries have stopped.</p>
      <details><summary>Completed trips</summary>
        {Object.entries(routes).map(([key,t])=><div className="exp-row exp-meta" key={key}>
          <span>{t.name}</span><span>{e.completed[key]??0}</span>
        </div>)}
      </details>
    </div>:<>
    <label><input type="checkbox" checked={!!e.queuedOnly} onChange={()=>engine.editExpedition('intake')}/> Accept only supplies for queued trips</label>
    <small>{e.queuedOnly?'Extra supplies stay on your lines. Canceling keeps delivered stock.':'All connected supplies can fill storage, even with an empty queue. Delivered supplies cannot be withdrawn.'}</small>
    <div className="exp-split">
      <div className="exp-list">{Object.entries(routes).map(([key,t])=><button key={key} aria-pressed={id===key} onClick={()=>{if(key!==id){choose(key);target('');setRepeat(false)}}}>
        <span className="exp-route">{t.name}<small>{!r.completed.includes(t.gate)?'Locked':(e.completed[key]??0)+' completed'}</small></span><b>+{Math.min(left,t.points)}</b>
      </button>)}</div>
      <div className="exp-card">
        <div className="exp-row"><h3>{route.name}</h3><strong>+{Math.min(left,route.points)} Map Point{Math.min(left,route.points)===1?'':'s'}</strong></div>
        <p>{id==='patrol'?'Out of Copper? Send a team on foot. This price stays fixed.':'Send supplies to the shared star at Home. Each route has its own rising costs.'} · {dispatchTime(id)/1000}s</p>
        {route.targets.length>0&&<label className="exp-scout">Scout for <select value={selected} onChange={ev=>target(ev.target.value)}>{route.targets.map(t=><option key={t} value={t}>{objectives[t]}</option>)}</select></label>}
        {selected&&<small>Reports mark matching sites when available. You still need to open and visit them.</small>}
        {left>0&&left<route.points&&<small>Only {left} Map Point{left===1?'':'s'} left to queue. This trip still uses the full order.</small>}
        <h4>{current?'Current trip':'Supplies for the next order'} <span className="exp-meta">· {expeditionCapacity(r)} per item</span></h4>
        {supplies(id,current?0:offset)}
        {current&&left>0&&<small>Next order · {costs(id,offset)}</small>}
        <div className="exp-row"><label><input type="checkbox" checked={repeat} onChange={ev=>setRepeat(ev.target.checked)}/> Repeat</label>
        <button className="exp-primary" disabled={!available||!left||e.queue.length>=queueSize(r)} onClick={()=>engine.queueExpedition(id,selected,repeat)}>
          {!left?'All points queued':!available?'Requires '+(id==='final'?'first Final Core':getResearchProject(route.gate)?.name??route.name):e.queue.length>=queueSize(r)?'Queue full':'Queue trip'}</button></div>
        <details><summary>Next three supply orders</summary>{[1,2,3].map(i=><p key={i}>{costs(id,offset+i)}</p>)}</details>
      </div>
    </div>
    <div className="exp-row"><h3>Dispatch queue <span className="exp-meta">· {e.queue.length} / {queueSize(r)}</span></h3><button onClick={()=>engine.editExpedition('pause')}>{e.paused?'Resume':'Pause'}</button></div>
    {!e.queue.length&&<p>No trips queued. The boots remain optimistic.</p>}
    {e.queue.map((t,i)=><div className="exp-row exp-order" key={i} role="group" aria-label={`Trip ${i+1} · ${routes[t.route].name}`}><span>{routes[t.route].name} · +{awards.get(t)??0}{t.target?' · '+objectives[t.target]:''} · {Math.floor(100*t.elapsed/dispatchTime(t.route))}%
      <small>{costs(t.route,e.queue.slice(0,i).filter(q=>q.route===t.route).length)}</small></span>
      <button aria-pressed={!!t.repeat} onClick={()=>engine.editExpedition('repeat',i)}>Repeat {t.repeat?'on':'off'}</button><button onClick={()=>engine.editExpedition('cancel',i)}>Cancel</button></div>)}
    </>}
    {e.last&&<p role="status">Latest report · {e.last}</p>}
    {inspect && reports.length>0 && <details>
      <summary>Unvisited reports · {reports.length}</summary>
      {reports.map(([key,labels])=>{
        const [x,y]=key.split(',').map(Number);
        return <div className="exp-row" key={key}>
          <span><span className="trip-pin" aria-hidden="true">◇ </span>{mapNodePosition(x,y)} · {labels.join(' · ')}</span>
          <button onClick={()=>inspect(key)}>Show on map</button>
        </div>;
      })}
    </details>}
    <details><summary>Stored supplies</summary>
      <div className="exp-stock">{Object.entries(center.input).filter(([,n])=>n).map(([k,n])=>
        <span className="exp-material" key={k}><MaterialIcon item={k as ItemId}/>{ITEM_NAMES[k as ItemId]} × {n}</span>)}</div>
      {!Object.values(center.input).some(Boolean)&&<small>No supplies stored.</small>}
    </details>
  </section>;
}

export function MapProjects({game,engine}:Props){
  const r=game.research;
  const [feedback,show]=useState('');
  return <section className="exp-panel">
    <h2>Map upgrades</h2><p>These projects use Cores at the Research Center. Worldwide surveys mark locations and leave the travel arrangements to you.</p>
    <div className="exp-row"><span className="exp-meta">{r.selected?getResearchProject(r.selected)?.name:'No active project'} · {r.queue?.length??0}/4 queued</span>
    <button onClick={()=>engine.setResearchPaused(!r.paused)}>{r.paused?'Resume research':'Pause research'}</button></div>
    {feedback&&<div role="status">{feedback}</div>}
    {[...RESEARCH_PROJECTS,...expeditionProjects].filter(p=>mapProject(p.id)&&!p.trigger).map(p=>{
      const queued=r.queue?.includes(p.id),done=atResearchCap(p,r)||(!p.repeatable&&r.completed.includes(p.id)),available=isResearchAvailable(p,r.completed);
      const missing=[p.prerequisite,...(p.prerequisites??[])].filter(k=>k&&!r.completed.includes(k))
        .map(k=>k===FINAL_CORE_PRODUCTION?'Produce your first Final Core':'Requires '+(getResearchProject(k)?.name??k)).join(' · ');
      const paid=(r.selected===p.id?r.contributed:r.projectContributions?.[p.id])??{};
      return <div className="exp-row exp-order" key={p.id} role="group" aria-label={p.name}><div><h3>{p.name}</h3>{p.unlock}
      {!done&&<div className="exp-costs" role="group" aria-label="Core costs">
        {Object.entries(getResearchCostsForState(p,r)).map(([k,n])=>{
          const core=RESEARCH_FILTER_OPTIONS.find(option=>option.id===k);
          return <span key={k} className="research-requirement-filter research-core-badge"
            style={{'--research-filter-color':core?.color} as CSSProperties}>
            <span>{paid[k as ItemId]??0} / {n}</span><i/><span>{core?.label??ITEM_NAMES[k as ItemId]}</span>
          </span>;
        })}
      </div>}
      {!available&&!done&&<small>{missing}</small>}</div>
      <button disabled={done||!available} onClick={()=>{
        if(queued){engine.removeQueuedResearch(p.id);show('Removed '+p.name);return}
        const result=engine.queueResearch(p.id);
        show(result==='added'?'Queued '+p.name:result==='full'?'Research queue full.':'Project unavailable.');
      }}>{done?'Complete':queued?'Cancel':'Queue research'}</button></div>
    })}
  </section>;
}
