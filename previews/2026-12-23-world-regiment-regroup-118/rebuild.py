from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='0ffdacf5ca71fd7e1678fd6ec1735e431014f243be4d10263703bf64786d7d46'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read117=lambda n:(p/'source117'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
mini=read('minigame-registry.js')
def build(stage):
 h=base
 if stage==117:ops=[(18,'\n'.join([read('world-abilities.js'),mini,read117('game.js')])),(8,read117('world-conflict.js'))]
 else:ops=[(18,'\n'.join([read('world-abilities.js'),mini,read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)),(12,read('kingdom.js')),(8,read('world-conflict.js')),(2,read('world.js'))]
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(117),build(118)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='d45ad460e228bc6835f2c78063111ff6975291462ad6f72da5d9de4d45f92618'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='7d8e84184deaf79bfd4d33ee63daf1ed5f434f75c17c1bdc270190b89766f4fa'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('117/118 verified',sha(c))
