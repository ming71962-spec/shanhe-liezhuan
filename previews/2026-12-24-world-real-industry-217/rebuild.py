from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='3730b5fc4683487f36ec81c8a1a41c5d07d8bc27cb017942135ca528e40ba856'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda f:(p/'source'/f).read_text(encoding='utf8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
parts={2:read('world.js'),15:read('world-observation.js')+'\n'+read('sandbox-view.js').replace('assets/golden-tree.webp',asset,1)}
for i,s in sorted(parts.items(),reverse=True):base=base[:b[i].start(1)]+s+base[b[i].end(1):]
assert base==(p/'山河列传.html').read_text(encoding='utf8')
assert sha(base.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='ec0f9b5165df7d3bcb266222dcefddb5032d3fbf825ca93687f98fe03bc92daf'
print('217 verified',sha(base))
