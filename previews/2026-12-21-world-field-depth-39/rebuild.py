from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-21-world-raid-camera-collapse-38'/'山河列传.html')
assert sha(h)=='ad485cbf2520f834c2aed548cc80b41eed89ea1a4ed0f23fba736335b40bb7f6'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
names=['game.js', 'sandbox-view.js', 'world-observation.js']
def src(n):return read(p/'source'/n)
replace={i:src(n) for n,i in [('world.js',2),('world-conflict.js',8),('kingdom.js',12),('game.js',18)] if n in names}
if 'sandbox-view.js' in names or 'world-observation.js' in names:
 old=blocks[15][1];split=old.index('(function(root){',1);obs=old[:split] if 'world-observation.js' not in names else src('world-observation.js')+'\n'
 sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",old)[1]
 view=old[split:] if 'sandbox-view.js' not in names else src('sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
 replace[15]=obs+view
for i,s in sorted(replace.items(),reverse=True):
 b=blocks[i];h=h[:b.start(1)]+s+h[b.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='f33a55109a5d8c44cbcc6b979a12039ac8ef5a1a899d3102f4ba5c329029469c'
assert sha(h)=='c136225f29d07eca61592f7583a88497b7437fec5eacc40ecb81147ee94e0ee1'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
