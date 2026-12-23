from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='8fba41a6c592137845a22b4de180ce9736beb3a7e664d4567f125433936df497'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read121=lambda n:(p/'source121'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 h=base
 if stage==121:ops=[(8,read121('world-conflict.js')),(2,read121('world.js'))]
 else:ops=[(18,'\n'.join([read('world-abilities.js'),read('minigame-registry.js'),read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)),(8,read('world-conflict.js')),(2,read('world.js'))]
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(121),build(122)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6c9a564132ec16334c22c522e2845005429ca5b075fca181e9d545388f90fde6'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='622de38234107bd671c113fbe73702a18b158e83f3f6683c33fa6f408785542b'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('121/122 verified',sha(c))
