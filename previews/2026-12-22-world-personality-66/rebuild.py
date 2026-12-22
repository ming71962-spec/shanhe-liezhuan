from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
base=read(p.parent/'2026-12-22-world-combat-readout-64'/'山河列传.html')
assert sha(base)=='5b4a102066fde885871f75fda122962cd8f27c6b4d2df529dda2759957d2f331'
def build(suffix):
 h=base
 blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
 for i,source in [(18,'\n'.join(read(p/'source'/n) for n in ('world-abilities.js','minigame-registry.js','game'+suffix+'.js'))),(2,read(p/'source'/('world'+suffix+'.js')))]:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 return h
v65=build('-65')
v66=build('')
assert sha(v65.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='647f4a323555d9f3ce6eaa57a8aacbc09c98a89f375deb9226fcad520073d5bf'
assert sha(v66.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='8621ba5c1d3d1809b871265185e640aece271c29770e46d23a469c4d4519e65c'
assert v66==read(p/'山河列传.html')
print(sha(v66))
