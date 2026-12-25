# 동일한 고3 9월 상황에서 바꾼 원서 묶음과 원본 자동 진행의 결말을 대조한다.
import json,sys,csv
from pathlib import Path
from collections import Counter
from statistics import mean
root=Path(sys.argv[1])
get=lambda f:[json.loads(l)for l in open(f)]
runs={(r['i'],r['diff'],r['key']):r for r in get('sim/runs.ndjson')}
data=get('sim/app-test.ndjson')+get('sim/app-rest.ndjson')
if len(sys.argv)>2:assert len(data)==72
assert len(set((r['i'],r['diff'])for r in data))==len(data)
missing=[r for r in data if 'skip'in r]
print(len(data),'고3 수시 미도달',len(missing))
names={'auto':'기존 자동','close':'적정 우선','bold':'소신 우선','safe':'안정 우선'}
records=[r for r in data if 'skip'not in r]
result={}
csvrows=[]
def pick(r,k):return next(z for z in r['choices'] if z['mode']==k)
for m,name in names.items():
    allrows=[pick(r,m) for r in records]
    controls=[pick(r,'auto') for r in records]
    if m=='auto':
        for r,z in zip(records,allrows):
            k=(r['i'],r['diff'],r['key'])
            if k not in runs and len(sys.argv)==2:continue
            g=runs[k]
            assert g['title']==z['title'] and g['head']==z['headline'] and g['tie']==z['tie'] and g['route']==z['route'] and (g['turn']>119)==z['retake'],(k,g['title'],z['title'])
    for r,z in zip(records,allrows):
        assert len(z['ids'])<=6 and len(z['levels'])==len(z['ids'])
        csvrows.append([r['i'],r['seed'],r['diff'],r['key'],round(r['grade'],2),round(r['info'],1),name,len(z['ids']),'/'.join(map(str,z['ids'])),'/'.join(map(str,z['levels'])),int(z['regular']),int(z['retake']),z['got'],z['route'],z['title'],z['headline'],z['tie']])
    result[m]={
      'n':len(allrows),'skip':len(missing),
      'changedLength':sum(len(x['ids'])!=len(y['ids'])for x,y in zip(controls,allrows)),
      'letterN':sum(len(x['ids'])for x in allrows),
      'groups':[sum(z['levels'].count(q) for z in allrows) for q in range(4)],
      'regular':sum(z['regular'] for z in allrows),'retake':sum(z['retake']for z in allrows),
      'route':Counter(z['route']for z in allrows),
      'differentTitle':sum(x['title']!=y['title']for x,y in zip(controls,allrows)),
      'differentHead':sum(x['headline']!=y['headline']for x,y in zip(controls,allrows)),
      'differentTie':sum(x['tie']!=y['tie']for x,y in zip(controls,allrows)),
      'withSafe':sum(3 in z['levels'] for z in allrows),'info0':sum(r['info']<25 for r in records),
    }
    print(name,*[result[m][f] for f in ['n','changedLength','groups','regular','retake','route','differentTitle','differentTie']])
(root/'envelopes.json').write_text(json.dumps(result,ensure_ascii=False,indent=1))
with (root/'envelopes.csv').open('w',newline='',encoding='utf-8-sig')as f:
    w=csv.writer(f);w.writerow('번호 시드 형편 방식 등급 정보 수시묶음 원서수 학과순서 내부단계순서 고3정시 재수 첫등록월번호 최종경로 결말표제 장래 관계'.split());w.writerows(csvrows)
print('정책 배정',Counter(r['key']for r in data))
