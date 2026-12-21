from pathlib import Path
import re,hashlib,sys
p=Path(__file__).resolve().parent
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
h=read(p.parent/'2026-12-21-world-resource-ecology-43'/'山河列传.html')
assert sha(h)=='2fc2df3972867bc60ae0edbd3ef71f155eabfc563930c26da0e478f6ffcdeefa'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
b=blocks[15];old=b[1];split=old.index('(function(root){',1);obs=old[:split];sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",old)[1]
view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
h=h[:b.start(1)]+obs+view+h[b.end(1):];local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='d02fb61889264b5967d4b8f3f670dde1b82689a2a64cda60a08e628b5c73a618'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
