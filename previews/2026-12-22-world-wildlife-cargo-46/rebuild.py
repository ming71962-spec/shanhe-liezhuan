from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
h=read(p.parent/'2026-12-21-world-integrated-44'/'山河列传.html')
assert sha(h)=='2a21a624df91087bbb19b1657384983a35bc48269577a9d79ab7335d296784d3'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15][1])[1]
view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
replacements={15:read(p/'source'/'world-observation.js')+'\n'+view,18:read(p/'source'/'game.js')}
for i in sorted(replacements,reverse=True):
 b=blocks[i];h=h[:b.start(1)]+replacements[i]+h[b.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='8525c77785761bbd8ea54482dfc74a75062d1534ee38ab57ec730fe26b2244c5'
assert sha(h)=='db551d5be925e8744b9279e6f676638011ff6d0b681026e97101bc67ff46c84e'
assert h==read(p/'山河列传.html')
print(sha(h))