from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-21-world-raider-routes-34'/'山河列传.html')
assert sha(h)=='0bbda978c25a6bf5bf59203c4003687b17d3b4269410a94c0949e39e98d5b145'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
def src(n):return read(p/'source'/n)
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15][1])[1]
v=src('sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
for m,s in [(blocks[18],src('game.js')),(blocks[15],src('world-observation.js')+'\n'+v),(blocks[8],src('world-conflict.js'))]:
 h=h[:m.start(1)]+s+h[m.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='3b6d3f9767cafb50ec11af393092805fbf549386f1596b52c814305d57a1c44d'
assert sha(h)=='58f71fcd67fc48a498627beaac68e090cf3eddf14efa41a19e187961befe119f'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
