from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode().replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode()).hexdigest()
prev=Path(sys.argv[1]) if len(sys.argv)>1 else p.parent/'2026-12-23-world-defense-contact-80'
base=read(prev/'山河列传.html')
assert sha(base)=='a024933b8b80085a975f94c986602e7d389bba79403393e8e01c1d6c165d4cd6'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(blocks)==20
# Registry source is unchanged. Recover the exact prefix from the prior bundle.
bundle=blocks[18].group(1)
first=read(p/'source'/'game-81.js')
# game.js begins with its unique root destructuring.
marker="(function(root){\n  'use strict';\n  const S=root.Shanhe"
# use explicit prefix length matching the two unchanged registry files
prefix=read(p/'source'/'world-abilities.js')+'\n'+read(p/'source'/'minigame-registry.js')+'\n'
assert bundle.startswith(prefix)
def build(suffix):
 h=base
 for i,source in [(18,prefix+read(p/'source'/('game'+suffix+'.js'))),(2,read(p/'source'/('world'+suffix+'.js')))]:
  b=blocks[i];h=h[:b.start(1)]+source+h[b.end(1):]
 if not suffix:
  m=re.search(r'<style>\n([\s\S]*?)\n  </style>',h);h=h[:m.start(1)]+read(p/'source'/'style.css')+h[m.end(1):]
 return h
v81,v82=build('-81'),build('')
assert sha(v81.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='aa7f93094d609009574db888fe3364c9dac876642bc626cd264d70ed89e1bc89'
assert sha(v82.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ce094920350d3f2b143ef6be2d0dd6db7737b545a2fe60bd545661a6188f4ca3'
assert v82==read(p/'山河列传.html')
print('Rebuilt both:',sha(v82))
