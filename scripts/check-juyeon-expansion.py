"""Check manuscript coverage, immutable route boundaries and single-path text size."""
import hashlib, json, re, subprocess
from pathlib import Path
R=Path(__file__).resolve().parents[1]
base=json.loads((R/'stories/juyeon.json').read_text());expanded=json.loads((R/'stories/juyeon-expanded.json').read_text());ends=json.loads((R/'stories/juyeon-endings.json').read_text())
manifest=json.loads((R/'stories/juyeon-expanded-source-manifest.json').read_text())
refs={}
for d in expanded:
 for b in d['beats']:
  items=b.get('lines',[])+[l for o in b.get('options',[]) for l in [o]+o['lines']]
  for l in items:
   s=l.get('source',{});key=(s.get('file'),s.get('line'));refs[key]=refs.get(key,0)+1
expected=0
for entry in manifest:
 raw=(R/entry['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==entry['sha256']
 active=False
 for n,row in enumerate(raw.decode().splitlines(),1):
  s=row.strip()
  if s.startswith('## Day ') or s.startswith('### '):active=True;continue
  if s.startswith('## '):active=False
  if not active or not s or s=='汇合：' or s.startswith(('插入原版','保留上午','接回','不读取','不增加')):continue
  assert refs.get((Path(entry['file']).name,n))==1,(entry['file'],n,s)
  expected+=1

def count(text):return len(re.sub(r'\s','',text.replace('{{playerName}}','栀子')))
def sizes(stories,kind,branch,mail=True,chinese=False):
 measure=(lambda text:len(re.findall(r"[\u3400-\u9fff]",text.replace("{{playerName}}","栀子")))) if chinese else count
 total=0
 for day in stories+[ends[kind]]:
  for b in day['beats']:
   if b['channel']=='mail' and not mail and day['day']!=17:continue
   if b['kind']=='lines':total+=sum(measure(l['body']) for l in b['lines'])
   elif b['kind']=='choice':
    o=b['options'][branch];total+=measure(o['body'])+sum(measure(l['body']) for l in o['lines'])
 return total
stats={kind:{mode:{'before':sizes(base,kind,branch,mail),'after':sizes(expanded,kind,branch,mail)} for mode,branch,mail in [('all-A-with-mail',0,True),('all-B-with-mail',1,True),('all-B-no-mail',1,False)]} for kind in ends}
protected=['stories/juyeon-endings.json','stories/juyeon.json']
changed=subprocess.check_output(['git','diff','--name-only','e64efe3666266cc9535dd058f904636774db8b0a','--']+protected,cwd=R,text=True).strip();assert not changed,changed
report={'sourceLinesCoveredOnce':expected,'newChoices':15,'newScenes':16,'expandedDays':[2,7,11,13,16,19,21,22,24,25,27,29],'singlePathCharacters':stats,'singlePathChineseCharacters':{mode:{'before':sizes(base,'together',branch,mail,True),'after':sizes(expanded,'together',branch,mail,True)} for mode,branch,mail in [('all-A-with-mail',0,True),('all-B-with-mail',1,True),('all-B-no-mail',1,False)]},'day31SHA256':hashlib.sha256((R/'stories/juyeon-endings.json').read_bytes()).hexdigest()}
print(json.dumps(report,ensure_ascii=False,indent=2))
