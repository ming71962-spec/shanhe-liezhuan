from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='93c8d86a8d1016d62adf3671fadac5af3f710c67c63c1829a26f30c3c5a2e0b5'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
read=lambda n:(p/'source'/n).read_text()
def build(stage):
 h=base
 ops=[(2,read('world.js'))]
 if stage==102:
  ops=[(18,'\n'.join(read(n) for n in ['world-abilities.js','minigame-registry.js','game.js'])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1))]+ops
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 if stage==102:
  m=re.search(r'<style>\n([\s\S]*?)\n  </style>',h);h=h[:m.start(1)]+read('style.css')+h[m.end(1):]
 return h
a,c=build(101),build(102)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='542b95e75663428e944611cc77f334f9b5a5137ef6d16b4c177f010f1f19cdba'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='421719979bb8eddfc4a1190b362e395a0e98d3e059cf72cbd9eacdc7bad146ab'
assert c==(p/'山河列传.html').read_text()
print('101/102 verified',sha(c))
