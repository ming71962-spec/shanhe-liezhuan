from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='820668ae137220107cdbc76f605066d8f3c0d8f13f29ea0fefcbedba2bce69a7'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source173'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='4d98f0a71e332aad6c02c4bd677c1f87718fbd52883f68297214fa0d1d90aeae'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='c3c4f847a9aa1c9e4111d2710c9a56a2f573c627c3434025c0b8f7edd9f84675'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('173/174 verified',sha(c))
