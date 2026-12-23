from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='34cd567fdfd51a1e0fdaeb3e3d19dfbfa0265a1422a1aae51c230cd8088452a6'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read137=lambda n:(p/'source137'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read137('sandbox-view.js') if stage==137 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 return base[:b[8].start(1)]+read('world-conflict.js')+base[b[8].end(1):b[15].start(1)]+s+base[b[15].end(1):]
a,c=build(137),build(138)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='47afcebe0b51ee6f96bc6a2db59a36f14cc7f3587ddf624c089c983c4ec64284'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ce7e1e2f3bf228a9d741a5a10a3fae022e7edc2d22394784d123d7b0f7f27f6c'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('137/138 verified',sha(c))
