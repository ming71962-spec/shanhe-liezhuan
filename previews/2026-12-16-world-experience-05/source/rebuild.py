from pathlib import Path
import sys,re
base,out=map(Path,sys.argv[1:3]);s=base.read_text(encoding='utf-8')
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',s))
assert len(blocks)==19
b=blocks[15]
marker="(function(root){\n  'use strict';\n  const S=root.Shanhe,B=root.ShanheSandbox,combat=root.ShanheCombat;"
i=b[1].index(marker)
v=Path(__file__).with_name('sandbox-view.js').read_text(encoding='utf-8').rstrip()
inline=re.search(r'data:image/webp;base64,[A-Za-z0-9+/=]+',b[1][i:])
assert inline
v=v.replace("'assets/golden-tree.webp'","'"+inline[0]+"'",1)
assert "data-progress-scope=\"shanhe-art-life-in-motion-1\"" in s
out.write_bytes((s[:b.start(1)+i]+v+'\n'+s[b.end(1):]).replace('data-progress-scope="shanhe-art-life-in-motion-1"','data-progress-scope="shanhe-art-candidate-1"',1).encode('utf-8'))
s=out.read_text(encoding='utf-8')
css=Path(__file__).with_name('compact-observer.css').read_text(encoding='utf-8')
js=Path(__file__).with_name('compact-observer.js').read_text(encoding='utf-8').rstrip()
s=s.replace('</head>','<style>\n'+css+'</style>\n</head>',1)
s=s.replace('<nav class="quick" aria-label="世界快捷功能">','<button type="button" id="compact-menu" class="compact-toggle" aria-controls="compact-quick" aria-expanded="false">更多</button>\n      <nav id="compact-quick" class="quick" aria-label="世界快捷功能">',1)
s=s.replace('id="ticker" hidden><span>快报</span>','id="ticker" hidden><button type="button" class="compact-toggle" id="compact-news" aria-controls="compact-news-actions" aria-expanded="false">快报</button><span>快报</span>',1)
s=s.replace('<div class="ticker-actions">','<div id="compact-news-actions" class="ticker-actions">',1)
s=s.replace('</body>','<script>\n'+js+'\n</script>\n</body>',1)
# Insert the news camera detour in the live shell, outside the simulation.
anchor="  $('ticker-site').addEventListener('click',()=>{"
script=Path(__file__).with_name('news-return.js').read_text(encoding='utf-8').rstrip()
assert s.count(anchor)==1
s=s.replace(anchor,script+'\n'+anchor,1)
for target,replacement in [
 ("    clearTool();closeInspector();view.focus(site);","    rememberNewsOrigin();clearTool();closeInspector();view.focus(site);"),
 ("    clearTool();openInspector('unit',target.id);\n    following=target.alive;","    rememberNewsOrigin();clearTool();openInspector('unit',target.id);\n    following=target.alive;"),
 ("creatorOpen=false;justArrived=null;clearTool();closeInspector();tickerEvent=null;","creatorOpen=false;justArrived=null;clearTool();closeInspector();resetNewsOrigin();tickerEvent=null;"),
 ('<div id="compact-news-actions" class="ticker-actions">','<button id="ticker-return" type="button" title="恢复看快报前的镜头" hidden>回到原处</button><div id="compact-news-actions" class="ticker-actions">'),
]:
    assert s.count(target)==1, target
    s=s.replace(target,replacement,1)
# Camp-less raiders have no barracks. Scope the default to the world actor.
old_speed='(1 + Number(barracks) * .06)*(person.titles'
new_speed='(1 + Number(Boolean(barracks)) * .06)*(person.titles'
assert s.count(old_speed)==1
s=s.replace(old_speed,new_speed,1)
old=Path(__file__).with_name('map-pointers.base.txt').read_text(encoding='utf-8')
new=Path(__file__).with_name('map-pointers.js').read_text(encoding='utf-8')
assert s.count(old)==1
out.write_bytes(s.replace(old,new,1).encode('utf-8'))
