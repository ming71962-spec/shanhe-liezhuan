from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
h=read(p.parent/'2026-12-22-world-wildlife-cargo-46'/'山河列传.html')
assert sha(h)=='db551d5be925e8744b9279e6f676638011ff6d0b681026e97101bc67ff46c84e'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
b=blocks[15];old=b[1];split=old.index('(function(root){',1);obs=old[:split]
sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",old)[1]
view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
h=h[:b.start(1)]+obs+view+h[b.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='96b538038c63e180d0eeee651a11d261d2177c202f98aee669273fc0209c204e'
assert sha(h)=='0ac493329ed7b935daed32db86a39c1ea744a8322997bef4acc64118fbc3e2e4'
assert h==read(p/'山河列传.html')
print(sha(h))