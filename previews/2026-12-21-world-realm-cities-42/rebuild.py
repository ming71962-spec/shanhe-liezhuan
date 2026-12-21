from pathlib import Path
import hashlib,re,sys
p=Path(__file__).resolve().parent
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
def read(f):return Path(f).read_bytes().decode('utf8').replace('\r\n','\n')
h=read(p.parent/'2026-12-21-world-live-worksites-41'/'山河列传.html')
assert sha(h)=='0774ab9478a9625b73d41220e8fa66694a264b58efcde360c1830a897f158183'
blocks=list(re.finditer(r'<script>\n([\s\S]*?)\n</script>',h));assert len(blocks)==20
names=['game.js', 'kingdom.js']
def src(n):return read(p/'source'/n)
replace={i:src(n) for n,i in [('world.js',2),('world-conflict.js',8),('kingdom.js',12),('game.js',18)] if n in names}
if 'sandbox-view.js' in names or 'world-observation.js' in names:
 old=blocks[15][1];split=old.index('(function(root){',1);obs=old[:split] if 'world-observation.js' not in names else src('world-observation.js')+'\n'
 sprite=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",old)[1]
 view=old[split:] if 'sandbox-view.js' not in names else src('sandbox-view.js').replace("'assets/golden-tree.webp'","'"+sprite+"'",1)
 replace[15]=obs+view
for i,s in sorted(replace.items(),reverse=True):
 b=blocks[i];h=h[:b.start(1)]+s+h[b.end(1):]
local=h.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
assert sha(local)=='76cfb96c78a08c7bac152112fa0680ec29757e942038d0324a4801f296bd44cf'
assert sha(h)=='6218b9bfbad2065b48e4d7250cc7f64f6c58548335bc571411a93dd9797bf898'
if len(sys.argv)>1:assert local==read(sys.argv[1])
(p/'山河列传.html').write_bytes(h.encode())
print(sha(h))
