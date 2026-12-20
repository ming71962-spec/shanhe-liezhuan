from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-20-world-shore-combat-26'/'山河列传.html')
assert sha(h)=='9de33ab6de520437c207b611c27fdc797dd2b89507a67ee920c4ebed58abcb75'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
for i,sources,marker in [
    (18,['game.js'],'function followVoyage(){'),
    (15,['world-observation.js','sandbox-view.js'],'root.ShanheView='),
    (12,['kingdom.js'],'root.ShanheKingdoms =')]:
    m=blocks[i]; new='\n'.join(read(p/'source'/source) for source in sources)
    if i==15:
        sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)'",m[1])
        assert sprite and new.count("'assets/golden-tree.webp'")==1
        new=new.replace("'assets/golden-tree.webp'","'"+sprite[1]+"'",1)
    assert marker in m[1] and marker in new
    h=h[:m.start(1)]+new+h[m.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='d80bf9ef06ca155da5e13cee5d5cdcf35d9b888353ecb79c9c83a4d3af54bcbc'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
