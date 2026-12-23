from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='779d1b85c75f2e466f9d864d295baa59a8e935737ac38abb15146e7f6836ee93'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf8')
start=b[18][1].index("(function(root){\n  'use strict';\n  const S=root.Shanhe,B=root.ShanheSandbox,V=root.ShanheView")
parts={8:read('world-conflict.js'),18:b[18][1][:start]+read('game.js')}
for i,s in sorted(parts.items(),reverse=True):base=base[:b[i].start(1)]+s+base[b[i].end(1):]
assert base==(p/'山河列传.html').read_text(encoding='utf8')
assert sha(base.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='21cd67eeed7f17558c38285b0b729d85b3aaf8343d82825b7d731e6eacda4195'
print('216 verified',sha(base))
