import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const folder=path.resolve('outputs/node-interface-release-2026-12-02'), repo=path.join(folder,'repo'),source=path.join(repo,'node/source'),dist=path.join(source,'dist');
const git=(...args)=>execFileSync('git',['-c','core.safecrlf=false','-C',repo,...args],{maxBuffer:128e6,windowsHide:true});
const text=(...args)=>git(...args).toString().trim(),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const walk=(root,dir='')=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>{assert.ok(!e.isSymbolicLink());const p=path.join(dir,e.name);return e.isDirectory()?walk(root,p):[p.replaceAll('\\','/')];});
const manifest=JSON.parse(fs.readFileSync(path.join(folder,'source-manifest.json')));assert.equal(text('rev-parse','HEAD'),manifest.base);
const tests=Object.fromEntries(['workspace','candidate','focused'].map(n=>[n,JSON.parse(fs.readFileSync(path.join(folder,n+'-tests.json')))]));
for(const r of Object.values(tests)){assert.equal(r.success,true);assert.equal(r.numFailedTests,0);}
const browser=Object.fromEntries(['game','fixture'].map(n=>[n,JSON.parse(fs.readFileSync(path.join(folder,n+'-verification.json')))]));
for(const r of Object.values(browser)){assert.ok(Object.values(r.checks).every(Boolean));assert.equal(r.consoleEntries.length,0);}
for(const [file,expected] of Object.entries(manifest.files))assert.equal(hash(fs.readFileSync(path.join(source,file))),expected,file);
const build=walk(dist).map(file=>{const bytes=fs.readFileSync(path.join(dist,file)),target=path.join(repo,'node',file);assert.ok(target.startsWith(path.join(repo,'node')+path.sep));fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);return{file,bytes:bytes.length,sha256:hash(bytes)};});
assert.ok(fs.readFileSync(path.join(dist,'index.html'),'utf8').includes('/node/assets/'));
const browserScript=browser.game.guide.scripts.find(s=>s.includes('/node/assets/index-'));assert.ok(browserScript&&build.some(f=>browserScript.endsWith('/'+f.file)),'Browser-tested entry matches build');
fs.writeFileSync(path.join(folder,'build-manifest.json'),JSON.stringify({base:'/node/',files:build},null,2)+'\n');
const evidence=path.join(source,'outputs/node-interface-release-2026-12-02');fs.mkdirSync(evidence,{recursive:true});
for(const file of fs.readdirSync(folder).filter(f=>/\.(json|jpg|mjs)$/.test(f)))fs.copyFileSync(path.join(folder,file),path.join(evidence,file));
git('add','-A','--','node');git('add','-f','--','node/source/dist');
const changed=text('diff','--cached','--name-only').split('\n').filter(Boolean);assert.ok(changed.length&&changed.every(f=>f.startsWith('node/')));
const runtimeChanges=changed.filter(f=>f.startsWith('node/source/src/'));assert.deepEqual(runtimeChanges.sort(),Object.keys(manifest.files).map(f=>'node/source/'+f).sort());
for(const f of build){assert.equal(hash(git('show',':node/'+f.file)),f.sha256,'Runtime stage '+f.file);assert.equal(hash(git('show',':node/source/dist/'+f.file)),f.sha256,'Source dist '+f.file);}
const archiveRoot='scripts/archive/progression-proposal/',archive=JSON.parse(fs.readFileSync(path.join(source,archiveRoot,'manifest.json')));for(const f of archive.files)assert.equal(hash(git('show',':node/source/'+archiveRoot+f.path)),f.sha256);
// Matching Git object IDs establish byte identity without one child process per old asset.
const oldAssets=text('ls-tree','-r',manifest.base,'--','node/assets').split('\n').filter(Boolean).map(l=>{const [meta,file]=l.split('\t');return{file,oid:meta.split(' ')[2]};});
const staged=new Map(text('ls-files','-s','--','node/assets').split('\n').map(l=>{const[meta,file]=l.split('\t');return[file,meta.split(' ')[1]];}));
for(const f of oldAssets)assert.equal(staged.get(f.file),f.oid,'Previous asset altered '+f.file);
const report={preparedAt:new Date().toISOString(),base:manifest.base,tree:text('write-tree'),repository:manifest.repository,destination:manifest.destination,changedFiles:changed,buildFiles:build.length,runtimeChanges,retainedAssets:oldAssets.length,workspaceTests:{passed:tests.workspace.numPassedTests,failed:0,skipped:tests.workspace.numPendingTests},candidateTests:{passed:tests.candidate.numPassedTests,failed:0,skipped:tests.candidate.numPendingTests},browserChecks:Object.fromEntries(Object.entries(browser).map(([n,r])=>[n,r.checks])),limits:['Display and interaction checks, not campaign balance/comprehension/performance.','Narrow recipe guide uses existing horizontal row scrolling.','Concurrent unrelated workspace Mods changes excluded.']};
fs.writeFileSync(path.join(folder,'preflight-report.json'),JSON.stringify(report,null,2)+'\n');fs.copyFileSync(path.join(folder,'preflight-report.json'),path.join(evidence,'preflight-report.json'));git('add','--','node/source/outputs/node-interface-release-2026-12-02/preflight-report.json');
console.log(JSON.stringify({base:report.base,changes:changed.length,buildFiles:report.buildFiles,retainedAssets:report.retainedAssets,tests:report.candidateTests}));
