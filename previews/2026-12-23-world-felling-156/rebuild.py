from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='976fb513e3cdd4d56913b5e089c00aec3c0bd4e98d8f48d790124714d08de4e3'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=(p/'source'/'world-observation.js').read_text(encoding='utf-8')+'\n'+(p/d/'sandbox-view.js').read_text(encoding='utf-8').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source155'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='118e7c224d44f778f55b1f48c9204ec56251cbaba90ea37442477f907f5001ac'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='07dbff2099a128c1a86c74be38a0b77c5a11fa092909f2fe80a336808e465f57'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('155/156 verified',sha(c))
