'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8').replace(/\r\n/g,'\n');
const goldenTreeAsset = 'assets/golden-tree.webp';
const goldenTreeData = 'data:image/webp;base64,' + fs.readFileSync(path.join(root,goldenTreeAsset)).toString('base64');
const assetTypes={png:'image/png',webp:'image/webp',svg:'image/svg+xml',wav:'audio/wav'};
const inlineBookAssets=source=>source.replace(/assets\/history-book\/[\w.-]+\.(webp|png|svg|wav)\b/g,
  (name,type)=>'data:'+assetTypes[type]+';base64,'+fs.readFileSync(path.join(root,name)).toString('base64'));
const readScript = name => {
  const source = read(name);
  if (name !== 'sandbox-view.js') return source;
  assert.ok(source.includes("'" + goldenTreeAsset + "'"));
  return source.replace("'" + goldenTreeAsset + "'", "'" + goldenTreeData + "'");
};
// Keep the observation helpers with the view in the standalone script layout.
const bundles = ['historical-cards.js','arena-abilities.js','world.js','history-book-data.js','card-provider.js','combat-sim.js','arena-maps.js','battle-abilities.js','world-conflict.js','arena-sim.js','pve.js','sandbox.js','kingdom.js','living-world.js','sandbox-audio.js',['world-observation.js','sandbox-view.js'],['book-page-motion.js','history-book.js'],'world-backup.js',['world-abilities.js','minigame-registry.js','game.js'],'compact-observer.js'];
const sources = bundles.map(bundle => [].concat(bundle).map(readScript).join('\n'));
const css = read('style.css');

let html = read('index.html').replace(/  <link rel="stylesheet" href="style\.css">/,() => '  <style>\n' + css + '\n  </style>');
const bookCss=inlineBookAssets(read('history-book.css'));
html=inlineBookAssets(html.replace('  <link rel="stylesheet" href="history-book.css">',()=>'  <style>\n'+bookCss+'\n  </style>'));
const compactCss=read('compact-observer.css');
html=html.replace('  <link rel="stylesheet" href="compact-observer.css">',()=>'<style>\n'+compactCss+'</style>');
for (const name of bundles.flat()) html = html.replace('  <script src="' + name + '" defer></script>\n','');
const inlined = sources.map(source => '<script>\n' + source + '\n</script>').join('\n');
html = html.replace('</body>',() => inlined + '\n</body>');

assert.ok(!html.includes('<script src='));
assert.deepEqual([...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map(tag => tag[1]),sources);
assert.equal(html.match(/<style>\n([\s\S]*?)\n  <\/style>/)[1],css);
fs.writeFileSync(path.join(root,'山河列传.html'),html);
