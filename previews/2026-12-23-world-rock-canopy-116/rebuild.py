from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='25c8d805b902bd69215e889f84ea770fbc4d2ac12d281c933a629a37c918fa26'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read115=lambda n:(p/'source115'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
mini=read('minigame-registry.js')
def build(stage):
 h=base
 ops=[(15,read('world-observation.js')+'\n'+read115('sandbox-view.js').replace('assets/golden-tree.webp',asset,1))]
 if stage==116:ops=[(18,'\n'.join([read('world-abilities.js'),mini,read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1))]
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(115),build(116)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='cea45b387df34e4418850f2bcbf20b25b2faa9a9dfca7e474d4fa8aa2812e574'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='2496c0092538bfa4dcadb3f8baacd77cdd3586f0b8916d96845a40c4803477ec'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('115/116 verified',sha(c))
