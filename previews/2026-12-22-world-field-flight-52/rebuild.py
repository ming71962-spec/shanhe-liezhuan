from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
previous=p.parent/'2026-12-22-world-contact-construction-50'
h=read(previous/'山河列传.html')
assert sha(h)=='fac7f2e8e9902dd4dfcfc9c54d08344081083ec4b6227769e0fea5359a6c61f0'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15][1])[1]
view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
replacements={2:read(p/'source'/'world.js'),8:read(p/'source'/'world-conflict.js'),15:read(previous/'source'/'world-observation.js')+'\n'+view}
for i in sorted(replacements,reverse=True):
 b=blocks[i];h=h[:b.start(1)]+replacements[i]+h[b.end(1):]
assert sha(h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='fc39b206002d9c84607b8c96821ad1729d8ed426ee1d18c33c8632dd0e8a15b7'
assert sha(h)=='077576f32efbe024b9c648138c2359d4f8eb6abef659fdf61e09547396d8b73d'
assert h==read(p/'山河列传.html')
print(sha(h))
