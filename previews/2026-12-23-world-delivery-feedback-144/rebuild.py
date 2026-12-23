from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='804f76c14ed7cfbe514ce223145ab4840c2e3d55ce62dba250f6c6c73c3f2515'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read143=lambda n:(p/'source143'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read143('sandbox-view.js') if stage==143 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 w=read143('world.js') if stage==143 else read('world.js')
 return base[:b[2].start(1)]+w+base[b[2].end(1):b[15].start(1)]+s+base[b[15].end(1):]
a,c=build(143),build(144)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='27adcc10efc40b1ff7d420836decd7133138f49932623aefc1ed8b58a6cd48e9'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='91857c114f92c88b21763056165e61a90a7bdb2aa033075b4214d341dd5e8c79'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('143/144 verified',sha(c))
