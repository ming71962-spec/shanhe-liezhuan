from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='37bdef3ded427fa1127749dc076271c3e8f5c7fbee0718bac4e22ddc201c628c'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source193'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6935d059ab3d7f391528c5c8ac0910d64533506d9e7c979de036271408e80065'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='4a88366b90a2b81dd04d84944a169bb86bd0ab527763c61bd9d836bfdff197fa'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('193/194 verified',sha(c))