from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='2f179e70058f33b67e4aa6f674f79234d302b866548e70df7c7568eaf8254c47'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
def build(d):
 return base[:b[12].start(1)]+(p/d/'kingdom.js').read_text(encoding='utf-8')+base[b[12].end(1):]
a,c=build('source159'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='160fd2003899e4d4fc3584223b449f05c19947854f5dfc5d94cf9138c26f0e7d'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='e440211ea4a0bca01e32f1d57234bfa6dc7e8ffc07d2cd52624c962ace10c68c'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('159/160 verified',sha(c))
