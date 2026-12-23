from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='74dff6a8a01b7420819811b63b7f4dd2b4beaa206d424a05695fe3880eae110d'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
read=lambda n:(p/'source'/n).read_text()
def build(stage):
 h=base
 ops=[(2,read('world-99.js' if stage==99 else 'world.js'))]
 if stage==100:
  ops=[(18,'\n'.join(read(n) for n in ['world-abilities.js','minigame-registry.js','game.js'])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1))]+ops
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 if stage==100:
  m=re.search(r'<style>\n([\s\S]*?)\n  </style>',h);h=h[:m.start(1)]+read('style.css')+h[m.end(1):]
 return h
a,c=build(99),build(100)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='853952457b6d2dfb152456c1b5442e9027011764935eb79b419e74a4975225b3'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='22733367d80ecc8aa941ef8356949a877b3d2252c2871302d64bb966832e57c9'
assert c==(p/'山河列传.html').read_text()
print('99/100 verified',sha(c))
