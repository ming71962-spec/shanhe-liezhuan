from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='37bbff52eff83bf8e6c7815989bd01f4807ea7825477350fc7fe0d65ce3f0d60'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
mini=read('minigame-registry.js');off=b[18][1].index(mini);oldgame=b[18][1][off+len(mini)+1:]
def build(stage):
 h=base
 ops=[(8,read('world-conflict.js')),(2,read('world.js'))]
 if stage==108:ops=[(18,'\n'.join([read('world-abilities.js'),mini,read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1))]+ops
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(107),build(108)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='66a4a3f1767eebf15df4e861d628d60da047a0ce4d70c00b078759aaeb391cf9'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='822cd08f250a83c2d6e3eafae30b1761bc52fe6b8392c8a0fc010677ecdfb66a'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('107/108 verified',sha(c))
