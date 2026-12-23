from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
base=(Path(sys.argv[1])/'山河列传.html').read_text(encoding='utf8')
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assert sha(base)=='514f8f76163531bcf58de9c859b40d0168d590bef2f57ab17900403082a4aed5'
b=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',base));assert len(b)==20
v=b[15][1];start=v.index("(function(root){\n  'use strict';\n  const S=root.Shanhe,B=root.ShanheSandbox,combat")
asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",v)[1]
s=v[:start]+(p/'source/sandbox-view.js').read_text(encoding='utf8').replace('assets/golden-tree.webp',asset,1)
base=base[:b[15].start(1)]+s+base[b[15].end(1):]
assert base==(p/'山河列传.html').read_text(encoding='utf8')
assert sha(base.replace(' data-progress-scope="shanhe-art-candidate-1"','',1))=='3f72e1702970bfd6fbfbc8b2e7376a51670f65365d5eb2267f9d510bd31b203e'
print('220 verified',sha(base))
