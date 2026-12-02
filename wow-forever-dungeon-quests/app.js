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
  const id=group.stages[0].ids[0],original=dungeon.quests.find(entry=>entry.id===id);
  const stages=group.stages.map(stage=>({...stage,recommended:dungeon.quests.find(entry=>stage.ids.includes(entry.id))?.recommended??q(stage.ids[0]).recommended}));
  entries.push({...original,id,recommended:original?.recommended??q(id).recommended,group:{...group,stages},memberIds});
 }
 for(const entry of dungeon.quests)if(!claimed.has(entry.id))entries.push(entry);
 return entries.sort((a,b)=>q(a.id).minimum-q(b.id).minimum||a.recommended-b.recommended||q(a.id).name.localeCompare(q(b.id).name)||a.id-b.id);
}
function questIdsHTML(ids){return ids.map(id=>`<a class="quest-id" href="${q(id).url}" target="_blank" rel="noopener noreferrer">#${id}</a>`).join(' · ');}
function stepFields(item){return `<div class="thread-fields"><div><b>Acquire:</b> ${formatLocations(item.pickup)}</div><div><b>Goal:</b> ${formatLocations(item.goal)}</div><div><b>Deliver to:</b> ${formatLocations(item.delivery)}</div>${item.restrictions?`<div><b>Requirements:</b> ${formatLocations(item.restrictions)}</div>`:''}${item.note?`<div>${formatLocations(item.note)}</div>`:''}</div>`;}
function followUpThread(entry,index){
 const stages=entry.group.stages,stage=stages[index],item=q(stage.ids[0]);
 const label=stage.label||`Step ${index+1} of ${stages.length}`;
 const variants=stage.ids.slice(1).map(q),notes=[...new Set(variants.map(v=>v.note).filter(Boolean))].map(note=>`<p class="quest-note">${formatLocations(note)}</p>`).join('');
 return `<details class="thread-node chain-step" data-step="${item.id}"><summary><span class="step-name"><span class="chain-label">${E(label)} · </span>${E(item.name)}</span><span class="step-level">Lvl ${item.minimum} minimum, ${stage.recommended??item.recommended} suggested</span></summary><div class="thread-body">${stepFields(item)}<div class="step-source">${stage.ids.length>1?'Alternative quest IDs: ':''}${questIdsHTML(stage.ids)}</div>${notes}${index+1<stages.length?`<div class="requirement">Then</div><div class="thread">${followUpThread(entry,index+1)}</div>`:''}</div></details>`;
}
function groupedDetails(entry){
 if(!entry.group)return '';
 const {stages,leadIns=[]}=entry.group;
 const lead=leadIns.length?`<details class="prerequisite-section optional-lead-in"><summary>Optional lead-in <span class="quest-id">${leadIns.length} ${leadIns.length===1?'quest':'quests'}</span></summary><div class="requirement">Optional introduction; not required to pick up the dungeon quest</div><div class="thread">${leadIns.map(id=>thread(id,0,new Set(),new Set())).join('')}</div></details>`:'';
 const follow=stages.length>1?`<details class="prerequisite-section follow-up-section"><summary>Follow-up quests <span class="quest-id">${stages.length-1} ${stages.length===2?'step':'steps'}</span></summary><div class="thread">${followUpThread(entry,1)}</div></details>`:'';
 return lead+follow;
}
function chainIds(id,seen=new Set()) {if(seen.has(id))return seen;seen.add(id);for(const group of q(id)?.dependencies??[])for(const child of group.ids)chainIds(child,seen);return seen;}
function thread(id,depth,seen,path){
 const item=q(id);if(!item)return '';
 if(path.has(id))return `<p class="repeat-reference">Quest #${id}: this chain refers back to an earlier step.</p>`;
 if(seen.has(id))return `<p class="repeat-reference">${E(item.name)} · Quest #${id} — already detailed above in this chain.</p>`;
 seen.add(id);const next=new Set(path);next.add(id);
 const childHTML=item.dependencies.map(group=>`<div class="requirement">${E(group.requirement)}</div><div class="thread">${group.ids.map(child=>thread(child,depth+1,seen,next)).join('')}</div>`).join('');
 return `<details class="thread-node" data-step="${id}"><summary><span class="step-name">${E(item.name)}</span><span class="step-level">Lvl ${item.minimum} minimum, ${item.recommended} suggested</span></summary><div class="thread-body"><div class="thread-fields"><div><b>Acquire:</b> ${formatLocations(item.pickup)}</div><div><b>Goal:</b> ${formatLocations(item.goal)}</div><div><b>Deliver to:</b> ${formatLocations(item.delivery)}</div>${item.restrictions?`<div><b>Requirements:</b> ${formatLocations(item.restrictions)}</div>`:''}${item.note?`<div>${formatLocations(item.note)}</div>`:''}</div><a class="step-source" href="${item.url}" target="_blank" rel="noopener noreferrer">Quest #${id} ↗</a>${childHTML}</div></details>`;
}
function prerequisiteHTML(item){
 if(!item.dependencies.length)return '';
 const seen=new Set(),path=new Set([item.id]),all=chainIds(item.id);all.delete(item.id);
 return `<details class="prerequisite-section"><summary>Prerequisites <span class="quest-id">${all.size} ${all.size===1?'step':'steps'}</span></summary>${item.dependencies.map(group=>`<div class="requirement">${E(group.requirement)}</div><div class="thread">${group.ids.map(id=>thread(id,0,seen,path)).join('')}</div>`).join('')}</details>`;
}
function card(entry){
 const item=q(entry.id),stages=entry.group?.stages,ids=stages?.[0].ids??[item.id];
 const chainBadge=stages?.length>1?`<span class="chain-label">Step 1 of ${stages.length}</span>`:'';
 return `<article class="quest" id="quest-${entry.id}"><div class="quest-head"><div><h3><a href="${item.url}" target="_blank" rel="noopener noreferrer">${E(item.name)}</a></h3><div class="meta"><span class="pill ${item.faction==='Both'?'shared':''}">${item.faction==='Both'?'Shared quest':E(item.faction)+' quest'}</span><span class="quest-id">${questIdsHTML(ids)}</span>${chainBadge}${entry.wing?`<span>· ${E(entry.wing)}</span>`:''}</div></div><div class="quest-levels">Lvl ${item.minimum} minimum, ${entry.recommended} suggested</div></div><div class="quest-fields"><div class="field"><span class="field-label">Acquire from</span>${formatLocations(item.pickup)}</div><div class="field"><span class="field-label">Deliver to</span>${formatLocations(item.delivery)}</div><div class="field goal"><span class="field-label">Quest goal</span>${formatLocations(item.goal)}</div></div>${item.restrictions?`<p class="quest-note">${formatLocations(item.restrictions)}</p>`:''}${item.note?`<p class="quest-note">${formatLocations(item.note)}</p>`:''}${entry.group?.note?`<p class="quest-note">${E(entry.group.note)}</p>`:''}${prerequisiteHTML(item)}${groupedDetails(entry)}</article>`;
}
const searchCache=new Map();
function searchable(dungeon,entry){const key=dungeon.key+entry.id;if(!searchCache.has(key)){const words=[dungeon.name,dungeon.zone];const ids=new Set();for(const member of entry.memberIds??[entry.id])chainIds(member,ids);for(const id of ids){const a=q(id);words.push(a.name,a.id,a.pickup,a.delivery,a.goal,a.restrictions,a.note);}searchCache.set(key,words.join(' ').toLowerCase());}return searchCache.get(key);}
function matches(dungeon,entry){const item=q(entry.id);return item.minimum<=level&&(kind==='all'||kind==='shared'&&item.faction==='Both'||kind==='exclusive'&&item.faction!=='Both')&&(!query||searchable(dungeon,entry).includes(query));}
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
Promise.all([`data-${side.toLowerCase()}.json?v=6`,'map-registry.json','quest-groups.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Unable to load guide records');return r.json();}))).then(([records,registry,groups])=>{data=records;maps=registry;questGroups=groups;initMaps();init();}).catch(()=>{content.innerHTML='<div class="empty"><h3>The quest records could not load</h3>Reload this page to try again.</div>';status.textContent='Data unavailable';});
