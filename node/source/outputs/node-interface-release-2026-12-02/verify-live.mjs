import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

async function verify() {
const folder = 'outputs/node-interface-release-2026-12-02';
const publication = JSON.parse(fs.readFileSync(folder + '/publication-commit.json'));
const build = JSON.parse(fs.readFileSync(folder + '/build-manifest.json'));
const metadata = process.argv.includes('--metadata');
const expectedCommit = metadata ? JSON.parse(fs.readFileSync(folder + '/metadata-commit.json')).commit : publication.commit;
const runId = process.argv.find(value => /^\d+$/.test(value));
assert.ok(runId, 'Pass the observed GitHub Pages run ID');
const headers = { 'User-Agent': 'NODE-release-verification', 'Cache-Control': 'no-cache' };
const get = async url => {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(45000) });
  assert.equal(response.status, 200, url + ': HTTP status');
  return Buffer.from(await response.arrayBuffer());
};
const pages = JSON.parse((await get(`https://api.github.com/repos/bookskaboo/bookskaboo.github.io/actions/runs/${runId}`)).toString());
assert.equal(pages.head_sha, expectedCommit);
fs.writeFileSync(folder + (metadata ? '/metadata-pages-status.json' : '/pages-status.json'), JSON.stringify(pages, null, 2));
if (pages.status !== 'completed') {
  console.log(JSON.stringify({ status: 'waiting', pages: pages.status, run: pages.html_url }));
  process.exitCode = 2;
  return;
}
assert.equal(pages.conclusion, 'success', 'GitHub Pages deployment failed');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const url = 'https://bookskaboo.github.io/node/';
const html = await get(url);
const expectedHtml = build.files.find(file => file.file === 'index.html');
if (hash(html) !== expectedHtml.sha256) {
  console.log(JSON.stringify({ status: 'waiting', pages: 'success', htmlMatches: false, expected: expectedHtml.sha256, actual: hash(html) }));
  process.exitCode = 2;
  return;
}
const checked = [{ file: 'index.html', bytes: html.length, sha256: hash(html), matches: true }];
const assets = build.files.filter(file => file.file !== 'index.html');
for (let start = 0; start < assets.length; start += 4) {
  await Promise.all(assets.slice(start, start + 4).map(async file => {
    const bytes = await get(url + file.file);
    assert.equal(hash(bytes), file.sha256, 'Live build asset: ' + file.file);
    checked.push({ file: file.file, bytes: bytes.length, sha256: hash(bytes), matches: true });
  }));
}
const previous = JSON.parse(fs.readFileSync('outputs/node-production-release-2026-12-02/build-manifest.json')).files.filter(file => file.file !== 'index.html');
for (let start = 0; start < previous.length; start += 4) {
  await Promise.all(previous.slice(start, start + 4).map(async file => assert.equal(hash(await get(url + file.file)), file.sha256, 'Previous build asset: ' + file.file)));
}
const sourceMetadataVerified = [];
if (metadata) {
  for (const file of ['source/docs/changelog/entries.json', 'source/CHANGELOG.md', 'source/' + folder + '/publication-receipt.json']) {
    const expected = execFileSync('git', ['-C', folder + '/repo', 'show', expectedCommit + ':node/' + file], { maxBuffer: 8e6, windowsHide: true });
    const actual = await get(url + file);
    assert.equal(hash(actual), hash(expected), 'Live publication metadata: ' + file);
    sourceMetadataVerified.push({ file, sha256: hash(actual), matches: true });
  }
}
const receipt = { commit: publication.commit, deploymentCommit: expectedCommit, base: publication.parent, tree: publication.tree, url, verifiedAt: new Date().toISOString(),
  pagesRun: { id: pages.id, url: pages.html_url, status: pages.status, conclusion: pages.conclusion },
  matchedRuntimeFiles: build.files.length, previousAssetUrlsVerified: previous.length, files: build.files, checked,
  sourceMetadataVerified,
  tests: { workspace: publication.workspaceTests, candidate: publication.candidateTests },
  limits: ['Exact /node/ interface candidate tested, displayed seconds capped at hundredths; unrelated Mods work excluded.', 'Browser recipe coverage uses an isolated developer-assisted QA slot and synthetic actual-component fixture. No full-campaign, balance/comprehension/performance claim.'],
};
fs.writeFileSync(folder + (metadata ? '/metadata-publication-receipt.json' : '/publication-receipt.json'), JSON.stringify(receipt, null, 2));
console.log(JSON.stringify({ status: 'verified', commit: receipt.commit, deploymentCommit: receipt.deploymentCommit, pages: pages.html_url, buildFiles: checked.length, previousAssets: previous.length }));
}
await verify();
