"""Guard separately approved Younghoon corrections without recompiling archives."""
import json
from pathlib import Path
R=Path(__file__).resolve().parents[1]
fixes=json.loads((R/'stories/younghoon-approved-continuity-fixes.json').read_text())['replacements']
for fix in fixes:
 data=json.loads((R/fix['file']).read_text())
 target=[d for d in data if d['day']==fix['day']] if isinstance(data,list) else data
 text=json.dumps(target,ensure_ascii=False)
 without_approved=text.replace(json.dumps(fix['after'],ensure_ascii=False)[1:-1], '') if fix['after'] else text
 assert json.dumps(fix['before'],ensure_ascii=False)[1:-1] not in without_approved,('stale Younghoon correction',fix)
 if fix['after']:
  assert json.dumps(fix['after'],ensure_ascii=False)[1:-1] in text,('missing Younghoon correction',fix)
print(f'Younghoon: {len(fixes)} approved continuity corrections verified; optional author-decision items unchanged')
