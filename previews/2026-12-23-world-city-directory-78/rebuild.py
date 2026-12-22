from pathlib import Path
import re,hashlib,sys
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
prev=Path(sys.argv[1]) if len(sys.argv)>1 else p.parent/'2026-12-23-world-wood-mentor-76'
base=read(prev/'山河列传.html')
assert sha(base)=='60941086968cce7a915fcc4619985e1b787a194522a843e64c9a017817865fc9'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(blocks)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15].group(1)).group(1)
def build(suffix):
 h=base
 view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+asset+"'",1)
 obs=read(p/'source'/'world-observation.js')
 for i,source in [(18,'\n'.join(read(p/'source'/n) for n in ('world-abilities.js','minigame-registry.js','game'+suffix+'.js'))),(15,obs+'\n'+view)]:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 css=re.search(r'<style>\n([\s\S]*?)\n  </style>',h)
 h=h[:css.start(1)]+read(p/'source'/('style'+suffix+'.css'))+h[css.end(1):]
 return h
v77=build('-77');v78=build('')
assert sha(v77.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='0342cc10458db34b40df6686be6cf067214254ca7ef4eaf75f7fc3fd24caa4a2'
assert sha(v78.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='224341da9636310cd5c513c157ffcf843b2b80661729abc00f3c6296af12fb2b'
assert v78==read(p/'山河列传.html')
print('Rebuilt both:',sha(v78))
