from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='bab021d0ae4990c319d0cbe5314d2ee2778e002cf671fb0ab51ecd5e9ab46296'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read145=lambda n:(p/'source145'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read145('sandbox-view.js') if stage==145 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 conf=read145('world-conflict.js') if stage==145 else read('world-conflict.js')
 ui=chr(10).join([read145('world-abilities.js') if stage==145 else read('world-abilities.js'),read('minigame-registry.js'),read145('game.js') if stage==145 else read('game.js')])
 return base[:b[8].start(1)]+conf+base[b[8].end(1):b[15].start(1)]+s+base[b[15].end(1):b[18].start(1)]+ui+base[b[18].end(1):]
a,c=build(145),build(146)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='0f04b6df811eec8e4758848aa6b84ea8e028cfee2f805d71a426ac0f0746b71f'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ab0df472316c93b15d2379b8ca9c1def3087fb7371d65d409fccc54647bedff1'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('145/146 verified',sha(c))
