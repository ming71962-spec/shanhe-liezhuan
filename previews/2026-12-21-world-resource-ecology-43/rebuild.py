from pathlib import Path
import re,hashlib,sys
p=Path(__file__).resolve().parent
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
h=read(p.parent/'2026-12-21-world-realm-cities-42'/'山河列传.html')
assert sha(h)=='6218b9bfbad2065b48e4d7250cc7f64f6c58548335bc571411a93dd9797bf898'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
b=blocks[15];old=b[1];split=old.index('(function(root){',1);obs=old[:split];sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",old)[1]
view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
h=h[:b.start(1)]+obs+view+h[b.end(1):];local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='3795a198792d1cd76b2e425af0bb6f892a9a8b312ffdc2ebfac2c9b8ee511f7b'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
