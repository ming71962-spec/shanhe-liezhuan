'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8').replace(/\r\n/g,'\n');
const scripts = ['historical-cards.js','arena-abilities.js','world.js','card-provider.js','combat-sim.js','arena-maps.js','battle-abilities.js','world-conflict.js','arena-sim.js','pve.js','rewards.js','game.js'];
const foreground = 'assets/start-riverbank.png';
const dataUrl = 'data:image/png;base64,' + fs.readFileSync(path.join(root,foreground)).toString('base64');
const css = read('style.css').replace('url("' + foreground + '")','url("' + dataUrl + '")');
assert.ok(css.includes(dataUrl),'The menu illustration must ship inside the single-page version');

let html = read('index.html').replace(/  <link rel="stylesheet" href="style\.css">/,() => '  <style>\n' + css + '\n  </style>');
for (const name of scripts) html = html.replace('  <script src="' + name + '" defer></script>\n','');
const inlined = scripts.map(name => '<script>\n' + read(name) + '\n</script>').join('\n');
html = html.replace('</body>',() => inlined + '\n</body>');

assert.ok(!html.includes('<script src='));
assert.deepEqual([...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map(tag => tag[1]),scripts.map(read));
assert.equal(html.match(/<style>\n([\s\S]*?)\n  <\/style>/)[1],css);
fs.writeFileSync(path.join(root,'山河列传.html'),html);
