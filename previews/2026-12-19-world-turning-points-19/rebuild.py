from pathlib import Path
import re, hashlib, sys
here=Path(__file__).resolve().parent
base=here.parent/'2026-12-19-world-regroup-18'/'山河列传.html'
def read(path):
    return path.read_bytes().decode('utf-8').replace('\r\n','\n')
html=read(base)
assert hashlib.sha256(html.encode()).hexdigest()=='7bfa115b9fae13a822aa056f7475ce6a0b14dcc5a5762c425144660fcef01d9f'
blocks=list(re.finditer(r'(<script>\n)(.*?)(\n</script>)',html,re.S))
assert len(blocks)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15][2])
view=read(here/'source'/'sandbox-view.js')
assert asset and view.count("'assets/golden-tree.webp'")==1
view=view.replace("'assets/golden-tree.webp'","'"+asset[1]+"'")
for i,content in [(15,read(here/'source'/'world-observation.js')+'\n'+view),(12,read(here/'source'/'kingdom.js'))]:
    m=blocks[i]
    html=html[:m.start(2)]+content+html[m.end(2):]
assert html.count('data-progress-scope="shanhe-art-candidate-1"')==1
if len(sys.argv)>1:
    assert html.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)==read(Path(sys.argv[1]))
(here/'山河列传.html').write_bytes(html.encode('utf-8'))