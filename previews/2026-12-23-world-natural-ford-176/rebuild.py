from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='f4f3809796998171d0c68ec81ca2c948aea30e50bf915142efbc137a0e6c9e02'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source175'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='5a404a1f6cf2fbb558fa8204132c3d09ca314daa935407e781f627133403bad3'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='d01e7c408c2eecf8bd572cec38cf8b40f9cb27017778052cf48592cf9c0e29d1'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('175/176 verified',sha(c))
