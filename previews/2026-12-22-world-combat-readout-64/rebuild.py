from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
base=read(p.parent/'2026-12-22-world-character-atlas-62'/'山河列传.html')
assert sha(base)=='3fb6135a5a1ab6f63c624fba11b29040c7c9b4307ae20181cf1614d9aaee76d6'
def build(suffix):
 h=base
 b=re.search(r'<style>\n([\s\S]*?)\n  </style>',h)
 h=h[:b.start(1)]+read(p/'source'/'style.css')+h[b.end(1):]
 blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
 for i,source in [(18,'\n'.join(read(p/'source'/n) for n in ('world-abilities.js','minigame-registry.js','game'+suffix+'.js'))),(8,read(p/'source'/('world-conflict'+suffix+'.js')))]:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 return h
v63=build('-63')
v64=build('')
assert sha(v63.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ad2f3e3b2ed632313b104b39724cd1b521586cf6a45553d2cf4d2bfcdc8ab205'
assert sha(v64.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ee49786c9aa498e823058a50adf188552ec84a59058143a759b5949a4a7df6c0'
assert v64==read(p/'山河列传.html')
print(sha(v64))
