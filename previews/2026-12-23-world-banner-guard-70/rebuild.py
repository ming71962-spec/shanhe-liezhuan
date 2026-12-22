from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
base=read(p.parent/'2026-12-23-world-food-awakening-68'/'山河列传.html')
assert sha(base)=='ad5506e0f33f0c0caa8d05663923200dbd46006036880c9c910fd4e1a4ef8ad0'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(blocks)==20
gold=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15].group(1)).group(1)
def build(suffix):
 h=base
 view=read(p/'source'/('sandbox-view'+suffix+'.js')).replace("'assets/golden-tree.webp'","'"+gold+"'",1)
 for i,source in [(18,'\n'.join(read(p/'source'/n) for n in ('world-abilities.js','minigame-registry.js','game'+suffix+'.js'))),(15,read(p/'source'/'world-observation.js')+'\n'+view),(8,read(p/'source'/('world-conflict'+suffix+'.js')))]:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 return h
v69=build('-69')
v70=build('')
assert sha(v69.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='86408c27bd8125702e3725e1eebf111ab2879fd1fe983083495ca613950473c8'
assert sha(v70.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='2ea3733af77186ed546f58ef7a68e4b91adb0ff0e31bf7f3b8e3c3213b428970'
assert v70==read(p/'山河列传.html')
print(sha(v70))
