from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='08cf9cc70fda5ab13cc9e839a72a80626cb052b5a1b6023fddb2573152f221d3'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=read('source','world-observation.js')+'\n'+read(d,'sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 game='\n'.join([read('source','world-abilities.js'),read('source','minigame-registry.js'),read(d,'game.js')])
 out=base
 for i,src in [(18,game),(15,view),(8,read(d,'world-conflict.js'))]:
  out=out[:b[i].start(1)]+src+out[b[i].end(1):]
 return out
a,out=build('source205'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6c0ab3c3e55b664d8e3ccb4958310be9acc0f7cb9bc245f65cb49545a9f368f4'
assert sha(out.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='4d54c202b699f7de0c02fd08dd8f3880d9af9801262cf476b52510aa286a9fe3'
assert out==(p/'山河列传.html').read_text(encoding='utf-8')
print('205/206 verified',sha(out))