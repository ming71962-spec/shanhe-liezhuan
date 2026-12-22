from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='f78eed5b4f6ea10be91dc2a94de06b8e32517ad52c612f2ca2682552bc955486'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
src=p/'source';read=lambda n:(src/n).read_text()
prefix=read('world-abilities.js')+'\n'+read('minigame-registry.js')+'\n'
assert b[18][1].startswith(prefix)
def build(stage):
 h=base
 for i,s in [(18,b[18][1] if stage==87 else prefix+read('game.js')),(8,read('world-conflict-87.js' if stage==87 else 'world-conflict.js'))]:
  h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(87),build(88)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='fba97b8baa1cbc9597eb9b57c1e26fd771443c45ed7b06a6fa1b585f1efa1a13'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='a92c59fa45137624d6666605ea2a546f1799b3b6cae8f6ec5c91b181d69186be'
assert c==(p/'山河列传.html').read_text()
print('87/88 verified',sha(c))
