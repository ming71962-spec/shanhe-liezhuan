from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='ae54d876408b2fd9d1ee3c36ba9301f0849815b6d6d8fd0ea2c233f639e58423'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
def build(d):
 out=base
 for i,src in [(13,read(d,'living-world.js')),(8,read('source','world-conflict.js'))]:
  out=out[:b[i].start(1)]+src+out[b[i].end(1):]
 return out
a,c=build('source187'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='7900731e2a7cb92b7235da5e80a5402c3527dfd79939529cf640c2e688d67a92'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='77faf9d3f4fbdeabf9505a24353c0a620c4e8e323a19a052484c9027f1e5d284'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('187/188 verified',sha(c))
