from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='4072827b645c4b0c9bb318215beb7faf63378daf01bc17d62ec8dc15afafa031'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf-8')
def build(final):
 rep={12:read('kingdom.js')}
 if final:rep[8]=read('world-conflict.js')
 s=base
 for i in sorted(rep,reverse=True):s=s[:b[i].start(1)]+rep[i]+s[b[i].end(1):]
 return s
a,c=build(False),build(True)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='0d1aafa1bbde4f82cf2589ce07d73f3093aea84a98c8c37556b95b5db9e65db7'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ef6696f53d29512a7c5b54559379142464a59ceb0fa881f1cee1f9e6229afb71'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('163/164 verified',sha(c))
