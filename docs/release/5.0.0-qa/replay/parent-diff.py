"""거실 전신 표시의 적용 범위를 비교한다. python3 parent-diff.py 전.json 후.json 34장면/status.json 결과경로"""
from pathlib import Path
import csv,sys,json,collections
a,b,scenes=[json.loads(Path(n).read_text())for n in sys.argv[1:4]]
out=Path(sys.argv[4])
out.mkdir(exist_ok=True,parents=True)
assert len(a)==len(b)==5040
rows=[]
for x,y in zip(a,b):
    assert x[:10]+x[11:]==y[:10]+y[11:]
    if x[10]==y[10]:continue
    assert x[0]in [9,10]and x[3]==x[7]=='living' and x[9]=='mini-parents2'
    assert x[10]=='' and y[10]==('go' if x[5]=='walk'else 'low')and not x[13]
    rows.append([('고3'if x[0]==9 else'재수'),'딸'if x[1]else'아들','엄마'if x[2]else'아빠',*x[3:7],x[9],'상반신',y[10]])
assert len(rows)==30 and collections.Counter(r[5]for r in rows)==dict(phone=10,sleep=10,walk=10)
def write(name,cols,data):
    with (out/(name+'.csv')).open('w',encoding='utf-8-sig',newline='')as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(cols.split())
        for row in data:
            assert len(row)==len(cols.split())
            w.writerow(row)
write('parents-30','시기 아이 나 요청장소 시간 동작 인물 시트 변경전 변경후',rows)
assert not scenes['issues']and len(scenes['stats'])==34
detail=[]
for x in scenes['stats']:
    c=x['check']
    assert not x['overflow']
    detail.append([x['code'],c['place'],c['act'],c['small']or'상반신',c['face']or'',c['worry']or'',int(x['overflow']),
                 ' / '.join(str(t['sheet'])+' '+str(t['row']+t['cell'])for t in x['trace'])])
write('parents-34','화면 장소 동작 최종표현 표정 걱정표정 가로넘침 그린그림과칸',detail)
print('조합',len(a),'변경',len(rows),'유지',len(a)-len(rows),'실기판형장면',len(detail))
