from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='ae56bc3744030b6fdd5e0bfa273940366087f291c17ee179c5755de4783505a3'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
src=p/'source';read=lambda n:(src/n).read_text()
oldprefix=re.match(r'([\s\S]*?\n)\(function\(root\)\{',b[18][1])
# Existing world-abilities followed by minigame and game; locate exact unchanged suffix.
mini=read('minigame-registry.js');off=b[18][1].index(mini);oldgame=b[18][1][off+len(mini)+1:]
def build(stage):
 h=base
 game=oldgame if stage==97 else read('game.js')
 view=b[15][1] if stage==97 else read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 for i,s in [(18,'\n'.join([read('world-abilities.js'),mini,game])),(15,view),(2,read('world.js'))]:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 if stage==98:
  m=re.search(r'<style>\n([\s\S]*?)\n  </style>',h);assert m
  h=h[:m.start(1)]+read('style.css')+h[m.end(1):]
 return h
a,c=build(97),build(98)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='cbe9e00465f97e99340aa0249eecfc9a0c9718aaaea1f8acce975fa2078e4e5b'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='fe96d67fcce721badff5ddf13c5e7cb77076079e4b769538fdb52a160a2ba3a8'
assert c==(p/'山河列传.html').read_text()
print('97/98 verified',sha(c))
