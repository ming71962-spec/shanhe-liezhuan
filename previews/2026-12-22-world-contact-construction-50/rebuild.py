from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
h=read(p.parent/'2026-12-22-world-defense-arrows-48'/'山河列传.html')
assert sha(h)=='0ac493329ed7b935daed32db86a39c1ea744a8322997bef4acc64118fbc3e2e4'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
old=blocks[15][1];sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",old)[1]
view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
replacements={2:read(p/'source'/'world.js'),15:read(p/'source'/'world-observation.js')+'\n'+view,18:read(p/'source'/'game.js')}
for i in sorted(replacements,reverse=True):
 b=blocks[i];h=h[:b.start(1)]+replacements[i]+h[b.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='0144c339ce1082e8cd551ba5bd104b4a234edb6167a5ad038a946b191a57d993'
assert sha(h)=='fac7f2e8e9902dd4dfcfc9c54d08344081083ec4b6227769e0fea5359a6c61f0'
assert h==read(p/'山河列传.html')
print(sha(h))