from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='35eaa2992cc370b4a613e82d8b9112e3909d5142f31d8f15a235eb9f39277e1a'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
src=p/'source';read=lambda n:(src/n).read_text()
prefix=read('world-abilities.js')+'\n'+read('minigame-registry.js')+'\n'
assert b[18][1].startswith(prefix)
def build(stage):
 h=base
 for i,s in [(18,b[18][1] if stage==89 else prefix+read('game.js')),(8,read('world-conflict-89.js' if stage==89 else 'world-conflict.js'))]:
  h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(89),build(90)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='1ac7391ff917674005ec5ac46655d934b80e552c09fd69441c819d0082bccde3'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='3de9284306ea53b56ede83b64c26b1950562e7e47c24c83e55b91ec0a1a157de'
assert c==(p/'山河列传.html').read_text()
print('89/90 verified',sha(c))
