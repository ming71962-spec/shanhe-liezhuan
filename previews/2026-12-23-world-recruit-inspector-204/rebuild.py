from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='a6fc82406e8b4ee1d9a7d4fdf9ef17a139e706df1f3decae2bbbd0197b2bbfa5'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
css=re.search(r'<style>\n([\s\S]*?)\n  </style>',base)
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 game='\n'.join([read('source','world-abilities.js'),read('source','minigame-registry.js'),read(d,'game.js')])
 out=base
 for i,src in [(18,game),(15,view),(8,read(d,'world-conflict.js'))]:
  out=out[:b[i].start(1)]+src+out[b[i].end(1):]
 if d=='source':out=out[:css.start(1)]+read('source','style.css')+out[css.end(1):]
 return out
a,out=build('source203'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='80fde6065c29ded59f9d1e9fbd351befe378a3e476dc1922b545d424cb361b4a'
assert sha(out.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='9c0366f6009a72e10b01281649b9a8ac61d33d1c8a8fa45f065d7d6b8665be4b'
assert out==(p/'山河列传.html').read_text(encoding='utf-8')
print('203/204 verified',sha(out))