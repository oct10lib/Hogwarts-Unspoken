"""Source-addressed additions; never rewrite the original Juyeon data or Day 31."""
import copy, hashlib, json, re, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/'stories/juyeon-expanded-source-manifest.json'
OPTION=re.compile(r'^([AB])｜「(.*)」\s*\+(\d+)$')
SPEECH=re.compile(r'^([^：「」]{1,40})：「(.*)」$')

def parse_section(section):
 out=[];pending=[];choice=None;branch=None
 def flush():
  if pending:
   if choice is not None:choice['options'][branch]['lines'].extend(pending)
   else:out.append({'kind':'lines','lines':pending.copy()})
   pending.clear()
 def finish():
  nonlocal choice,branch
  flush()
  if choice is not None:
   assert len(choice['options'])==2
   out.append(choice);choice=None;branch=None
 for n,s in section['rows']:
  if not s or s.startswith(('插入原版','保留上午','接回','不读取','不增加')):continue
  ref={'file':section['file'],'line':n}
  if s=='汇合：':finish();continue
  match=OPTION.fullmatch(s)
  if match:
   if match[1]=='A':finish();choice={'kind':'choice','options':[]}
   else:flush();assert choice is not None
   branch=len(choice['options']);choice['options'].append({'body':match[2],'affinity':int(match[3]),'source':ref,'lines':[]});continue
  fixed=re.fullmatch(r'固定回复[①②③④⑤⑥⑦⑧⑨⑩\d]+｜「(.*)」',s)
  speech=SPEECH.fullmatch(s)
  pending.append(dict(speaker='你',body=fixed[1],source=ref) if fixed else dict(speaker=speech[1],body=speech[2],source=ref) if speech else dict(body=s,source=ref))
 finish()
 for i,b in enumerate(out):
  b.update({k:section[k] for k in ['time','place','channel']})
  b['id']=f'juyeon-x:{section["day"]}:{section["time"]}:{i}'
 return out

def sections():
 result={};section=None
 for entry in json.loads(MANIFEST.read_text()):
  path=ROOT/entry['file'];raw=path.read_bytes()
  assert hashlib.sha256(raw).hexdigest()==entry['sha256'],('approved source changed',path)
  day=None;section=None
  for n,rawline in enumerate(raw.decode().splitlines(),1):
   s=rawline.strip()
   head=re.fullmatch(r'## Day (\d+)｜(\d\d:\d\d) (.+)',s)
   sub=re.fullmatch(r'### (\d\d:\d\d) (.+)',s)
   if head or sub:
    if head:day=int(head[1]);time,place=head[2],head[3]
    else:time,place=sub.groups()
    key=(day,time);assert key not in result
    section={'day':day,'time':time,'place':place,'channel':'scene','file':path.name,'rows':[]};result[key]=section
    continue
   if s.startswith('## '):section=None
   if section is not None:section['rows'].append((n,s))
 for section in result.values():section['beats']=parse_section(section)
 return result

def compile_route():
 base=json.loads((ROOT/'stories/juyeon.json').read_text());extra=sections();used=set();out=[]
 # Insertion coordinates refer only to immutable original beats; all legacy keys survive.
 anchors={(2,8):(2,'18:00'),(7,6):(7,'16:10'),(11,8):(11,'17:10'),(13,8):(13,'15:40'),(16,5):(16,'17:10'),(19,3):(19,'10:35'),(19,10):(19,'12:20'),(21,9):(21,'16:45'),(22,6):(22,'14:00'),(24,9):(24,'19:45'),(24,12):(24,'21:15'),(25,6):(25,'10:30'),(25,13):(25,'17:00'),(27,9):(27,'16:00'),(29,6):(29,'15:30')}
 for original in base:
  d=original['day'];day=copy.deepcopy(original)
  if not any(k[0]==d for k in anchors):out.append(day);continue
  beats=[];latest='00:00'
  for i,old in enumerate(day['beats']):
   key=anchors.get((d,i))
   if key:
    keys=[key]+([(27,'17:10')] if key==(27,'16:00') else [])
    for k in keys:
     used.add(k);beats.extend(copy.deepcopy(extra[k]['beats']));latest=k[1]
   b=copy.deepcopy(old);b['legacyBeat']=i;b['id']=f'juyeon-base:{d}:{i}'
   # A same-scene continuation cannot return to the earlier clock after an insertion.
   if b['channel']=='scene' and b['time']<latest:b['time']=latest
   else:latest=b['time']
   if (d,i)==(19,10):b['place']='回城堡的小路'
   if (d,i)==(24,12):b['place']='霍格沃茨·礼堂'
   if d==29 and b['channel']=='scene':b['place']='四楼陈列室外的回廊' if b['time']>='15:45' else '霍格沃茨·旧奖品陈列室'
   beats.append(b)
  day['beats']=beats;out.append(day)
 assert used==set(extra),(used^set(extra))
 for replacement in json.loads((ROOT/'stories/juyeon-expanded-approved-adaptations.json').read_text())['replacements']:
  matches=[]
  for beat in out[replacement['day']-1]['beats']:
   if replacement.get('channel') and beat['channel']!=replacement['channel']:continue
   lines=beat.get('lines',[])+[line for option in beat.get('options',[]) for line in option['lines']]
   matches.extend(line for line in lines if line['body']==replacement['from'])
  assert len(matches)==1,('ambiguous approved correction',replacement,len(matches))
  matches[0]['body']=replacement['to']
 return out

if __name__=='__main__':
 data=compile_route();path=ROOT/'stories/juyeon-expanded.json';text=json.dumps(data,ensure_ascii=False,indent=2)+'\n'
 if '--check' in sys.argv:assert path.exists() and path.read_text()==text,'Juyeon expansion stale; run compiler'
 else:path.write_text(text)
 print('Juyeon expansion: 12 days, 16 source-addressed scenes; 17 other pre-finale days and all Day 31 endings untouched; Day 28 approved mail-only correction')
