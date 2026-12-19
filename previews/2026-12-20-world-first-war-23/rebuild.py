from pathlib import Path
import hashlib,re,sys
here=Path(__file__).resolve().parent
def read(p): return p.read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s): return hashlib.sha256(s.encode()).hexdigest()
html=read(here.parent/'2026-12-19-world-first-play-22'/'山河列传.html')
assert sha(html)=='de6e863899dee9eebc2adc086560545c27ba0016401e6d625795a8950dee7276'
src=here/'source'
old=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',html));assert len(old)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)'",old[15][1])[1]
view=read(src/'sandbox-view.js')
assert view.count("'assets/golden-tree.webp'")==1
view=view.replace("'assets/golden-tree.webp'","'"+asset+"'",1)
for i,body in [(18,read(src/'game.js')),(15,read(src/'world-observation.js')+'\n'+view),(8,read(src/'world-conflict.js'))]:
 m=old[i];html=html[:m.start(1)]+body+html[m.end(1):]
scope=' data-progress-scope="shanhe-art-candidate-1"'
assert html.count(scope)==1
if len(sys.argv)>1: assert html.replace(scope,'',1)==read(Path(sys.argv[1]))
(here/'山河列传.html').write_bytes(html.encode())
print(sha(html))
