from pathlib import Path
import re,sys,hashlib
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda h:hashlib.sha256(h.encode()).hexdigest()
assert sha(base)=='a6840f995c066dd5c4df5324ed10a66b4d9a5f022669ae779ec04a619da0eb62'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
src=p/'source';read=lambda n:(src/n).read_text()
oldview=b[15][1].split('\n(function(root){',1)[1]
oldview='(function(root){'+oldview
def build(stage):
 h=base
 view=oldview if stage==91 else read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 for i,s in [(18,'\n'.join(read(n) for n in ['world-abilities.js','minigame-registry.js','game-91.js' if stage==91 else 'game.js'])),(15,read('world-observation.js')+'\n'+view),(8,read('world-conflict.js'))]:
  h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 m=re.search(r'<style>\n([\s\S]*?)\n  </style>',h);assert m
 return h[:m.start(1)]+read('style.css')+h[m.end(1):]
a,c=build(91),build(92)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='60e9921ef0d4f5698c69f58fa3ad6efd53cfd14e935bdd4da2bfc6d7285de1ad'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='d89ac5f07d821dc4996f7e1161a104b21a5eecdc4226c48eb576e33ffa7c7124'
assert c==(p/'山河列传.html').read_text()
print('91/92 verified',sha(c))
