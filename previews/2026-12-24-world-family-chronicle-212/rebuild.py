from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='e8e9a74665abab15443f58d14d2c01b7b4c33c3c9d52fc067cb727907fa58178'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
parts={15:read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1),18:read('world-abilities.js')+'\n'+read('minigame-registry.js')+'\n'+read('game.js')}
for i,s in sorted(parts.items(),reverse=True):base=base[:b[i].start(1)]+s+base[b[i].end(1):]
css=re.search(r'<style>\n([\s\S]*?)\n  </style>',base)
base=base[:css.start(1)]+read('style.css')+base[css.end(1):]
assert base==(p/'山河列传.html').read_text(encoding='utf-8')
assert sha(base.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='24390f3f66aa5faee05195ecc060f4c4897525686a582f1faa48db9537917273'
print('212 verified',sha(base))
