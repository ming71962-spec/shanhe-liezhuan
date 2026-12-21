from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-21-world-raider-tracking-35'/'山河列传.html')
assert sha(h)=='58f71fcd67fc48a498627beaac68e090cf3eddf14efa41a19e187961befe119f'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
def src(n):return read(p/'source'/n)
old=blocks[15][1];obs=old[:old.index('(function(root){',1)]
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",old)[1]
v=src('sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
for m,s in [(blocks[15],obs+v),(blocks[8],src('world-conflict.js'))]:
 h=h[:m.start(1)]+s+h[m.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='25185de1c6ca618a2bd433e98736fa78b887266f3c66f4104e6fd8dff7443836'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
