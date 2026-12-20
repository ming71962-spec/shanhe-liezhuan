from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-20-world-roof-archers-29'/'山河列传.html')
assert sha(h)=='3b56bd87770acc59303ece0100b0a58aee06631c7bbf5ca1ff069fa23906f9c0'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
for i,source in [(18,'game.js'),(15,'sandbox-view.js'),(13,'living-world.js'),(12,'kingdom.js'),(8,'world-conflict.js'),(2,'world.js')]:
    m=blocks[i]; new=read(p/'source'/source)
    if i==15:
        view=m[1].index('(function(root){',1)
        sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)'",m[1])
        assert sprite and new.count("'assets/golden-tree.webp'")==1
        new=m[1][:view]+new.replace("'assets/golden-tree.webp'","'"+sprite[1]+"'",1)
    h=h[:m.start(1)]+new+h[m.end(1):]
css=re.search(r'<style>\n([\s\S]*?)\n  </style>',h)
h=h[:css.start(1)]+read(p/'source'/'style.css')+h[css.end(1):]
assert sha(h)=='c466d8f497ee519a1152900c79231f62f3f9d289320f3677693b00b7c1b5b109'
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='4761eea4355b477ed30fbd9b620218994d9c5e1e37547f3e014b40ac7d635ab6'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
