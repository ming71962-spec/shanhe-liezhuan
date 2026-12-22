from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
previous=p.parent/'2026-12-22-world-field-flight-52'
h=read(previous/'山河列传.html')
assert sha(h)=='077576f32efbe024b9c648138c2359d4f8eb6abef659fdf61e09547396d8b73d'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15][1])[1]
view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
obs=read(p.parent/'2026-12-22-world-contact-construction-50'/'source'/'world-observation.js')
replacements={8:read(p/'source'/'world-conflict.js'),15:obs+'\n'+view,18:read(p/'source'/'game.js')}
for i in sorted(replacements,reverse=True):
 b=blocks[i];h=h[:b.start(1)]+replacements[i]+h[b.end(1):]
assert sha(h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='1992089fca488292b878bfb495735ef4c8a604214ab995355da4da5faf460a2d'
assert sha(h)=='5ae0732b12bdd858b3c1b39fab0a6c78e5387c9028286340d48e1d924194b2b0'
assert h==read(p/'山河列传.html')
print(sha(h))
