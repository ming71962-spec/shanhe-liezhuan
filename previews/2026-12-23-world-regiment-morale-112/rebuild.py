from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='77074e646ad71d47ea26696cd5a307f5fa6edcb754781b600211405dc0faf78a'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read111=lambda n:(p/'source111'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
mini=read('minigame-registry.js')
def build(stage):
 h=base
 ops=[(18,'\n'.join([read('world-abilities.js'),mini,read111('game.js')])),(12,read111('kingdom.js')),(8,read111('world-conflict.js'))]
 if stage==112:ops=[(18,'\n'.join([read('world-abilities.js'),mini,read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)),(12,read('kingdom.js')),(8,read('world-conflict.js')),(2,read('world.js'))]
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(111),build(112)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='1f4d33d7f55c3316848564d56222a1f8478994fdcf9f08d946a58122d1b626b6'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='b62e93d37cdbccd680af0e43dda46923e367fa1b0028217f4eca0279dc55ccb2'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('111/112 verified',sha(c))
