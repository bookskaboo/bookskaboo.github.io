const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const side=document.body.dataset.faction;
let data,maps,questGroups,locationPattern,selected='all',query='',level=60,kind='all';
const locations=new Map();
function formatLocations(value){
 const text=String(value??'');let html='',cursor=0,npc='';
 for(const match of text.matchAll(locationPattern)){
  const prefix=text.slice(cursor,match.index),segment=prefix.split(';').pop();
  if(segment.includes(' - '))npc=segment.slice(0,segment.lastIndexOf(' - ')).replace(/^\s*\/\s*/,'').trim();
  const zone=match[1],x=Number(match[2]),y=Number(match[3]);
  const key=JSON.stringify([zone,x,y,npc,text]);locations.set(key,{zone,x,y,npc,context:text});
  html+=E(text.slice(cursor,match.index))+E(zone)+' '+`<button type="button" class="coordinate" data-location="${E(key)}" aria-label="Show ${E(npc||'location')} on the ${E(zone)} map at ${x}, ${y}">(${E(match[2])}, ${E(match[3])})</button>`;
  cursor=match.index+match[0].length;
 }
 return html+E(text.slice(cursor));
}
function initMaps(){
 locationPattern=new RegExp('('+Object.keys(maps).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+') \\(([\\d.]+), ([\\d.]+)\\)','g');
 document.body.insertAdjacentHTML('beforeend',`<dialog id="location-map" class="map-dialog" aria-labelledby="map-title" aria-describedby="map-location"><header class="map-header"><div><h2 id="map-title"></h2><p id="map-location"></p></div><button type="button" class="map-close" aria-label="Close map">×</button></header><div class="map-canvas"><img id="map-image" alt=""><span class="map-marker" aria-hidden="true"></span></div><p id="map-context" class="map-context"></p><p class="map-credit">Map art © Blizzard Entertainment · <a id="map-source" target="_blank" rel="noopener noreferrer">Map source ↗</a></p></dialog>`);
 const dialog=document.querySelector('#location-map');
 document.addEventListener('click',event=>{
  const button=event.target.closest('.coordinate');if(!button)return;
  const point=locations.get(button.dataset.location),record=maps[point.zone];
  document.querySelector('#map-title').textContent=point.npc||point.zone;
  document.querySelector('#map-location').textContent=`${point.zone} · (${point.x}, ${point.y})`;
  document.querySelector('#map-context').textContent=point.context;
  const image=document.querySelector('#map-image');image.src=record.image;image.alt=`${point.zone} map. ${point.npc||'Location'} marked at ${point.x}, ${point.y}.`;
  const marker=dialog.querySelector('.map-marker');marker.style.left=point.x+'%';marker.style.top=point.y+'%';
  document.querySelector('#map-source').href=record.source;
  dialog.showModal();
 });
 dialog.querySelector('.map-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
}
const content=document.querySelector('#content'),nav=document.querySelector('#dungeon-nav'),mobile=document.querySelector('#dungeon-select'),status=document.querySelector('#result-status');
const q=id=>data.quests[id];
function groupedEntries(dungeon){
 const groups=questGroups?.[side]?.[dungeon.key]??[],claimed=new Set(),entries=[];
 for(const group of groups){
  const memberIds=[...group.stages.flatMap(stage=>stage.ids),...(group.leadIns??[])];
  if(!dungeon.quests.some(entry=>memberIds.includes(entry.id)))continue;
  for(const id of memberIds)claimed.add(id);
  const id=group.stages[0].ids[0],original=dungeon.quests.find(entry=>group.stages[0].ids.includes(entry.id));
  const stages=group.stages.map(stage=>({...stage,recommended:dungeon.quests.find(entry=>stage.ids.includes(entry.id))?.recommended??q(stage.ids[0]).recommended,wing:dungeon.quests.find(entry=>stage.ids.includes(entry.id))?.wing??''}));
  entries.push({...original,id,recommended:original?.recommended??q(id).recommended,group:{...group,stages},memberIds});
 }
 for(const entry of dungeon.quests)if(!claimed.has(entry.id))entries.push(entry);
 return entries.sort((a,b)=>q(a.id).minimum-q(b.id).minimum||a.recommended-b.recommended||q(a.id).name.localeCompare(q(b.id).name)||a.id-b.id);
}
function questIdsHTML(ids){return ids.map(id=>`<a class="quest-id" href="${q(id).url}" target="_blank" rel="noopener noreferrer">#${id}</a>`).join(' · ');}
function stepFields(item){return `<div class="thread-fields"><div><b>Acquire:</b> ${formatLocations(item.pickup)}</div><div><b>Goal:</b> ${formatLocations(item.goal)}</div><div><b>Deliver to:</b> ${formatLocations(item.delivery)}</div>${item.restrictions?`<div><b>Requirements:</b> ${formatLocations(item.restrictions)}</div>`:''}${item.note?`<div>${formatLocations(item.note)}</div>`:''}</div>`;}
function chainReference(id){return `<button type="button" class="chain-reference" data-chain-target="${id}">${E(q(id).name)} <span class="quest-id">#${id}</span></button>`;}
function stageValue(stage,field){const values=[...new Set(stage.ids.map(id=>q(id)[field]??''))];return values.length===1?formatLocations(values[0]):'See quest versions below.';}
function stageRequirements(stage){const values=[...new Set(stage.ids.map(id=>q(id).restrictions).filter(Boolean))];return values.length?`<p class="quest-note">${values.length>1?'Requirements by version: ':''}${values.map(E).join(' · ')}</p>`:'';}
function hasVersionDifferences(stage){return stage.ids.length>1&&['pickup','delivery','restrictions','note','faction','dependencies'].some(field=>new Set(stage.ids.map(id=>JSON.stringify(q(id)[field]))).size>1);}
function versionDetails(entry,stage){
 if(!hasVersionDifferences(stage))return '';
 return `<details class="prerequisite-section quest-versions"><summary>Quest versions <span class="quest-id">${stage.ids.length} options</span></summary><div class="thread">${stage.ids.map(id=>{const item=q(id);return `<details class="thread-node variant-node" data-variant="${id}"><summary><span class="step-name">${E(item.faction==='Both'?'Shared':item.faction)} · ${E(item.pickup.split(' - ')[0])}${item.restrictions?' · '+E(item.restrictions):''} · #${id}</span><span class="step-level">Lvl ${item.minimum} minimum, ${stage.recommended??item.recommended} suggested</span></summary><div class="thread-body">${stepFields(item)}<div class="step-source">${questIdsHTML([id])}</div>${groupRequirementsHTML(item,entry)}</div></details>`;}).join('')}</div></details>`;
}
function groupRequirementsHTML(item,entry){
 const members=new Set(entry.memberIds),internal=item.dependencies.filter(g=>g.ids.some(id=>members.has(id)));
 const inline=internal.map(g=>`<div class="chain-requirements"><b>${E(g.requirement)}:</b> ${g.ids.map(id=>members.has(id)?chainReference(id):`<a href="${q(id).url}" target="_blank" rel="noopener noreferrer">${E(q(id).name)} #${id}</a>`).join(' · ')}</div>`).join('');
 const external=item.dependencies.filter(g=>g.ids.some(id=>!members.has(id)));
 return inline+prerequisiteHTML({...item,dependencies:external},members,internal.length?'Prerequisite details':'Prerequisites');
}
function graphIsLinear(group){return group.stages.every((s,i)=>i===0?s.parent===undefined:s.parent===group.stages[i-1].ids[0]);}
function otherContinuations(entry,stage){
 const ids=[...new Set((entry.group.links??[]).filter(link=>link.from===stage.ids[0]).map(link=>link.to))].filter(id=>entry.group.stages.find(s=>s.ids[0]===id)?.parent!==stage.ids[0]);
 return ids.length?`<div class="chain-requirements"><b>Other continuations:</b> ${ids.map(chainReference).join(' · ')}</div>`:'';
}
function graphThread(entry,stage,index,depth=0){
 const item=q(stage.ids[0]),linear=graphIsLinear(entry.group),label=stage.label||(linear?`Step ${index+1} of ${entry.group.stages.length}`:stage.parent===undefined?'Other starting branch':'Follow-up');
 const children=entry.group.stages.filter(s=>s.parent===item.id);
 const descendants=children.map(child=>graphThread(entry,child,entry.group.stages.indexOf(child),depth+1)).join('');
 const childHTML=children.length&&depth<3?`<div class="requirement">${children.length>1?'Follow-up branches':'Follow-up'}</div><div class="thread">${descendants}</div>`:'';
 return `<details class="thread-node chain-step" data-step="${item.id}" data-step-ids="${stage.ids.join(' ')}"><summary><span class="step-name"><span class="chain-label">${E(label)} · </span>${E(item.name)} <span class="quest-id">#${item.id}</span>${stage.wing?` <span class="chain-label">· ${E(stage.wing)}</span>`:''}</span><span class="step-level">Lvl ${item.minimum} minimum, ${stage.recommended??item.recommended} suggested</span></summary><div class="thread-body"><div class="thread-fields"><div><b>Acquire:</b> ${stageValue(stage,'pickup')}</div><div><b>Goal:</b> ${stageValue(stage,'goal')}</div><div><b>Deliver to:</b> ${stageValue(stage,'delivery')}</div></div>${stageRequirements(stage)}${item.note?`<p class="quest-note">${formatLocations(item.note)}</p>`:''}<div class="step-source">${stage.ids.length>1?'Quest versions: ':''}${questIdsHTML(stage.ids)}</div>${groupRequirementsHTML(item,entry)}${versionDetails(entry,stage)}${otherContinuations(entry,stage)}${childHTML}</div></details>${depth>=3?descendants:''}`;
}
function followUpThread(entry,index){
 const stages=entry.group.stages,stage=stages[index],item=q(stage.ids[0]);
 const label=stage.label||`Step ${index+1} of ${stages.length}`;
 const variants=stage.ids.slice(1).map(q),notes=[...new Set(variants.map(v=>v.note).filter(Boolean))].map(note=>`<p class="quest-note">${formatLocations(note)}</p>`).join('');
 return `<details class="thread-node chain-step" data-step="${item.id}"><summary><span class="step-name"><span class="chain-label">${E(label)} · </span>${E(item.name)}</span><span class="step-level">Lvl ${item.minimum} minimum, ${stage.recommended??item.recommended} suggested</span></summary><div class="thread-body">${stepFields(item)}<div class="step-source">${stage.ids.length>1?'Alternative quest IDs: ':''}${questIdsHTML(stage.ids)}</div>${notes}${index+1<stages.length?`<div class="requirement">Then</div><div class="thread">${followUpThread(entry,index+1)}</div>`:''}</div></details>`;
}
function groupedDetails(entry){
 if(!entry.group)return '';
 const {stages,leadIns=[]}=entry.group;
 const lead=leadIns.length?`<details class="prerequisite-section optional-lead-in"><summary>Optional lead-in${leadIns.length>1?'s':''} <span class="quest-id">${leadIns.length} ${leadIns.length===1?'quest':'quests'}</span></summary><div class="requirement">Optional introduction; not required to pick up the dungeon quest</div><div class="thread">${leadIns.map(id=>(entry.group.leadInTargets?.[id]?`<div class="chain-requirements">Leads to ${chainReference(entry.group.leadInTargets[id])}</div>`:'')+thread(id,0,new Set(),new Set(),new Set(entry.group.stages.flatMap(s=>s.ids)))).join('')}</div></details>`:'';
 if(entry.group.graph){
  const first=stages[0],next=stages.filter(s=>s!==first&&(s.parent===undefined||s.parent===first.ids[0]));
  return versionDetails(entry,first)+lead+(next.length?`<details class="prerequisite-section follow-up-section"><summary>${graphIsLinear(entry.group)?'Follow-up quests':'Chain quests'} <span class="quest-id">${stages.length-1} ${stages.length===2?'step':'steps'}</span></summary><div class="thread">${next.map(stage=>graphThread(entry,stage,stages.indexOf(stage))).join('')}</div></details>`:'');
 }
 const follow=stages.length>1?`<details class="prerequisite-section follow-up-section"><summary>Follow-up quests <span class="quest-id">${stages.length-1} ${stages.length===2?'step':'steps'}</span></summary><div class="thread">${followUpThread(entry,1)}</div></details>`:'';
 return lead+follow;
}
function chainIds(id,seen=new Set()) {if(seen.has(id))return seen;seen.add(id);for(const group of q(id)?.dependencies??[])for(const child of group.ids)chainIds(child,seen);return seen;}
function thread(id,depth,seen,path,excluded=new Set()){
 const item=q(id);if(!item)return '';
 if(excluded.has(id))return `<div class="repeat-reference">In this chain: ${chainReference(id)}</div>`;
 if(path.has(id))return `<p class="repeat-reference">Quest #${id}: this chain refers back to an earlier step.</p>`;
 if(seen.has(id))return `<p class="repeat-reference">${E(item.name)} · Quest #${id} — already detailed above in this chain.</p>`;
 seen.add(id);const next=new Set(path);next.add(id);
 const childHTML=item.dependencies.map(group=>`<div class="requirement">${E(group.requirement)}</div><div class="thread">${group.ids.map(child=>thread(child,depth+1,seen,next,excluded)).join('')}</div>`).join('');
 return `<details class="thread-node" data-step="${id}"><summary><span class="step-name">${E(item.name)}</span><span class="step-level">Lvl ${item.minimum} minimum, ${item.recommended} suggested</span></summary><div class="thread-body"><div class="thread-fields"><div><b>Acquire:</b> ${formatLocations(item.pickup)}</div><div><b>Goal:</b> ${formatLocations(item.goal)}</div><div><b>Deliver to:</b> ${formatLocations(item.delivery)}</div>${item.restrictions?`<div><b>Requirements:</b> ${formatLocations(item.restrictions)}</div>`:''}${item.note?`<div>${formatLocations(item.note)}</div>`:''}</div><a class="step-source" href="${item.url}" target="_blank" rel="noopener noreferrer">Quest #${id} ↗</a>${childHTML}</div></details>`;
}
function prerequisiteHTML(item,excluded=new Set(),title='Prerequisites'){
 if(!item.dependencies.length)return '';
 const seen=new Set(),path=new Set([item.id]),all=new Set();
 function visit(id){if(all.has(id)||excluded.has(id))return;all.add(id);for(const g of q(id)?.dependencies??[])for(const child of g.ids)visit(child);}
 for(const g of item.dependencies)for(const id of g.ids)visit(id);
 return `<details class="prerequisite-section"><summary>${E(title)} <span class="quest-id">${all.size} ${all.size===1?'step':'steps'}</span></summary>${item.dependencies.map(group=>`<div class="requirement">${E(group.requirement)}</div><div class="thread">${group.ids.map(id=>thread(id,0,seen,path,excluded)).join('')}</div>`).join('')}</details>`;
}
function factionLabel(entry){
 const factions=new Set((entry.memberIds??[entry.id]).map(id=>q(id).faction));
 return factions.size>1?E(side)+' / shared quests':factions.has('Both')?'Shared quest':E([...factions][0])+' quest';
}
function card(entry){
 const item=q(entry.id),stages=entry.group?.stages,stage=stages?.[0]??{ids:[item.id]},ids=stage.ids;
 const badge=stages?.length>1?(entry.group.graph&&!graphIsLinear(entry.group)?`${stages.length} quests in chain`:`Step 1 of ${stages.length}`):ids.length>1?`${ids.length} versions`:'';
 const chainBadge=badge?`<span class="chain-label">${badge}</span>`:'';
 return `<article class="quest" id="quest-${entry.id}" data-step-ids="${ids.join(' ')}"><div class="quest-head"><div><h3><a href="${item.url}" target="_blank" rel="noopener noreferrer">${E(item.name)}</a></h3><div class="meta"><span class="pill ${item.faction==='Both'?'shared':''}">${factionLabel(entry)}</span><span class="quest-id">${questIdsHTML(ids)}</span>${chainBadge}${entry.wing?`<span>· ${E(entry.wing)}</span>`:''}</div></div><div class="quest-levels">Lvl ${item.minimum} minimum, ${entry.recommended} suggested</div></div><div class="quest-fields"><div class="field"><span class="field-label">Acquire from</span>${stageValue(stage,'pickup')}</div><div class="field"><span class="field-label">Deliver to</span>${stageValue(stage,'delivery')}</div><div class="field goal"><span class="field-label">Quest goal</span>${stageValue(stage,'goal')}</div></div>${stageRequirements(stage)}${item.note?`<p class="quest-note">${formatLocations(item.note)}</p>`:''}${entry.group?.note?`<p class="quest-note">${E(entry.group.note)}</p>`:''}${entry.group?.graph?groupRequirementsHTML(item,entry)+otherContinuations(entry,stage):prerequisiteHTML(item)}${groupedDetails(entry)}</article>`;
}
const searchCache=new Map();
function searchable(dungeon,entry){const key=dungeon.key+entry.id;if(!searchCache.has(key)){const words=[dungeon.name,dungeon.zone];const ids=new Set();for(const member of entry.memberIds??[entry.id])chainIds(member,ids);for(const id of ids){const a=q(id);words.push(a.name,a.id,a.pickup,a.delivery,a.goal,a.restrictions,a.note);}searchCache.set(key,words.join(' ').toLowerCase());}return searchCache.get(key);}
function matches(dungeon,entry){const items=(entry.memberIds??[entry.id]).map(q);return items.some(item=>item.minimum<=level&&(kind==='all'||kind==='shared'&&item.faction==='Both'||kind==='exclusive'&&item.faction!=='Both'))&&(!query||searchable(dungeon,entry).includes(query));}
function render(){
 const ds=query?data.dungeons:selected==='all'?data.dungeons:data.dungeons.filter(d=>d.key===selected);
 locations.clear();let count=0,sections=[];
 for(const d of ds){const entries=groupedEntries(d).filter(entry=>matches(d,entry));count+=entries.length;if(query&&!entries.length)continue;
 const intro=`<section class="dungeon-section"><div class="dungeon-heading"><div><h2>${E(d.name)}</h2><p>${E(d.zone)} · Suggested full clear ${d.recommended} · ${entries.length} ${entries.length===1?'entry':'entries'}</p></div><span class="level-badge">Levels ${d.low}–${d.high}</span></div>`;
 sections.push(intro+(entries.length?entries.map(card).join(''):`<div class="empty"><h3>${d.quests.length?'No quests match these filters':'No '+E(side)+' quests listed'}</h3>${d.quests.length?'Raise the pickup level or clear the quest filter to show more.':'This dungeon remains in the index for reference. Its current quest records belong to the other faction.'}</div>`)+`</section>`);
 }
 if(!sections.length)sections=[`<div class="empty"><h3>No quests found</h3>Try a quest name, NPC, location, or dungeon. Clear your filters to see the full list.</div>`];
 content.innerHTML=sections.join('');
 status.textContent=query?`${count} matching ${count===1?'entry':'entries'} across all dungeons`:`${count} ${count===1?'entry':'entries'} shown · ${selected==='all'?'All dungeons':selected}`;
 document.querySelectorAll('.dungeon-link').forEach(b=>{const active=b.dataset.dungeon===selected&&!query;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 mobile.value=selected;
}
function choose(value){selected=value;query='';document.querySelector('#search').value='';history.replaceState(null,'',value==='all'?'#all':'#dungeon='+encodeURIComponent(value));render();window.scrollTo({top:0,behavior:'instant'});}
function init(){
 document.addEventListener('click',event=>{
  const button=event.target.closest('.chain-reference');if(!button)return;
  const article=button.closest('.quest'),id=Number(button.dataset.chainTarget);if(!article||!Number.isInteger(id))return;
  const target=article.querySelector(`[data-variant="${id}"]`)??article.querySelector(`[data-step-ids~="${id}"]`)??article.querySelector(`[data-step="${id}"]`)??(article.matches(`[data-step-ids~="${id}"]`)?article:null);
  if(!target)return;for(let node=target;node&&node!==article;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
  target.scrollIntoView({block:'center',behavior:'instant'});target.querySelector('summary')?.focus({preventScroll:true});
 });
 const mainCount=document.querySelector('#main-count');if(mainCount)mainCount.textContent=data.mainCount;
 const total=data.dungeons.reduce((sum,d)=>sum+groupedEntries(d).length,0);
 const all=`<button class="dungeon-link" data-dungeon="all"><span>All dungeons<small>Complete ${E(side)} quest list</small></span><span class="count">${total}</span></button>`;
 nav.innerHTML=all+data.dungeons.map(d=>`<button class="dungeon-link" data-dungeon="${E(d.key)}"><span>${E(d.name)}<small>Levels ${d.low}–${d.high}</small></span><span class="count">${groupedEntries(d).length}</span></button>`).join('');
 mobile.innerHTML=`<option value="all">All dungeons</option>`+data.dungeons.map(d=>`<option value="${E(d.key)}">${E(d.name)} (${groupedEntries(d).length})</option>`).join('');
 nav.addEventListener('click',event=>{const b=event.target.closest('[data-dungeon]');if(b)choose(b.dataset.dungeon);});mobile.addEventListener('change',()=>choose(mobile.value));
 let timer;document.querySelector('#search').addEventListener('input',event=>{clearTimeout(timer);timer=setTimeout(()=>{query=event.target.value.trim().toLowerCase();render();},120);});
 document.querySelector('#level').addEventListener('input',event=>{level=Math.min(60,Math.max(1,Number(event.target.value)||60));render();});
 document.querySelector('#kind').addEventListener('change',event=>{kind=event.target.value;render();});
 document.querySelector('#reset').addEventListener('click',()=>{query='';level=60;kind='all';document.querySelector('#search').value='';document.querySelector('#level').value=60;document.querySelector('#kind').value='all';render();});
 const hash=location.hash.startsWith('#dungeon=')?decodeURIComponent(location.hash.slice(9)):null;
 selected=data.dungeons.some(d=>d.key===hash)?hash:data.dungeons.find(d=>d.quests.length)?.key??'all';
 if(location.hash==='#all')selected='all';render();
}
Promise.all([`data-${side.toLowerCase()}.json?v=7`,'map-registry.json','quest-groups.json?v=7'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Unable to load guide records');return r.json();}))).then(([records,registry,groups])=>{data=records;maps=registry;questGroups=groups;initMaps();init();}).catch(()=>{content.innerHTML='<div class="empty"><h3>The quest records could not load</h3>Reload this page to try again.</div>';status.textContent='Data unavailable';});
