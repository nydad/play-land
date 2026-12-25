"""버튼을 누른 관찰에만 chosen이 있다. 결과 화면은 관찰에 넣고 누른 횟수에서는 뺀다."""
from pathlib import Path
import csv,json,sys
src=Path(sys.argv[1]);out=Path(sys.argv[2])
v=json.loads(src.read_text());assert len(v)==18
assert len({(a['width'],a['kind'])for a in v})==18
with out.open('w',encoding='utf-8-sig',newline='')as f:
 w=csv.writer(f,lineterminator='\n')
 w.writerow(['판본','너비','높이','놀이','같은집판별용파일','조작 수','관찰 화면 수','경기 마지막 입력 뒤 확인과 이동','너비 초과','저장 대조 실패','40픽셀 미만','스크립트와 통신 오류','실제 단추 순서','결과 그림'])
 for r in v:
  s=r['steps'];a=[k['chosen']for k in s if 'chosen'in k]
  assert r['done'] and s[-1]['result'] and all(not o['result']for o in s[:-1])
  assert 'chosen'not in s[-1] and len(a)==len(s)-1 and all(a)
  assert not r['stuck'] and not r['errors'] and not r['over']
  d=''
  if r['kind']=='swim':
   idx=[i for i,t in enumerate(a) if t.startswith(('수건을','천장을'))]
   assert len(idx)==4
   d=len(a)-1-idx[-1]
   assert '기록 확인 중'in s[idx[-1]+1]['text']
  elif r['kind']=='sprint':
   idx=[i for i,t in enumerate(a) if '소리치지 않고' in t]
   assert len(idx)==1
   d=len(a)-1-idx[-1]
  w.writerow([sys.argv[3],r['width'],r['height'],r['kind'],r['file'],len(a),len(s),d,r['over'],len(r['stuck']),r['short'],len(r['errors']),' → '.join(a),s[-1].get('scene',{}).get('place')])
  if r['width']==360:print(r['kind'],len(a),len(s),d)
