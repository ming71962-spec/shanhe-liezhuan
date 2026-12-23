from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='054b417bdf86f6fd06cc6a9f55610ebc8b8f847923cacde877525b7aec753873'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(d):
 view=(p/'source'/'world-observation.js').read_text(encoding='utf8')+'\n'+(p/d/'sandbox-view.js').read_text(encoding='utf8').replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+view+base[b[15].end(1):]
a,c=build('source153'),build('source')
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='bfdd03bdde45935d14627ecab5b3a6ebbe697ca20dfa614947813c96f00a3446'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='6e66d456471ae1bd7c2f5194d6ac728cd02bafdf53a1f60c84bd7391dcc1134c'
assert c==(p/'山河列传.html').read_text(encoding='utf8')
print('153/154 verified',sha(c))
