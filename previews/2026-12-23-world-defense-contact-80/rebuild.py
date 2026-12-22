from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode().replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
prev=Path(sys.argv[1]) if len(sys.argv)>1 else p.parent/'2026-12-23-world-city-directory-78'
base=read(prev/'山河列传.html')
assert sha(base)=='281560f37e6d54e7d9a2e15fa1220b9969f655ac453cf94d6be8587b64588f54'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(blocks)==20
def build(suffix):
 b=blocks[8];return base[:b.start(1)]+read(p/'source'/('world-conflict'+suffix+'.js'))+base[b.end(1):]
v79,v80=build('-79'),build('')
assert sha(v79.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='22d0decb519ca6a58efe7508adaf389f6c24050d6580b982d52a253ece74ea82'
assert sha(v80.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='407a974e0508e2b8c0158f606e5449ca037371a308f524d64f2775b004e3b816'
assert v80==read(p/'山河列传.html')
print('Rebuilt both:',sha(v80))
