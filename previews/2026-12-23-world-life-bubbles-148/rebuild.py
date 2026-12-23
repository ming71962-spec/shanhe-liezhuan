from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='3b99bf08b6ef7c3f9f47ba4d9562f8c7b5b9a8584e7bf723cf1aba2b77ff68ea'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
read=lambda d,n:(p/d/n).read_text(encoding='utf8')
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source147'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='b778376c5c009ef8b49606be18aef687a7c8ae1464828ef9dd542bece66f58da'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='69372ad548cbca15fbf8707e7dd6d9b65e5ae1c405b658df91ff1c5cf85ddce1'
assert c==(p/'山河列传.html').read_text(encoding='utf8')
print('147/148 verified',sha(c))
