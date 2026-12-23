from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='c391b1f4d62cb7e80a02f081775019f4b394e8009025652c93d4a55b56ff5851'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 out=base[:b[15].start(1)]+view+base[b[15].end(1):]
 return out[:b[8].start(1)]+read(d,'world-conflict.js')+out[b[8].end(1):]
a,out=build('source201'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='65660f3f855587db3b82ec2b0d26bbb37be027819bab8a18359d6640ff43bdb9'
assert sha(out.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='571cac53ae6d2490bf7b039b8ae68549e98f414bd3a6a71203d946a2f5745bb6'
assert out==(p/'山河列传.html').read_text(encoding='utf-8')
print('201/202 verified',sha(out))