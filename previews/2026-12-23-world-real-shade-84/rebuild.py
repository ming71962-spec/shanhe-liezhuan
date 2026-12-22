from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='2b8bbd17d0c3f5c3b855308400ae528b5976be4b2f5bedf62f841364ff187ab1'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
src=p/'source';read=lambda n:(src/n).read_text()
prefix=read('world-abilities.js')+'\n'+read('minigame-registry.js')+'\n'
assert b[18][1].startswith(prefix)
view=read('sandbox-view.js').replace("'assets/golden-tree.webp'","'"+asset+"'",1)
def build(stage):
 h=base
 for i,s in [(18,b[18][1] if stage==83 else prefix+read('game.js')),(15,read('world-observation.js')+'\n'+view),(2,read('world-83.js' if stage==83 else 'world.js'))]:
  h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(83),build(84)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='f563d299b7dad7b39ba3a5d84c6234637d6ab6ed2ca24c3904501d82f7f67ae8'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='14234f7786790f01947cc840fbb92325654b47d88c06ef8f40f52e50dffbe074'
assert c==(p/'山河列传.html').read_text()
print('83/84 verified',sha(c))
