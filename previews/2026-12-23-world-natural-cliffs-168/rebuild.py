from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='6ec186a1df82f174a1dec1f9a5bb7654d4c34db3d6115ae8de297ae8f9dd85f9'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source167'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='f079f0fdeefef559187a7bd1e7b8ce7f2e3aca9d9f209ecca37ae5220f37be40'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='849a9fd8ed0ee9f59834a50fe09f22857e17b61c8ce31467a209adcdd051d0f9'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('167/168 verified',sha(c))
