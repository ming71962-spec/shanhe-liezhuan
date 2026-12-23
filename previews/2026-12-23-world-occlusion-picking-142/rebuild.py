from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='f6fda171d9691d2d5805cd08b697640c386b7c91fc0441c821a136a0b49b6eba'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read141=lambda n:(p/'source141'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read141('sandbox-view.js') if stage==141 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 ui=chr(10).join([read('world-abilities.js'),read('minigame-registry.js'),read('game.js')])
 return base[:b[15].start(1)]+s+base[b[15].end(1):b[18].start(1)]+ui+base[b[18].end(1):]
a,c=build(141),build(142)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='15d615174258a8808fa2798e67983f23263086b54692918a288cdf92a0fcb6c7'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='380d4f67b6d20e8b93cf61817d7c7df2e2018d02f4b4bcac12e7dde4edf292f1'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('141/142 verified',sha(c))
