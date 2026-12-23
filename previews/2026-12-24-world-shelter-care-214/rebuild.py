from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='b6c4cbd97fa6403dc841d6189fc8c69c5d08dc99a6711d19aa8b49ab5139be0b'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
parts={2:read('world.js'),15:read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)}
for i,s in sorted(parts.items(),reverse=True):base=base[:b[i].start(1)]+s+base[b[i].end(1):]
assert base==(p/'山河列传.html').read_text(encoding='utf8')
assert sha(base.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='820c8a84cd99a3e09511925013a6e6c84381b7057a2bd66935a5c2991478d2a7'
print('214 verified',sha(base))
