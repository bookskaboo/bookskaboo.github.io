import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const folder = path.resolve('outputs/node-interface-release-2026-12-02');
const repo = path.join(folder, 'repo'), source = path.join(repo, 'node/source');
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', windowsHide: true }).trim();
assert.equal(git('status', '--porcelain'), '');
const base = git('rev-parse', 'HEAD');
assert.equal(base, git('rev-parse', 'origin/main'));
const files = ['efficiencyUpgradeDescription.ts', 'NodeInspector.tsx', 'NodeRecipePicker.tsx', 'recipeGuide.ts', 'recipePresentation.ts', 'RecipesPanel.tsx', 'researchPresentation.ts', 'ResearchProjectDetail.tsx', 'efficiencyPresentation.test.tsx'].map(file => 'src/ui/' + file);
for (const file of files) fs.copyFileSync(file, path.join(source, file));
fs.cpSync('previews/efficiency-info', path.join(source, 'previews/efficiency-info'), { recursive: true });
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const edit = (file, transform) => fs.writeFileSync(path.join(source, file), transform(read(path.join(source, file))));
function paragraph(file, starts) { const result = read(file).split('\n\n').find(p => p.startsWith(starts)); assert.ok(result, starts); return result; }
edit('docs/systems/efficiency.md', text => {
  const section = read('docs/systems/efficiency.md').split('## Upgrade comparisons and displayed times\n')[1].split('## Implementation and checks')[0];
  return text.includes('## Upgrade comparisons and displayed times') ? text.replace(/## Upgrade comparisons and displayed times[\s\S]*?(?=## Implementation and checks)/, '## Upgrade comparisons and displayed times\n' + section) : text.replace('## Implementation and checks', '## Upgrade comparisons and displayed times\n' + section + '## Implementation and checks');
});
edit('docs/systems/recipes.md', text => {
  const p = paragraph('docs/systems/recipes.md', 'Recipe cards and their hover text');
  return text.includes('Recipe cards and their hover text') ? text.replace(/Recipe cards and their hover text[^\n]*/, p) : text.replace('The catalog\'s seconds', p + '\n\nThe catalog\'s seconds');
});
edit('docs/node-ui-style-guide.md', text => {
  const first = paragraph('docs/node-ui-style-guide.md', 'Show machine upgrades as sequential local ranks');
  const second = paragraph('docs/node-ui-style-guide.md', 'Recipe cards, hover text');
  assert.ok(text.includes('Show machine upgrades as sequential local ranks'));
  text = text.replace(/Show machine upgrades as sequential local ranks[^\n]*/, first);
  return text.includes('Recipe cards, hover text') ? text.replace(/Recipe cards, hover text[^\n]*/, second) : text.replace(first, first + '\n\n' + second);
});
edit('docs/typography-style-review.md', text => {
  const local = read('docs/typography-style-review.md');
  const end = local.indexOf('\n## ', local.indexOf('## Current-to-next upgrades') + 3);
  const reviewed = local.slice(local.indexOf('## Hundredth-second display precision'), end);
  return text.replace('# NODE Typography Style Review\n\n', '# NODE Typography Style Review\n\n' + reviewed + '\n\n');
});
const historyPath = path.join(source, 'docs/changelog/entries.json');
const history = JSON.parse(fs.readFileSync(historyPath));
const localHistory = JSON.parse(fs.readFileSync('docs/changelog/entries.json'));
if (!history.entries.some(e => e.id === 'NODE-0867')) history.entries.push(localHistory.entries.find(e => e.id === 'NODE-0867'));
fs.writeFileSync(historyPath, JSON.stringify(history, null, 2) + '\n');
// Keep the already-published exact public text bytes when copying into the build.
fs.writeFileSync(path.join(source, 'public/AUDIO-CREDITS.txt'), execFileSync('git', ['-C', repo, 'show', 'HEAD:node/source/public/AUDIO-CREDITS.txt'], { windowsHide: true }));
const manifest = { base, repository: 'bookskaboo/bookskaboo.github.io', destination: 'refs/heads/main', scope: 'NODE-0867 interface implementation, requested hundredth-second display precision, actual-component author browser fixture and targeted documentation; existing production/runtime rules retained.', files: Object.fromEntries(files.map(file => [file, createHash('sha256').update(fs.readFileSync(path.join(source, file))).digest('hex')])) };
fs.writeFileSync(path.join(folder, 'source-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ base, interfaceFiles: files.length, fixture: 'previews/efficiency-info' }));
