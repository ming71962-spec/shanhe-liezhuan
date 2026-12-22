from pathlib import Path
import re,hashlib,sys
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
base=read(Path(sys.argv[1]) if len(sys.argv)>1 else p.parent/'2026-12-23-world-repair-rescue-72'/'山河列传.html')
assert sha(base)=='f5ddce55779dee62ef555e3ed45608304961a69f51c35567870688ad8aaa6f3f'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(blocks)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15].group(1)).group(1)
def build(suffix):
 h=base
 entries=[(18,'\n'.join(read(p/'source'/n) for n in ('world-abilities.js','minigame-registry.js','game'+suffix+'.js')))]
 if not suffix:
  view=read(p/'source'/'sandbox-view.js').replace("'assets/golden-tree.webp'","'"+asset+"'",1)
  entries.append((15,read(p/'source'/'world-observation.js')+'\n'+view))
 entries.append((2,read(p/'source'/'world.js')))
 for i,source in entries:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 if not suffix:
  css=re.search(r'<style>\n([\s\S]*?)\n  </style>',h)
  h=h[:css.start(1)]+read(p/'source'/'style.css')+h[css.end(1):]
 return h
v73=build('-73')
v74=build('')
assert sha(v73.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='3ae4d60faab77d2e9023717cc076de0fdbe3fab23f986b1b6374f8c46a6e6c32'
assert sha(v74.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='c17536da868700c26ee1f5e275efea7b8c6b9cc56f404626ebe95a8860471195'
assert v74==read(p/'山河列传.html')
print(sha(v74))
