from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='f1f9396639cc7556c821cea9ea6e8d051117c31e854f1580183f52039265d089'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source171'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6d5f9db87f4de098a41556f5a89b70e65732dbe1bd05f889c8f26ac3f71c7e5f'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='50a30686ba86819ae6fc56d45c49dcbb7c0a68b955fc573967d77406b11811f7'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('171/172 verified',sha(c))
