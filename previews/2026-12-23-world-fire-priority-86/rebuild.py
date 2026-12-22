from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='691121aca22fb4f90e86045fba3d25d32e9b6b041042c1ae90f8810da1d4226e'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
def build(n):
 s=(p/'source'/n).read_text()
 return base[:b[8].start(1)]+s+base[b[8].end(1):]
a,c=build('world-conflict-85.js'),build('world-conflict.js')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='0177ca719e31d99c217b5133fd6c513f5e9c9353bb03f626541b5c125811c16e'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='80f3a57270c010920b407dab7fa842bea39f82f53663d0e556338f5478b6dad7'
assert c==(p/'山河列传.html').read_text()
print('85/86 verified',sha(c))
