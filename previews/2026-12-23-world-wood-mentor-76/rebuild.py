from pathlib import Path
import re,hashlib,sys
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
prev=Path(sys.argv[1]) if len(sys.argv)>1 else p.parent/'2026-12-23-world-border-boat-74'
base=read(prev/'山河列传.html')
assert sha(base)=='bcfab89b20e7efbd90e2cd21297fce06370eb9b74f263d7599470cd83744c299'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(blocks)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15].group(1)).group(1)
def build(suffix):
 h=base
 view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+asset+"'",1)
 obs=read((prev if suffix else p)/'source'/'world-observation.js')
 for i,source in [(18,'\n'.join(read(p/'source'/n) for n in ('world-abilities.js','minigame-registry.js','game'+suffix+'.js'))),(15,obs+'\n'+view),(2,read(p/'source'/'world.js'))]:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 if not suffix:
  css=re.search(r'<style>\n([\s\S]*?)\n  </style>',h)
  h=h[:css.start(1)]+read(p/'source'/'style.css')+h[css.end(1):]
 return h
v75=build('-75')
v76=build('')
assert sha(v75.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='93a5e9b845399489d8a72ef0ba181809b2855df5a91fe51ddfa309c9205d4105'
assert sha(v76.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='3ab39ae8617d5a2ae7e72539976b6082f9d3d6c2caf4c9300159e7b43b903716'
assert v76==read(p/'山河列传.html')
print(sha(v76))
