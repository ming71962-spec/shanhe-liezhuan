from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-21-world-realm-locality-31'/'山河列传.html')
assert sha(h)=='a4926f0faef692fd970aa124efbce70ace8eca624f089e228ee55bb13ff5e2ff'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
m=blocks[15];new=read(p/'source'/'sandbox-view.js')
view=m[1].index('(function(root){',1)
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)'",m[1])
assert sprite and new.count("'assets/golden-tree.webp'")==1
new=m[1][:view]+new.replace("'assets/golden-tree.webp'","'"+sprite[1]+"'",1)
h=h[:m.start(1)]+new+h[m.end(1):]
m=blocks[8];h=h[:m.start(1)]+read(p/'source'/'world-conflict.js')+h[m.end(1):]
assert sha(h)=='a313ec4c3eedaa1a0681d34a88a653d6ba8fb45d1a00eeb532b53c646609d367'
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='2b2cfb46aa02f1b2af113b280ad63b2f457581e2e54185a952378a521a832cec'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))