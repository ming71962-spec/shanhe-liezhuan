from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
h=read(p.parent/'2026-12-22-world-field-combat-56'/'山河列传.html')
assert sha(h)=='3144bf885d7a362b8c74fde25fb34f86ef7c17e203df02af35e24a1c9a5a47a0'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
b=blocks[12]
a=h[:b.start(1)]+read(p/'source'/'kingdom.js')+h[b.end(1):]
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='66d5a855686a13c43ebcc5756baee21fcc30a28167952d91225de1b7a3d492c0'
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15][1])[1]
view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
obs=read(p.parent/'2026-12-22-world-contact-construction-50'/'source'/'world-observation.js')
replacements={8:read(p/'source'/'world-conflict.js'),12:read(p/'source'/'kingdom.js'),15:obs+'\n'+view}
for i in sorted(replacements,reverse=True):
 b=blocks[i];h=h[:b.start(1)]+replacements[i]+h[b.end(1):]
assert sha(h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='021d97706cde7c5ccb802c09323d486b387615cf4d652f119603eaff333d3b63'
assert h==read(p/'山河列传.html')
print(sha(h))
