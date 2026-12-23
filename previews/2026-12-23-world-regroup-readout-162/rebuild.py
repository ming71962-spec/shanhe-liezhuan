from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='7946b4ead0a6bfb755cc32498c3ed0a82aa9edfcb2fae924d0f000ef1488237e'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(final):
 rep={8:read('world-conflict.js'),12:read('kingdom.js'),18:'\n'.join(read(f) for f in ['world-abilities.js','minigame-registry.js','game.js'])}
 if final:rep[15]=read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)
 s=base
 for i in sorted(rep,reverse=True):s=s[:b[i].start(1)]+rep[i]+s[b[i].end(1):]
 return s
a,c=build(False),build(True)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='376f1f0ede430a1ede65cd24a34e94b31cfa1339e07b4138100dcefc3151bef0'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='cc06344154d13b6909ffb8e4351ce317725634a980c5515ef96eec841cc25303'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('161/162 verified',sha(c))
