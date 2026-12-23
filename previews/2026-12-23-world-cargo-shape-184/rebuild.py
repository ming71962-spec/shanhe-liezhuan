from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='5b188bfd69cfcf8c45dd505885adeb05f749757c75f5550b06a5b3972a2e2f2b'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source183'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6375882682c4ea86ce051f2e2166a9553d6bfda208b00696079e289c9bd5bea8'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='d7d6104fb82a5707d9f5d2aee79b52d31c3da49a55725b64d409a4ad360ccaac'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('183/184 verified',sha(c))
