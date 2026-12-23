from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='3d1a8d243c54ae6d7e917ae06b082f0ad29cd92dd042efc3893bfdbd71e7e7b3'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 read=lambda d,n:(p/d/n).read_text(encoding='utf-8')
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 rep={2:read('source','world.js'),8:read('source','world-conflict.js'),12:read(d,'kingdom.js'),15:view}
 s=base
 for i in sorted(rep,reverse=True):s=s[:b[i].start(1)]+rep[i]+s[b[i].end(1):]
 return s
a,c=build('source157'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='c2c04a0f78be302911773e3ff94d74611a9f80cf314ac923fd9862937098270e'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='790a55e5afa25ed95fbea0e6e230e28fffd38613ac837c1ef6a46b8b93d0be5a'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('157/158 verified',sha(c))
