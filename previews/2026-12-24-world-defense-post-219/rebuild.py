from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='0918d1094371e3f7a6d4af394d657be43e7f344e1701c6ce52c2d79f6e82e9a9'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
base=base[:b[8].start(1)]+(p/'source/world-conflict.js').read_text(encoding='utf8')+base[b[8].end(1):]
assert base==(p/'山河列传.html').read_text(encoding='utf8')
assert sha(base.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='95ae158ca02849b562fb8a26b0841adf84ef003a93b81c2cd08455a3521fedb4'
print('219 verified',sha(base))
