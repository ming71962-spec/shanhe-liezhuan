from pathlib import Path
import re, hashlib, sys
here=Path(__file__).resolve().parent
base=here.parent/'2026-12-18-world-combat-16'/'山河列传.html'
dest=here/'山河列传.html'
def read(path):
    return path.read_bytes().decode('utf-8').replace('\r\n','\n')
html=read(base)
assert hashlib.sha256(html.encode()).hexdigest()=='4c1b7cd0e530672c6ecc94c9ce3e65bcc64eccf14e2fd9275c080068e38a258d'
pattern=re.compile(r'(<script>\n)(.*?)(\n</script>)',re.S)
i=-1
def replace(m):
    global i
    i+=1
    names={15:('world-observation.js','sandbox-view.js'),18:('game.js',)}
    if i not in names:
        return m[0]
    content='\n'.join(read(here/'source'/name) for name in names[i])
    if i==15:
        asset=re.search(r"const wonderSpriteUrl='(data:image/webp;base64,[^']+)';",m[2])
        assert asset and content.count("'assets/golden-tree.webp'")==1
        content=content.replace("'assets/golden-tree.webp'","'"+asset[1]+"'")
    return m[1]+content+m[3]
built=pattern.sub(replace,html)
assert i==19
assert built.count('data-progress-scope="shanhe-art-candidate-1"')==1
if len(sys.argv)>1:
    standalone=read(Path(sys.argv[1]))
    assert built.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)==standalone,'preview differed from the tested standalone'
dest.write_bytes(built.encode('utf-8'))
