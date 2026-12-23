from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='b8817074863916a8029d36876f44547e0274aee4c5d253a72fc05e821837c9dd'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read133=lambda n:(p/'source133'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read133('sandbox-view.js') if stage==133 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+s+base[b[15].end(1):]
a,c=build(133),build(134)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='56937cc788a96f3945afc461a1d1c2d0386e29031d49025f4d1c58935ed251cc'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='0713d8793d8408a2c14dd8a52b9bc143597415527e60b01339d6b4db64724baf'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('133/134 verified',sha(c))
