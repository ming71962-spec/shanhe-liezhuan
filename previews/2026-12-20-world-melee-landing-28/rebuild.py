from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-20-world-naval-visuals-27'/'山河列传.html')
assert sha(h)=='23a42dc1bd89e1cbfeaea5fb6d6c861a129e9a81e7b1fdc10449212b4cfb8863'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
for i,source,marker in [(18,'game.js','function followVoyage(){'),(15,'sandbox-view.js','root.ShanheView='),(12,'kingdom.js','root.ShanheKingdoms =')]:
    m=blocks[i]; new=read(p/'source'/source)
    assert marker in m[1] and marker in new
    if i==15:
        view=m[1].index('(function(root){',1)
        assert m[1][view-1]=='\n'
        sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)'",m[1])
        assert sprite and new.count("'assets/golden-tree.webp'")==1
        new=m[1][:view]+new.replace("'assets/golden-tree.webp'","'"+sprite[1]+"'",1)
    h=h[:m.start(1)]+new+h[m.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='c7e56cae8cf2dad757545d30ba7a6716556e8896784ae88803d3bd49ace2a8f4'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
