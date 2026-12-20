from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-20-world-naval-truce-24'/'山河列传.html')
assert sha(h)=='a37f8a8658eee33a2c40dde5578b39c5a7152fbbd13681eeddb916f75dccd2f4'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
m=blocks[18]
h=h[:m.start(1)]+read(p/'source'/'game.js')+h[m.end(1):]
anchor='      </section>\n      <section data-book="turn" class="book-turn-stage" hidden>'
assert h.count(anchor)==1
h=h.replace(anchor,read(p/'source'/'credit.html')+anchor,1)
assert sha(h)=='7c166463b29ebee26700d94d10b587387bc141f1d6f994fe20a76ec81d917969'
if len(sys.argv)>1:assert h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
