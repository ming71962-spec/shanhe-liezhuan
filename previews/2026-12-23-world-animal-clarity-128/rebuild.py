from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf-8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='bc06ed659b40f35f8dd5a73f4994bffa697eb63b7c8f0259bc1f42a78617ec6a'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
read=lambda n:(p/'source'/n).read_text(encoding='utf-8')
read127=lambda n:(p/'source127'/n).read_text(encoding='utf-8')
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",b[15][1])[1]
def build(stage):
 s=read('world-observation.js')+'\n'+(read127('sandbox-view.js') if stage==127 else read('sandbox-view.js')).replace('assets/golden-tree.webp',asset,1)
 return base[:b[15].start(1)]+s+base[b[15].end(1):]
a,c=build(127),build(128)
assert sha(a.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='40cc4efe15d5a6fe1a5514f2b2ac862bb82a5bea1e10aeb8e37e239cd1632a47'
assert sha(c.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='975333aaf1ec367e8fed0c8e0c8dee1e0c4383d0f91b1399cca262f005782571'
assert c==(p/'山河列传.html').read_text(encoding='utf-8')
print('127/128 verified',sha(c))
