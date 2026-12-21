from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-21-world-raid-labels-37'/'山河列传.html')
assert sha(h)=='0ffcc8c175039b5014fe46e1827f5abc86892779b174053d20b778c82b0d177a'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
names=['game.js', 'sandbox-view.js', 'world-conflict.js', 'world-observation.js']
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
assert sha(local)=='544e77fefde8c88c8ea5a9939a56662ba424190f11bdd524e26295924df8595b'
assert sha(h)=='ad485cbf2520f834c2aed548cc80b41eed89ea1a4ed0f23fba736335b40bb7f6'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
