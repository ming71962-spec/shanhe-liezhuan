from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='a51a8a307bf72b605185e3113afe485dcb9c39b8167d40706811d57c42ad1451'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(final):
 rep={15:read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)}
 if final:rep.update({8:read('world-conflict.js'),18:'\n'.join(read(f) for f in ['world-abilities.js','minigame-registry.js','game.js'])})
 s=base
 for i in sorted(rep,reverse=True):s=s[:b[i].start(1)]+rep[i]+s[b[i].end(1):]
 return s
a,c=build(False),build(True)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='e7d27cd9d2df246c91375692e8cc5575496f5e9bd9ded9dae6ff5f4661b1bd07'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='b283d3e2b641a502457c9fef68e3081885f5d734e13b0fa11b60afc6d77fc122'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('165/166 verified',sha(c))
