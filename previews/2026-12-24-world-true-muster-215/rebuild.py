from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='72a00098b084be06896ff305dbaf4289f0fe350c031d4b347ea7fee4fe976242'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf8')
start=b[18][1].index("(function(root){\n  'use strict';\n  const S=root.Shanhe,B=root.ShanheSandbox,V=root.ShanheView")
parts={12:read('kingdom.js'),18:b[18][1][:start]+read('game.js')}
for i,s in sorted(parts.items(),reverse=True):base=base[:b[i].start(1)]+s+base[b[i].end(1):]
assert base==(p/'山河列传.html').read_text(encoding='utf8')
assert sha(base.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='7d0b9b9df6105431d4a39f542ea99ff16e2834c8a82f67837ee5b7044b8b5fd9'
print('215 verified',sha(base))
