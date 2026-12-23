from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='f3b0ac885eb3a51775146d630f66664d0e6c93bbcc074d2d0b5fd45aebe97625'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d,live=False):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 out=base[:b[15].start(1)]+view+base[b[15].end(1):]
 if live:out=out[:b[13].start(1)]+read('source','living-world.js')+out[b[13].end(1):]
 return out
a,c=build('source185'),build('source',True)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='a0be8e821355737fc1cdd2d0e62300711ce13f88c6f08da6783f53ba2489d8f8'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='1210074a341df4641f125e5df8b8ee034c4924ae62d4931ec52336be5c2ccd61'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('185/186 verified',sha(c))
