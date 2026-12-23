from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='230dfe5fe1d4cc69acb06aec6be238879b780ac443dae03d38009b1502ebfa3c'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
read=lambda n:(p/'source'/n).read_text()
mini=read('minigame-registry.js');off=b[18][1].index(mini);oldgame=b[18][1][off+len(mini)+1:]
def build(stage):
 h=base
 ops=[(18,'\n'.join([read('world-abilities.js'),mini,oldgame if stage==103 else read('game.js')])),(2,read('world.js'))]
 if stage==104:ops.insert(1,(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)))
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 if stage==104:
  m=re.search(r'<style>\n([\s\S]*?)\n  </style>',h);h=h[:m.start(1)]+read('style.css')+h[m.end(1):]
 return h
a,c=build(103),build(104)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='54c24f8086a912186752c2f3bfd8a7016a2e23ca7a54ccc5b57ecab5450391c6'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6b778b16c5a0c8a29b5380624448f69b73dd6b431475c07e6e0cbf1cba0bf43a'
assert c==(p/'山河列传.html').read_text()
print('103/104 verified',sha(c))
