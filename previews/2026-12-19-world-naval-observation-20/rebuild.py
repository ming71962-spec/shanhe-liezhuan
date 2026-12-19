from pathlib import Path
import hashlib,re,sys
here=Path(__file__).resolve().parent
def read(p): return p.read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s): return hashlib.sha256(s.encode()).hexdigest()
html=read(here.parent/'2026-12-19-world-turning-points-19'/'山河列传.html')
assert sha(html)=='8526f4038d5b5d586470a2788ef6dde05da4cce7d7ae43ae96041b2c8d452e71'
src=here/'source'
old=list(re.finditer(r'(<script>\n)(.*?)(\n</script>)',html,re.S))
assert len(old)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",old[15][2])
view=read(src/'sandbox-view.js')
assert asset and view.count("'assets/golden-tree.webp'")==1
view=view.replace("'assets/golden-tree.webp'","'"+asset[1]+"'")
for i,code in [(18,read(src/'game.js')),(15,read(src/'world-observation.js')+'\n'+view)]:
 m=old[i];html=html[:m.start(2)]+code+html[m.end(2):]
html,count=re.subn(r'<style>\n(?=/\* Observation-first layout only when the viewport is narrow\. \*/).*?</style>',lambda m:'<style>\n'+read(src/'compact-observer.css')+'</style>',html,count=1,flags=re.S)
assert count==1
line=next(l for l in read(src/'index.html').splitlines() if 'id="battle-return"' in l)
anchor='      <button type="button" id="zoom-in"'
assert html.count(anchor)==1 and html.count('data-progress-scope="shanhe-art-candidate-1"')==1
html=html.replace(anchor,line+'\n'+anchor,1)
if len(sys.argv)>1:
 ref=read(Path(sys.argv[1]))
 plain=html.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
 assert plain==ref,(sha(plain),sha(ref))
(here/'山河列传.html').write_bytes(html.encode())
print(sha(html))
