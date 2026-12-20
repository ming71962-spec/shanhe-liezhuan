from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
base=p.parent/'2026-12-20-world-first-war-23'/'山河列传.html'
h=read(base)
assert sha(h)=='b641b8a7ffc2e65ce0d5c2d4cc71c094b88f6712b93dd285986f47a95946c247'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
view=blocks[15][1];cut=view.index('(function(root){',1);assert view[cut-1]=='\n'
for i,s in [(18,read(p/'source'/'game.js')),(15,read(p/'source'/'world-observation.js')+'\n'+view[cut:])]:
 m=blocks[i];h=h[:m.start(1)]+s+h[m.end(1):]
assert sha(h)=='a37f8a8658eee33a2c40dde5578b39c5a7152fbbd13681eeddb916f75dccd2f4'
if len(sys.argv)>1:assert h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
