from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-21-world-war-identity-33'/'山河列传.html')
assert sha(h)=='83d3eb0b68f8e6c65ff32134afbc51addc886072b65eea10aab69664f36e3583'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
m=blocks[8];h=h[:m.start(1)]+read(p/'source'/'world-conflict.js')+h[m.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='6b4f1a0c0a5aa6875c0606cba3654c92561cd99d945148cc49c2b496326c17ba'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))

