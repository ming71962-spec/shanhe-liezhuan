from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='adf66dc6f6585a05a68146ee751ed601ef4660dc244d57b5e6a47fa0e327c18c'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
src=p/'source';read=lambda n:(src/n).read_text()
prefix=read('world-abilities.js')+'\n'+read('minigame-registry.js')+'\n'
assert b[18][1].startswith(prefix)
def build(stage):
 h=base
 for i,s in [(18,b[18][1] if stage==93 else prefix+read('game.js')),(8,read('world-conflict-93.js' if stage==93 else 'world-conflict.js'))]:
  h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(93),build(94)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='9a368d74f54d3ae1b0ee056bf022989bcaf8a6650e33894f311aeabd4e08a08d'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='453e357e248edecfdce913d86d70c0ccaa71462810351079c86483df26fbf102'
assert c==(p/'山河列传.html').read_text()
print('93/94 verified',sha(c))
