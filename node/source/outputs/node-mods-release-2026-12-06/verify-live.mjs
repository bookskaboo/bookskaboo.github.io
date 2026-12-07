import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const folder='outputs/node-mods-release-2026-12-06',repo=folder+'/candidate';
const build=JSON.parse(fs.readFileSync(folder+'/build-manifest.json'));
const preflight=JSON.parse(fs.readFileSync(folder+'/preflight-report.json'));
const git=(...args)=>execFileSync('git',['-C',repo,...args],{windowsHide:true,maxBuffer:32e6});
const hash=b=>createHash('sha256').update(b).digest('hex');
const runtimeCommit='824bf2bacf613638a352bea009ec9f4099615813';
const metadata=process.argv.includes('--metadata'),commit=metadata?git('rev-parse','HEAD').toString().trim():runtimeCommit;
const runId=process.argv.find(a=>/^\d+$/.test(a));assert.ok(runId,'Pass observed Pages run ID');
const get=async url=>{const r=await fetch(url,{headers:{'User-Agent':'NODE-release-verification','Cache-Control':'no-cache'},signal:AbortSignal.timeout(45000)});assert.equal(r.status,200,url);return Buffer.from(await r.arrayBuffer());};
async function main(){
const pages=JSON.parse((await get('https://api.github.com/repos/bookskaboo/bookskaboo.github.io/actions/runs/'+runId)).toString());
assert.equal(pages.head_sha,commit);fs.writeFileSync(folder+(metadata?'/metadata-pages-status.json':'/pages-status.json'),JSON.stringify(pages,null,2)+'\n');
if(pages.status!=='completed'){console.log(JSON.stringify({status:'waiting',pages:pages.status,run:pages.html_url}));process.exitCode=2;return;}
assert.equal(pages.conclusion,'success');
const url='https://bookskaboo.github.io/node/',html=await get(url),expected=build.files.find(f=>f.file==='index.html');
if(hash(html)!==expected.sha256){console.log(JSON.stringify({status:'waiting',pages:'success',htmlMatches:false}));process.exitCode=2;return;}
const checked=[{file:'index.html',sha256:hash(html),matches:true}];
const assets=build.files.filter(f=>f.file!=='index.html');
for(let i=0;i<assets.length;i+=4)await Promise.all(assets.slice(i,i+4).map(async f=>{const b=await get(url+f.file);assert.equal(hash(b),f.sha256,f.file);checked.push({file:f.file,bytes:b.length,sha256:hash(b),matches:true});}));
const previous=JSON.parse(fs.readFileSync('outputs/node-interface-release-2026-12-02/build-manifest.json')).files.filter(f=>f.file!=='index.html');
for(let i=0;i<previous.length;i+=4)await Promise.all(previous.slice(i,i+4).map(async f=>assert.equal(hash(await get(url+f.file)),f.sha256,'Previous asset '+f.file)));
const sourceMetadataVerified=[];
if(metadata)for(const f of ['source/docs/changelog/entries.json','source/CHANGELOG.md','source/'+folder+'/publication-receipt.json']){
 const expected=git('show',commit+':node/'+f),actual=await get(url+f);assert.equal(hash(actual),hash(expected),f);sourceMetadataVerified.push({file:f,sha256:hash(actual),matches:true});
}
const receipt={commit:runtimeCommit,deploymentCommit:commit,base:preflight.base,tree:git('rev-parse',runtimeCommit+'^{tree}').toString().trim(),url,verifiedAt:new Date().toISOString(),pagesRun:{id:pages.id,url:pages.html_url,status:pages.status,conclusion:pages.conclusion},matchedRuntimeFiles:checked.length,previousAssetUrlsVerified:previous.length,retainedAssets:preflight.retainedAssets,files:build.files,checked,sourceMetadataVerified,tests:{workspace:preflight.workspaceTests,candidate:preflight.candidateTests},limits:['Mods functional and compatibility checks, not campaign balance or performance.','Prior actual-component fixture covers desktop/narrow and all eight categories; final game smoke covers edit/review/apply and Dev Source exclusion on a separate local origin.']};
fs.writeFileSync(folder+(metadata?'/metadata-publication-receipt.json':'/publication-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
fs.writeFileSync(folder+'/publication-commit.json',JSON.stringify({commit:runtimeCommit,parent:preflight.base,tree:receipt.tree,repository:preflight.repository,destination:preflight.destination,changedFiles:preflight.changedFiles,workspaceTests:preflight.workspaceTests,candidateTests:preflight.candidateTests},null,2)+'\n');
console.log(JSON.stringify({status:'verified',commit:runtimeCommit,deploymentCommit:commit,buildFiles:checked.length,previousAssets:previous.length,pages:pages.html_url}));
}
await main();
