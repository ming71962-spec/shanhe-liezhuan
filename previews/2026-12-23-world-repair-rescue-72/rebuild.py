from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
base=read(p.parent/'2026-12-23-world-banner-guard-70'/'山河列传.html')
assert sha(base)=='2341763b67ff2d5d029269860c7c92903a2610cf1abb3f1dc05f6f7ebf4e90bf'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(blocks)==20
gold=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",blocks[15].group(1)).group(1)
def build(suffix):
 h=base
 view=read(p/'source'/('sandbox-view'+suffix+'.js')).replace("'assets/golden-tree.webp'","'"+gold+"'",1)
 for i,source in [(18,'\n'.join(read(p/'source'/n) for n in ('world-abilities'+suffix+'.js','minigame-registry.js','game'+suffix+'.js'))),(15,read(p/'source'/'world-observation.js')+'\n'+view),(2,read(p/'source'/('world'+suffix+'.js')))]:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 return h
v71=build('-71')
v72=build('')
assert sha(v71.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='1b661e42d9efa303ff140b0e0acafb5fbf80d4771423d1bb01c1a629300dd355'
assert sha(v72.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ecc2d1f2e9db05dcf6c0a26b1bfc882fef85a13f3afd79a09db08a296cc38186'
assert v72==read(p/'山河列传.html')
print(sha(v72))
