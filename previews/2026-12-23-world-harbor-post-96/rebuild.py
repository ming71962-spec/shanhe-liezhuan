from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='ecf2ab04b13fc6920475f440ca6c4dbac83836e6439ad71cded77ee5d2a42a15'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
src=p/'source';read=lambda n:(src/n).read_text()
prefix=read('world-abilities.js')+'\n'+read('minigame-registry.js')+'\n'
assert b[18][1].startswith(prefix)
def build(stage):
 h=base
 for i,s in [(18,b[18][1] if stage==95 else prefix+read('game.js')),(12,b[12][1] if stage==95 else read('kingdom.js')),(8,read('world-conflict-95.js' if stage==95 else 'world-conflict.js'))]:
  h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 if stage==96:
  m=re.search(r'<style>\n([\s\S]*?)\n  </style>',h);assert m
  h=h[:m.start(1)]+read('style.css')+h[m.end(1):]
 return h
a,c=build(95),build(96)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='672c8bd3a92d82565991d81840f4c2b9afca28c09dc4ef2f2b52f1f10e115535'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='99f9689e0df291fca4aff9f1f4c2ba5bdaa84add8ad7bdbb3912d1ff6f4630e3'
assert c==(p/'山河列传.html').read_text()
print('95/96 verified',sha(c))
