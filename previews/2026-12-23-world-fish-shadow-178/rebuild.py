from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='b0297c7415477ce2a6c4331e9549bd39854b0ad33abba58f950ec95db07d5263'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source177'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='aa5e9f538e9ad06b674f4091e132d40889357a85b96eaaa1ca4613ac32e3b9de'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='1bc20e1470ab6f1fdd6ddf29f51c825a55ffb7f794cf4cbc960541b8814cdde7'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('177/178 verified',sha(c))
