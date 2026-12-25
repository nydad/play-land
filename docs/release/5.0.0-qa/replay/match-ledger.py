"""네 놀이를 제목별로 집계한다. 선택한 가족만 분모에 넣고, 도중에 끝난 가족을 낙오로 세지 않는다."""
import sys,json,csv
from collections import defaultdict,Counter
from pathlib import Path
def read(p):
    return [json.loads(s)for s in Path(p).read_text().splitlines()if s]
households,checks,out=sys.argv[1:4]
rows,detail=read(households),read(checks)
assert len(rows)==len({r['seed']for r in rows})
assert len(detail)==len({d['file']for d in detail})
each={d['file']:d for d in detail}
g=defaultdict(list)
for d in detail:g[d['kind']].append(d)
assert sorted(each)==sorted(ev[-1]for r in rows for ev in r['events'])
def no(v):
    return '가능'if v else '불가'
def status(row):
    result=[]
    for k in ['swim','sprint','vote','trip','thanks','love']:
        rec=[each[file]for turn,week,story,kind,file in row['events'] if kind==k]
        if k=='swim':
            result.extend([rec[0][a] for a in ['turn','nights','power','auto','best','keep','outWith','n']]if rec else ['']*8)
        elif k=='sprint':
            result.extend([rec[0]['turn'],rec[0]['auto'],rec[0]['best']['place'],rec[0]['n']]if rec else ['']*4)
        elif k=='vote':
            result.extend([int(rec[0]['auto']),rec[0]['won'],rec[0]['n']]if rec else ['']*3)
        elif k=='trip':
            result.extend([' / '.join(r['auto']for r in rec),' / '.join(no(r['best'])for r in rec),sum(r['n']for r in rec)]if rec else ['']*3)
        else:result.append(len(rec))
    return [row['seed'],row['diff'],*result]
with open(out,'w',encoding='utf-8-sig')as f:
    w=csv.writer(f,lineterminator='\n')
    header='가족난수 난이도번호 수영시점 수영저녁 수영힘 수영자동등수 수영최고등수 수영유지4회등수 실격입력수 수영조합 달리기시점 달리기자동등수 달리기최고등수 달리기조합 자동당선 이기는공약수 선거조합 여행자동 여행무탈가능 여행조합 고마움판수 첫사랑판수'.split()
    w.writerow(header)
    for row in rows:
        values=status(row)
        assert len(values)==len(header)
        w.writerow(values)
print('가족',len(rows),'난이도',dict(Counter(r['diff']for r in rows)),'저장',len(detail))
for k in ['swim','sprint','vote','trip','thanks','love']:
    a=g[k]
    print(k,len(a),'가족',len({r['seed']for r in a}), '경로',sum(r['n']for r in a)if k not in ['thanks','love']else '별도 측정')
    if k in ('swim','sprint'):
        get=lambda r:r['best']if k=='swim'else r['best']['place']
        print('  최고',dict(Counter(map(get,a))),'자동',dict(Counter(r['auto']for r in a)),'메달 추가 여지',sum(get(r)<=3<r['auto']for r in a))
        if k=='swim':print('  힘',dict(Counter(r['power']for r in a)),'유지 4회 메달',sum(r['keep']<=3 for r in a),'실격 가능한 집',sum(bool(r['outWith'])for r in a))
    if k=='vote':print('  공약',dict(Counter(r['won']for r in a)),'자동당선',sum(r['auto']for r in a))
    if k=='trip':print('  자동',dict(Counter(r['auto']for r in a)),'무탈 가능',sum(bool(r['best'])for r in a),'모두통과',dict(Counter(v['how']for r in a for v in r['manual']if v['keys']=='ppp0p')))
