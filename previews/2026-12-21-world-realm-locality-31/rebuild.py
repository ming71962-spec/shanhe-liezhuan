from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-20-world-realm-heraldry-30'/'山河列传.html')
assert sha(h)=='c466d8f497ee519a1152900c79231f62f3f9d289320f3677693b00b7c1b5b109'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
m=blocks[15]; new=read(p/'source'/'sandbox-view.js')
view=m[1].index('(function(root){',1)
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)'",m[1])
assert sprite and new.count("'assets/golden-tree.webp'")==1
new=m[1][:view]+new.replace("'assets/golden-tree.webp'","'"+sprite[1]+"'",1)
h=h[:m.start(1)]+new+h[m.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='ab6d437acAdbe4e47edb297cd7475290c01f5f4b63984624a2b6ed1476c4bcf4'.lower()
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
