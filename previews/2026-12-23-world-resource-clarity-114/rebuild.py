from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='7137043eb462467d95cb7b016aed3c0650d482e0b33892f9614c886f333e8060'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read113=lambda n:(p/'source113'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
mini=read('minigame-registry.js')
def build(stage):
 h=base
 ops=[(15,read113('world-observation.js')+'\n'+read113('sandbox-view.js').replace('assets/golden-tree.webp',asset,1))]
 if stage==114:ops=[(18,'\n'.join([read('world-abilities.js'),mini,read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1))]
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(113),build(114)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='7bff414f1619520cf80c29c0ac204751c5ad457cf5636d054c7db8c80a6f7f66'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='fae3723a83ca2eaafc67a10ea95275961b383411b7a95287321e4a057ca2fb30'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('113/114 verified',sha(c))
