from pathlib import Path
import hashlib,re,sys
here=Path(__file__).resolve().parent
def read(p): return p.read_bytes().decode('utf8').replace('\r\n','\n')
def sha(s): return hashlib.sha256(s.encode()).hexdigest()
html=read(here.parent/'2026-12-19-world-live-fronts-21'/'山河列传.html')
assert sha(html)=='120a200bb0e89764a693d7ec6c31ba5dde68fa3e99fecb2205fc1578a98ef407'
src=here/'source'
old=list(re.finditer(r'(<script>\n)(.*?)(\n</script>)',html,re.S));assert len(old)==20
for i,f in [(18,'game.js'),(16,'history-book.js')]:
 m=old[i];html=html[:m.start(2)]+read(src/f)+html[m.end(2):]
anchor='      <section data-book="cover" class="book-cover-stage">'
markup=read(src/'index.html')
s=markup.index('      <section class="book-start-choice"')
assert html.count(anchor)==1
html=html.replace(anchor,markup[s:markup.index(anchor,s)]+anchor,1)
styles=list(re.finditer(r'^  <style>\n(.*?)\n  </style>',html,re.S|re.M))
assert len(styles)==2
m=styles[1]
css=read(src/'history-book.css')
i=css.index('#history-book .book-start-choice[hidden]')
assert css[i-1]=='\n'
html=html[:m.end(1)]+css[i-1:]+html[m.end(1):]
assert html.count('data-progress-scope="shanhe-art-candidate-1"')==1
if len(sys.argv)>1:
 ref=read(Path(sys.argv[1]));plain=html.replace(' data-progress-scope="shanhe-art-candidate-1"','',1)
 if plain!=ref:
  i=next((i for i,(a,b) in enumerate(zip(plain,ref)) if a!=b),min(len(plain),len(ref)))
  raise AssertionError((sha(plain),sha(ref),plain[i-35:i+55],ref[i-35:i+55]))
(here/'山河列传.html').write_bytes(html.encode())
print(sha(html))
