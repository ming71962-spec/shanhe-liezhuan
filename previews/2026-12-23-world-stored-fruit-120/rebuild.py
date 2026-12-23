from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='d2a21e171c082c936889e5b3241d672d91edaf03e6e59114d29d3385daf54fb9'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read119=lambda n:(p/'source119'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 h=base
 if stage==119:ops=[(8,read119('world-conflict.js')),(2,read119('world.js'))]
 else:ops=[(18,'\n'.join([read('world-abilities.js'),read('minigame-registry.js'),read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)),(8,read('world-conflict.js')),(2,read('world.js'))]
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(119),build(120)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='fadfd3027092d376791385536dcef1e9ff45cb02bfa22124014fb000cfcdb842'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='d90f05347be78663e66d59f58b5aff8807de2c7e6b7491562354af37fba4b91a'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('119/120 verified',sha(c))
