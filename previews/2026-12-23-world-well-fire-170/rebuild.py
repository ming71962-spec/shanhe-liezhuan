from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='fb4b29664bb41d065b85e7ef12fc59443352588b21e94fddf7ebb90c273de072'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda d,f:(p/d/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(final):
 obs=read('source' if final else 'source169','world-observation.js')
 rep={15:obs+'\n'+read('source','sandbox-view.js').replace('assets/golden-tree.webp',asset,1)}
 if final:rep.update({2:read('source','world.js'),18:'\n'.join(read('source',f) for f in ['world-abilities.js','minigame-registry.js','game.js'])})
 s=base
 for i in sorted(rep,reverse=True):s=s[:b[i].start(1)]+rep[i]+s[b[i].end(1):]
 return s
a,c=build(False),build(True)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='65c32986dbe6a165a6f3c687ed6e7c73e4ec07676ec50a9fc481e797770b4c72'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6183fa1383621d1dd05ee46baccb08ed1c8689b3cf904eb8a61a999679d25269'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('169/170 verified',sha(c))
