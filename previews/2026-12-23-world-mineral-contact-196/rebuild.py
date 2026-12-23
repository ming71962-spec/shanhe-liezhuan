from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='45c776028a1f63a27990b8e6aedc9c691af1177509946adb144237f1419217b8'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source195'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='87b0085eb3f0181f4aeb43ea0fe1e9a2f9dce2d08a51596f8ab196877755b019'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='a93bf143e0229dbd517b1c0eabdf1f5e989f93ff283664a53ebb97493cbd35fc'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('195/196 verified',sha(c))