from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='45b5d4b7181fe76eb478e4f2b2f969d4468364a613ed15b4235ce329d7f80ba9'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d,game=False):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 out=base
 if game:
  g='\n'.join(read('source',f) for f in ['world-abilities.js','minigame-registry.js','game.js'])
  out=out[:b[18].start(1)]+g+out[b[18].end(1):]
 out=out[:b[15].start(1)]+view+out[b[15].end(1):]
 return out
a,c=build('source191'),build('source',True)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='143f73e58d50f694258a0b6a4f5073005308c9ccf0ff7ad76124eb0318d10d40'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='c130c3b91806025e8192ddc92100c15ce841bf24cac1b3b105324982e382a64a'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('191/192 verified',sha(c))
