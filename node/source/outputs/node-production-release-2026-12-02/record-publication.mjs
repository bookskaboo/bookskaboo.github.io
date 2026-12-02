import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const folder = 'outputs/node-production-release-2026-12-02';
const source = folder + '/repo/node/source';
const receipt = JSON.parse(fs.readFileSync(folder + '/publication-receipt.json'));
const preflight = JSON.parse(fs.readFileSync(folder + '/preflight-report.json'));
assert.equal(receipt.pagesRun.conclusion, 'success');
assert.ok(receipt.checked.every(file => file.matches));
assert.equal(receipt.matchedRuntimeFiles, 32);
const releaseId = receipt.commit.slice(0, 7);
const entry = {
  id: 'NODE-0882', date: '2026-12-02', dateBasis: 'chat', kind: 'changed', state: 'implemented', delivery: 'published', publishedBy: releaseId,
  title: 'Publish and verify the tested recipe-production maintenance release',
  summary: 'Publish the focused recipe refactor and exact archive-byte preservation to live NODE, preserving the current live interface and previous assets.',
  topics: ['Publishing', 'Production', 'Testing', 'Documentation'], sources: ['local-code'],
  details: [
    `Fast-forward bookskaboo/bookskaboo.github.io main from ${receipt.base} to ${receipt.commit}; all 60 changed paths are under node/. Only the three declared simulation runtime files and their new regression suite change under src/. Matching /node/ build and source are included.`,
    'Separate unpublished workspace efficiency/interface changes are excluded. Build the production-maintenance overlay on current remote main, retaining its existing UI/package and unrelated website work.',
    'Preserve four historical compiler/input files by their existing manifest bytes and explicit Git attributes. Repair checkout line-ending conversion without changing the historical manifest. Normalize the copied audio-credit text back to its committed source bytes before building.',
    'Workspace rerun passes 2,582 tests with one existing skip; exact release candidate passes all 1,777 tests. Retain the initial two load-related workspace timeouts and the initial archive checksum failure in raw evidence; final reruns pass.',
    'The exact /node/ candidate loads the isolated paid-work QA slot through normal Save/Load, completes the paid Coolant work, stops at the output limit and continues ordinary Charcoal/Plate production. Audio remains muted; no captured warnings/errors. Advanced supply/access is developer-assisted functional evidence.',
    `GitHub Pages run ${receipt.pagesRun.id} succeeds. Normal live HTML and all 31 new-build assets match SHA-256, and 31 preceding-build assets also match. All 212 pre-existing node/assets files remain byte-identical in the commit. Record publication only after these checks.`
  ],
  evidence: [folder + '/publication-receipt.json', folder + '/preflight-report.json', folder + '/source-manifest.json', folder + '/build-manifest.json', folder + '/candidate-retest.json', folder + '/browser-smoke.json', 'outputs/production-maintenance-2026-12-02/comparison.json', 'docs/systems/testing-and-publishing.md'],
  validation: 'Workspace: 2,582 passed, one existing skip; exact candidate: 1,777 passed, no failures/skips. TypeScript/site build, catalog freshness/local links, changelog checks, staged runtime/source-build hashes, exact archived manifest bytes and NODE-only scope pass. Exact candidate browser checks pass with mute retained and no captured warnings/errors. Pages succeeds; normal live HTML plus all 31 build assets and 31 prior assets match SHA-256. No full-campaign, normal-play balance or performance claim. Publication-history metadata is prepared only after confirmed runtime deployment.'
};
const release = { id: releaseId, date: '2026-12-02', title: 'Tested recipe-production maintenance', commit: receipt.commit,
  url: 'https://github.com/bookskaboo/bookskaboo.github.io/commit/' + receipt.commit,
  notes: 'NODE-only fast-forward; focused production refactor and verbatim archive preservation. Exact candidate passes 1,777 tests; workspace rerun passes 2,582 with one existing skip. Pages and all 32 build files verified by SHA-256; prior assets retained. Separate unpublished UI changes excluded.' };
for (const root of ['.', source]) {
  const file = path.join(root, 'docs/changelog/entries.json');
  const history = JSON.parse(fs.readFileSync(file));
  assert.ok(!history.entries.some(existing => existing.id === entry.id));
  assert.ok(!history.releases.some(existing => existing.id === releaseId));
  for (const id of ['NODE-0879', 'NODE-0881']) {
    const shipped = history.entries.find(existing => existing.id === id);
    assert.equal(shipped.delivery, 'local');
    shipped.delivery = 'published';
    shipped.publishedBy = releaseId;
  }
  history.entries.push(entry);
  history.releases.unshift(release);
  fs.writeFileSync(file, JSON.stringify(history, null, 2) + '\n');
  const doc = path.join(root, 'docs/systems/testing-and-publishing.md');
  const text = fs.readFileSync(doc, 'utf8');
  const anchor = 'Verification should match the change: catalog consistency, simulation behavior, browser interaction, normal-play balance and live publication establish different things. Keep those claims separate in history and reports.';
  assert.ok(text.includes(anchor));
  fs.writeFileSync(doc, text.replace(anchor, anchor + `\n\nThe [production-maintenance publication receipt](../../${folder}/publication-receipt.json) binds NODE-0882 to confirmed live commit ${releaseId}. Its [preflight](../../${folder}/preflight-report.json) records the exact focused production overlay, the 1,777-test release candidate, 2,582-test workspace rerun and muted /node/ browser checks. Live HTML and all 31 new-build assets matched SHA-256; 31 preceding assets were also verified. Separate unpublished workspace interface changes remain excluded. This confirms delivery, not campaign balance or performance.`));
}
const evidence = path.join(source, folder);
fs.mkdirSync(evidence, { recursive: true });
for (const file of ['publication-receipt.json', 'publication-commit.json', 'preflight-report.json', 'source-manifest.json', 'build-manifest.json', 'candidate-retest.json', 'candidate-tests.json', 'browser-smoke.json', 'verify-live.mjs', 'record-publication.mjs']) fs.copyFileSync(path.join(folder, file), path.join(evidence, file));
fs.writeFileSync(folder + '/publication-history.json', JSON.stringify({ id: entry.id, releaseId, commit: receipt.commit, shipped: ['NODE-0879', 'NODE-0881'] }, null, 2));
console.log(JSON.stringify({ id: entry.id, releaseId, matchedBuildFiles: receipt.matchedRuntimeFiles, candidateTests: preflight.candidateTests }));
