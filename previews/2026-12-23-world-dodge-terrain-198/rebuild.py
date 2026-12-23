from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='f014a779aef4c314b1c0c29f38d50635c67e93c415a6a8267409f031b67182e7'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
src=(p/'source'/'world-conflict.js').read_text(encoding='utf-8')
out=base[:b[8].start(1)]+src+base[b[8].end(1):]
assert sha(out.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='b538ae1638e056091613c2844fc38b7fac0974e97b3a6560d04dca79adaaf6bd'
assert out==(p/'山河列传.html').read_text(encoding='utf-8')
print('198 verified',sha(out))