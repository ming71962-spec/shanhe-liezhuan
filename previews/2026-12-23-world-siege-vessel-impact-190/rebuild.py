from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='165dcdf3640a5c2d3423c3bb237e0e6dc1483fbb1a33264f1efdac68c1b797ad'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 out=base
 for i,src in [(15,view),(8,read(d,'world-conflict.js'))]:out=out[:b[i].start(1)]+src+out[b[i].end(1):]
 return out
a,c=build('source189'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='f3041adf9ec36446e1fe75f6244550615c6013f5c4d97a39d9dd9c1e8a9d07a1'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='4558115ac49f2ed85cfd1cac9b65ede1520d4cf3ee8a5097b01aef1882d6194f'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('189/190 verified',sha(c))
