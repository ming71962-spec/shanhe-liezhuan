from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='f3611ec7002b72afc933eea604ffa915d314db08b56c9cd1721555e7d5fa517a'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,out=build('source207'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='e2a732c75fb73d1e65f271d63f49477fc739cb3928c66ce4ad503989775a95a8'
assert sha(out.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='4d7503270cb472780997753e51ffbf0ddead8be63c8f7381b6d46fae65c66fba'
assert out==(p/'山河列传.html').read_text(encoding='utf-8')
print('207/208 verified',sha(out))