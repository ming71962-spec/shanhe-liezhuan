from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
base=read(p.parent/'2026-12-22-world-personality-66'/'山河列传.html')
assert sha(base)=='6e5f2a2237de346b6eb6199dcbe2e0267640288f5b9823c30473b77446a59a20'
def build(suffix):
 h=base
 blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
 for i,source in [(18,'\n'.join(read(p/'source'/n) for n in ('world-abilities.js','minigame-registry.js','game'+suffix+'.js'))),(8,read(p/'source'/('world-conflict'+suffix+'.js'))),(2,read(p/'source'/('world'+suffix+'.js')))]:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 return h
v67=build('-67')
v68=build('')
assert sha(v67.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='7f963cd52cc2a45d255528c99de153b860e32b88200699726be6a9d90e5b0587'
assert sha(v68.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='72e61a1b8c5f4f4d6449a2eae28775d2f0274439de6c65f994b69457cf1d13f2'
assert v68==read(p/'山河列传.html')
print(sha(v68))
