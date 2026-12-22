from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
base=read(p.parent/'2026-12-22-world-siege-damage-58'/'山河列传.html')
assert sha(base)=='50e0ee91786c08e2fcdaecdf5aa53a32c0926716a2e7e9bfecb24836520170a5'
b=re.search(r'<style>\n([\s\S]*?)\n  </style>',base)
h=base[:b.start(1)]+read(p/'source'/'style.css')+base[b.end(1):]
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
b=blocks[18]
v59=h[:b.start(1)]+read(p/'source'/'game-59.js')+h[b.end(1):]
assert sha(v59.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='0011ecbb711195d69d8f0ef1a3f1d786f403f008bcda5cc59b9780a863d8fba9'
v60=h[:b.start(1)]+'\n'.join(read(p/'source'/name) for name in ('world-abilities.js','minigame-registry.js','game.js'))+h[b.end(1):]
assert sha(v60.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='2488179a13e671274d490f72295a17d7b8ae283a34d7ccacd5947861439932d8'
assert v60==read(p/'山河列传.html')
print(sha(v60))
