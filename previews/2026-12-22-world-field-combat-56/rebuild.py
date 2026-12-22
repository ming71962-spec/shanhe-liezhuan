from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
h=read(p.parent/'2026-12-22-world-defense-formation-54'/'山河列传.html')
assert sha(h)=='5ae0732b12bdd858b3c1b39fab0a6c78e5387c9028286340d48e1d924194b2b0'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
b=blocks[8]
for file,expected in [('world-conflict-55.js','63dbbbf468ebf01c55f7c61ad5bc71bbe51ea2b00c53b381ac6b2387a7743492'),('world-conflict.js','6d0140035986a11b5cadc8ef82e34af3cdcc6d3a6ddc6f8b827bd96fa4bd00df')]:
 result=h[:b.start(1)]+read(p/'source'/file)+h[b.end(1):]
 assert sha(result.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))==expected
assert result==read(p/'山河列传.html')
print(sha(result))
