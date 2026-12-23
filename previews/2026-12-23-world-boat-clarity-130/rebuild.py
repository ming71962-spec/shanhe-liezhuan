from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='2ebb1581c2675e7b38c2a5c94c113ce1ccb6a986b2e57a741395fdd1fd69f5a2'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read129=lambda n:(p/'source129'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read129('sandbox-view.js') if stage==129 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+s+base[b[15].end(1):]
a,c=build(129),build(130)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='0d53becce01c90256d458af7558f1ce318f54f5f37b455265be93e6288027570'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ed6f30b09fb956bd4821daa4df2c1af70e4dafb7d9116b81e515a3e1a13ed7b8'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('129/130 verified',sha(c))
