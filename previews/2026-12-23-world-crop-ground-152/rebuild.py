from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='acd09f1d61f70e8361b9825a050c77ec48911ca704efa90e1713c066ed40cbf1'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
read=lambda n:(p/'source'/n).read_text(encoding='utf8')
def build(stage):
 if stage==151:
  view=(p/'source151'/'sandbox-view.js').read_text(encoding='utf8')
  # Identify the view by its exact original source prefix. The unchanged
  # observation script is the first component of the prior combined script.
  old=b[15][1]
  token=view[:150]
  start=old.index(token)
  joined=old[:start]+view.replace('assets/golden-tree.webp',asset,1)
  ui=b[18][1]
 else:
  joined=read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
  ui='\n'.join([read('world-abilities.js'),read('minigame-registry.js'),read('game.js')])
 return base[:b[15].start(1)]+joined+base[b[15].end(1):b[18].start(1)]+ui+base[b[18].end(1):]
a,c=build(151),build(152)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='1589035f548aeb947965f05a4ede75ca87a56101f74c761a5d0705fb3ce37550'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='2c5a2d85dce06b494c352381e4354c25358668f85403ee0e3886c497667fd340'
assert c==(p/'山河列传.html').read_text(encoding='utf8')
print('151/152 verified',sha(c))
