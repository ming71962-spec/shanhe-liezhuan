from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='a748c3e913d071899f20ccf857bff6cc3d6ae251c27bae6a89039e8d61faf293'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
read=lambda n:(p/'source'/n).read_text(encoding='utf8')
conf=read('world-conflict.js')
ui='\n'.join([read('world-abilities.js'),read('minigame-registry.js'),read('game.js')])
def build(stage):
 view=b[15][1] if stage==149 else read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[8].start(1)]+conf+base[b[8].end(1):b[15].start(1)]+view+base[b[15].end(1):b[18].start(1)]+ui+base[b[18].end(1):]
a,c=build(149),build(150)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='19814d61fa30cc6ac23e7001b70b38a40f74dc0cc6f2910e77255a35bc7d0af4'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='40b26d8392c3c4e84f9117138ddf896d0de6a48dbdca2ad661831b0c2989cf45'
assert c==(p/'山河列传.html').read_text(encoding='utf8')
print('149/150 verified',sha(c))
