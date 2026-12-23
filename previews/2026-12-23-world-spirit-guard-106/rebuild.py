from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='74ea6dab408299f36dfc070da660d3b6898bce2f7ad2fd6503adb2b70d81277b'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
mini=read('minigame-registry.js');off=b[18][1].index(mini);oldgame=b[18][1][off+len(mini)+1:]
def build(stage):
 h=base
 ops=[(18,'\n'.join([read('world-abilities.js'),mini,oldgame if stage==105 else read('game.js')])),(8,read('world-conflict.js'))]
 if stage==106:ops.insert(1,(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)))
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 if stage==106:
  m=re.search(r'<style>\n([\s\S]*?)\n  </style>',h);h=h[:m.start(1)]+read('style.css')+h[m.end(1):]
 return h
a,c=build(105),build(106)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6dea7d2f95dd8fd5c47e9e82840284e6e4142641033a7180bbfdcfd984abd030'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ecb5458546ba6da537886cf9b0703dfd230c1418f8e986a5deda4c36c4e1ae52'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('105/106 verified',sha(c))
