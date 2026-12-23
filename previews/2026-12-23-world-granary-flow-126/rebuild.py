from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='7aac2075ca84daba54c74c0dc9b65178fef41892c261d11592beb2c5842276a4'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read125=lambda n:(p/'source125'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 h=base
 if stage==125:
  # The unchanged observation prefix is the immediately preceding public bundle;
  # use the old source explicitly supplied with source125.
  ops=[(15,read125('world-observation.js')+'\n'+read125('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)),(2,read125('world.js'))]
 else:ops=[(18,'\n'.join([read('world-abilities.js'),read('minigame-registry.js'),read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)),(2,read('world.js'))]
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(125),build(126)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='4d029e6e071942aca78c795e4064b195a96d5f586461c567b9627ebb2b68b800'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='8f80c23406e716e6339f0e4e4f1ab35c7fff9598d53123c1e47e2861eb457837'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('125/126 verified',sha(c))
