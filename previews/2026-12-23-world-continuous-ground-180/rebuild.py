from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='f0e70f692814ff93fa3f1aceb720aed35727acd4d3cbc8c265ff90fa94dba232'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source179'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='8fd4533f2a5b5737041c350c5e66c28cf57416ab166cd2ac85f809853d32ed7b'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='b14e770fbf5698192c4ea0b21a2bf5d690b98ec4592ab68deb441f221ac17b7c'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('179/180 verified',sha(c))
