from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='e28448508c093bc9348cb7fed4d002b843b3a8a639c527a4bed1aad9496d982d'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source181'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='28081b8e01b7b45fcbb0eb5a6a35126e680ed1105b7308febebd85c44b24fbb6'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6df66c59bebbe0a1cb716d6ecea8a21da263b85790c1e1648890247884076be1'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('181/182 verified',sha(c))
