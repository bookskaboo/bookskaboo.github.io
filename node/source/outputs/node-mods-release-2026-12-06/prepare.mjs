import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const folder=path.resolve('outputs/node-mods-release-2026-12-06');
const repo=path.join(folder,'candidate'),source=path.join(repo,'node/source');
const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',windowsHide:true,maxBuffer:32e6}).trim();
const read=f=>fs.readFileSync(f,'utf8').replaceAll('\r\n','\n');
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const walk=(root,dir='')=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>{assert.ok(!e.isSymbolicLink());const f=path.join(dir,e.name);return e.isDirectory()?walk(root,f):[f.replaceAll('\\','/')];});
function finishDocs(){
 for(const n of ['efficiency','research']){
  const f='docs/systems/'+n+'.md',paragraph=read(f).split('\n\n').find(p=>p.startsWith('Applied [Mods]'));assert.ok(paragraph);
  const original=git('show','HEAD:node/source/'+f).replaceAll('\r\n','\n')+'\n';
  const result=original.replace(/(\[System index\][^\n]*\n)/,'$1\n'+paragraph+'\n');
  assert.ok(result.includes('[System index]')&&result.includes(paragraph));fs.writeFileSync(path.join(source,f),result);
 }
}
if(process.argv.includes('--finish-docs')){finishDocs();process.exit(0);}
const base=git('rev-parse','HEAD');assert.equal(base,git('rev-parse','origin/main'));
const localChanged=walk('src').filter(f=>!fs.existsSync(path.join(source,'src',f))||read(path.join('src',f))!==read(path.join(source,'src',f))).map(f=>'src/'+f);
const alreadyCopied=[...git('diff','--name-only','HEAD','--','node/source/src').split('\n'),...git('ls-files','--others','--exclude-standard','--','node/source/src').split('\n')].filter(Boolean).map(f=>f.slice('node/source/'.length));
const changed=[...new Set([...localChanged,...alreadyCopied])].sort();
assert.equal(changed.length,45,'Reviewed Mods source set changed');
for(const f of changed){fs.mkdirSync(path.dirname(path.join(source,f)),{recursive:true});fs.copyFileSync(f,path.join(source,f));}

// Copy only Mods documentation; retain unrelated local progression proposals.
const docs=['docs/mods.md','docs/systems/mods.md','docs/node-ui-style-guide.md','docs/typography-style-review.md',
...['architecture-and-simulation','production-nodes','fluids','bots-and-attack-power','roads-and-vehicles','storage-and-inventory','connections-and-routing','encounters-and-obstructions','landmarks','map-nodes-and-exploration','sustainability-and-recovery','recipes','saves-and-compatibility'].map(n=>'docs/systems/'+n+'.md')];
for(const f of docs)fs.copyFileSync(f,path.join(source,f));
finishDocs();
// The only Mods change in the shared review register is SR-15's resolved row.
const review='docs/reviews/system-review-temporary.md';
const localRow=read(review).split('\n').find(l=>l.startsWith('| [SR-15]'));assert.ok(localRow);
const localSection=read(review).split('### SR-15 Mod recovery control\n')[1].split('\n### ')[0];assert.ok(localSection);
fs.writeFileSync(path.join(source,review),read(path.join(source,review)).replace(/^\| \[SR-15\][^\n]*/m,localRow).replace(/### SR-15 Mod recovery control\n[\s\S]*?(?=\n### )/,'### SR-15 Mod recovery control\n'+localSection));
const local=JSON.parse(fs.readFileSync('docs/changelog/entries.json'));
const hp=path.join(source,'docs/changelog/entries.json'),history=JSON.parse(fs.readFileSync(hp));
const shipped=['NODE-0883','NODE-0886','NODE-0888'],records=[...shipped,'NODE-0887'];
for(const id of records){assert.ok(!history.entries.some(e=>e.id===id));const entry=local.entries.find(e=>e.id===id);assert.ok(entry);history.entries.push(entry);}
history.entries.find(e=>e.id==='NODE-0784').state='superseded';
history.entries.sort((a,b)=>Number(a.id.slice(5))-Number(b.id.slice(5)));
fs.writeFileSync(hp,JSON.stringify(history,null,2)+'\n');
const evidence='outputs/mods-review-2026-12-02';
fs.mkdirSync(path.join(source,evidence),{recursive:true});
const retained=fs.readdirSync(evidence).filter(f=>/\.(json|jpg|tsx?|html)$/.test(f));
for(const f of retained)fs.copyFileSync(path.join(evidence,f),path.join(source,evidence,f));
// Restore missing local historical logs from their exact already-published bytes.
const restored=[];
for(const entry of local.entries)for(const f of entry.evidence??[]){if(!fs.existsSync(f)&&fs.existsSync(path.join(source,f))){fs.mkdirSync(path.dirname(f),{recursive:true});fs.copyFileSync(path.join(source,f),f);restored.push({file:f,sha256:hash(f)});}}
// Public text bytes must agree with the current release, regardless of checkout EOL conversion.
fs.writeFileSync(path.join(source,'public/AUDIO-CREDITS.txt'),execFileSync('git',['-C',repo,'show','HEAD:node/source/public/AUDIO-CREDITS.txt'],{windowsHide:true}));
const manifest={base,repository:'bookskaboo/bookskaboo.github.io',destination:'refs/heads/main',shipped,review:'NODE-0887',scope:'Reviewed Mods refresh, Dev Source exclusion and expanded controls. Preserve current published interface and unrelated website files; exclude unrelated local progression/audio/planning work.',files:Object.fromEntries(changed.map(f=>[f,hash(path.join(source,f))])),docs:[...docs,'docs/systems/efficiency.md','docs/systems/research.md',review],retainedEvidence:retained,restoredHistoricalEvidence:restored};
fs.writeFileSync(path.join(folder,'source-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({base,sourceFiles:changed.length,docs:manifest.docs.length,restoredHistoricalLogs:restored.length,shipped}));
