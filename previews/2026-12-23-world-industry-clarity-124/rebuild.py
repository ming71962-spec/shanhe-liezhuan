from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='5264cfbef087df062ebf8892f31b0faefd206f73c6a338e64655445dd4a80d28'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read123=lambda n:(p/'source123'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read123('sandbox-view.js') if stage==123 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+s+base[b[15].end(1):]
a,c=build(123),build(124)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='7949f5e1b3ffd3de781d8d831212e79798b91d185e9727d506e03d906cd3bd2d'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='0e7ca46e502f84f09c12e082f416e5029715187002207dfa5a25df682f9e60f0'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('123/124 verified',sha(c))
