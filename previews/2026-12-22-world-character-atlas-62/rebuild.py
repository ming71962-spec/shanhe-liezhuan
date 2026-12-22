from pathlib import Path
import re,hashlib
p=Path(__file__).resolve().parent
def read(f):return f.read_bytes().decode('utf-8').replace('\r\n','\n')
def sha(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
base=read(p.parent/'2026-12-22-world-character-ui-60'/'山河列传.html')
assert sha(base)=='6de1b9b1339fa2d2fb53514dfda32e1c926c1fd2bc7389d044b7d7177f10d350'
old='<header><span id="inspector-kind"></span><button id="inspector-close"'
new='<header><span id="inspector-kind"></span><nav id="unit-inspector-nav" class="unit-inspector-nav" aria-label="跳转人物信息" hidden></nav><button id="inspector-close"'
assert base.count(old)==1
base=base.replace(old,new)
def build(suffix):
 h=base
 b=re.search(r'<style>\n([\s\S]*?)\n  </style>',h)
 h=h[:b.start(1)]+read(p/'source'/('style'+suffix+'.css'))+h[b.end(1):]
 blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
 b=blocks[18]
 return h[:b.start(1)]+'\n'.join(read(p/'source'/n) for n in ('world-abilities.js','minigame-registry.js','game'+suffix+'.js'))+h[b.end(1):]
v61=build('-61')
v62=build('')
assert sha(v61.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='4c0ea358f72171351cca21f5596b132a1a95b0fdc7c79d0894a213406a91aebd'
assert sha(v62.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ba27be2c181f1d925cc938b98bc2a711ea8ccbf99deb3896d1e7fb44ed172c26'
assert v62==read(p/'山河列传.html')
print(sha(v62))
