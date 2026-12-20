from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-20-world-melee-landing-28'/'山河列传.html')
assert sha(h)=='46dce8a9930d89eb1417e34ea335f8cbe9413b2607da5603a061f550aea09c00'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
for i,source,marker in [(15,'sandbox-view.js','root.ShanheView='),(8,'world-conflict.js','ShanheWorldConflict')]:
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
assert sha(local)=='eb83514ca960aa5ba68ab388ac1a289d90e6a20c084cde9bb5761701762eeec5'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
