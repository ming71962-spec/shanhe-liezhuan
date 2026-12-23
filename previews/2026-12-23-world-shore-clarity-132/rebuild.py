from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='aa38d889a325907f13502f1b9d9b67818c7cd187cacdf6f111458218a281e1a7'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read131=lambda n:(p/'source131'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read131('sandbox-view.js') if stage==131 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+s+base[b[15].end(1):]
a,c=build(131),build(132)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='363ef1d99c29e752242b4683f671a9c854d9aa5dd601c31488a274476ce9ed89'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='614bc4e73c8806cb65575b6459309eaa932ae120fc1ff59006872408d9fec943'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('131/132 verified',sha(c))
