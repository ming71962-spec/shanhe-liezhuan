from pathlib import Path
import re, hashlib, sys
here=Path(__file__).resolve().parent
base=here.parent/'2026-12-19-world-siege-17'/'山河列传.html'
def read(path):
    return path.read_bytes().decode('utf-8').replace('\r\n','\n')
html=read(base)
assert hashlib.sha256(html.encode()).hexdigest()=='33580127c68c18279b2e41dca2e461d84a92095bfb1ccdd758c87744a4bc9f71'
blocks=list(re.finditer(r'(<script>\n)(.*?)(\n</script>)',html,re.S))
assert len(blocks)==20
for i,name in [(18,'game.js'),(12,'kingdom.js')]:
    m=blocks[i]
    html=html[:m.start(2)]+read(here/'source'/name)+html[m.end(2):]
assert html.count('data-progress-scope="shanhe-art-candidate-1"')==1
if len(sys.argv)>1:
    assert html.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)==read(Path(sys.argv[1]))
(here/'山河列传.html').write_bytes(html.encode('utf-8'))