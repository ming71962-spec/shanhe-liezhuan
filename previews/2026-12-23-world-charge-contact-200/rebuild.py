from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='c3909b2d822ff07c93c670e1b1833f933ec971479105dfa3e06b0fc66953ca05'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
a=base[:b[8].start(1)]+read('source199','world-conflict.js')+base[b[8].end(1):]
view=read('source','world-observation.js')+'\n'+read('source','sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
out=base[:b[15].start(1)]+view+base[b[15].end(1):]
out=out[:b[8].start(1)]+read('source','world-conflict.js')+out[b[8].end(1):]
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ae107a15bb858ea81b2cf208cad687909a8cf6df38d7b1d5c4e8ed9a64a4409c'
assert sha(out.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='7e10ce7d6ef1a38b4bd62a34f76b49d3db38d20a356350fd43379c400b108c36'
assert out==(p/'山河列传.html').read_text(encoding='utf-8')
print('199/200 verified',sha(out))