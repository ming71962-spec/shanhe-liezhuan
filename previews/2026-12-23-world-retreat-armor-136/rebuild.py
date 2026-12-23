from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='3e3ffae305880f221dab7572e56bc1f22d6565e8fc73a86a40eb2d46efadd432'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read135=lambda n:(p/'source135'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read135('sandbox-view.js') if stage==135 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+s+base[b[15].end(1):]
a,c=build(135),build(136)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='5953a4c6f0e8853b94046706980de2194053885f1d39b7fd02ec216e38fd1b7d'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='8a3fbd8ff82464a526b87e46bcfa6e53569eefa94f3d9c4c4b65b35a43ea65b2'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('135/136 verified',sha(c))
