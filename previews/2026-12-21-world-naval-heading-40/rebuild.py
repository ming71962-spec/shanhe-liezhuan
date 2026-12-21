from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-21-world-field-depth-39'/'山河列传.html')
assert sha(h)=='c136225f29d07eca61592f7583a88497b7437fec5eacc40ecb81147ee94e0ee1'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
names=['sandbox-view.js']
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
assert sha(local)=='7480b639591ffa07dd82abc8acc59d203d752d64d4d77711d02f031b3d18012c'
assert sha(h)=='b3de2a9958d5bc631622a173c758d09b794fbfc5c01132817d2d4a5ee1c43f29'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
