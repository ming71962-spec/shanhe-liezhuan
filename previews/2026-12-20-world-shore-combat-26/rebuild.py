from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-20-world-archive-25'/'山河列传.html')
assert sha(h)=='7c166463b29ebee26700d94d10b587387bc141f1d6f994fe20a76ec81d917969'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
for i,source,marker in [(12,'kingdom.js','root.ShanheKingdoms ='),(11,'sandbox.js','root.ShanheSandbox='),(8,'world-conflict.js','root.ShanheWorldConflict =')]:
    m=blocks[i]; new=read(p/'source'/source)
    assert marker in m[1] and marker in new
    h=h[:m.start(1)]+new+h[m.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='cdc3f4ebb1347f6ae6b5ae4d09edc69386ff40148bc3018a0195b491a6402599'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
