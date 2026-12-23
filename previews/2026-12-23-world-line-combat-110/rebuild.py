from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='ee17ae3671ba8d603d59d494ab77f7b565526c2617e4fc4e981902d4171de00f'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
mini=read('minigame-registry.js')
def build(stage):
 h=base
 ops=[(8,(p/'source109'/'world-conflict.js').read_text(encoding='utf-8'))]
 if stage==110:ops=[(18,'\n'.join([read('world-abilities.js'),mini,read('game.js')])),(15,read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)),(8,read('world-conflict.js'))]
 for i,s in ops:h=h[:b[i].start(1)]+s+h[b[i].end(1):]
 return h
a,c=build(109),build(110)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ebed1fec591b1a4d02fdf9de1be6d03c827ea3c9e20b0bd881d663d8c0e60be5'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='8803c855f53a27a5cd16c23f63b4ed9e220ca3c9c9fdd5e84b2cd5683043e4bd'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('109/110 verified',sha(c))
