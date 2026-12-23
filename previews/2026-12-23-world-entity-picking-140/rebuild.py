from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='b7caa56b03dce9d4fd7b13add5b0babd43fd4fa02134454bc47fe276e0b01c9e'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read139=lambda n:(p/'source139'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read139('sandbox-view.js') if stage==139 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 if stage==139:return base[:b[15].start(1)]+s+base[b[15].end(1):]
 ui=chr(10).join([read('world-abilities.js'),read('minigame-registry.js'),read('game.js')])
 return base[:b[15].start(1)]+s+base[b[15].end(1):b[18].start(1)]+ui+base[b[18].end(1):]
a,c=build(139),build(140)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='78e0776f1a2df06dd716cb3a07f375a9e52c353dfa997d416fbbadf635c6f08a'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='f52f0d58ea103f13eedc85f1807e266b473c2ce3c3861276fe0d06c8c64f198e'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('139/140 verified',sha(c))
