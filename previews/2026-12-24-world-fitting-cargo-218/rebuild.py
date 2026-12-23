from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='720ce67c164c07bbc7f240d6f3dda890f3e3dd643ffb33599dcf06961c320d99'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf8')
v=b[15][1];start=v.index("(function(root){\n  'use strict';\n  const S=root.Shanhe,B=root.ShanheSandbox,combat")
g=b[18][1];st=g.index("(function(root){\n  'use strict';\n  const S=root.Shanhe,B=root.ShanheSandbox,V=root.ShanheView")
parts={2:read('world.js'),15:read('world-observation.js')+'\n'+v[start:],18:g[:st]+read('game.js')}
for i,s in sorted(parts.items(),reverse=True):base=base[:b[i].start(1)]+s+base[b[i].end(1):]
assert base==(p/'山河列传.html').read_text(encoding='utf8')
assert sha(base.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='66165707373456d5030d0fb3c4ae72514d451b2f6299cd84bc8efbab69d0ee4e'
print('218 verified',sha(base))
