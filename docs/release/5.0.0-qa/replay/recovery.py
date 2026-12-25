"""한정 카드와 자녀가 고정한 칸은 엔진이 결정한다. 최초 일반 시간표 변경 종료 시점을 비교한다."""
from pathlib import Path
import csv,sys,statistics as st,json,collections as c,math
folder=Path(sys.argv[1])
production='--partial' not in sys.argv
raw=Path(sys.argv[2]) if len(sys.argv)>2 and sys.argv[2]!='--partial' else Path('sim')
folder.mkdir(exist_ok=True,parents=True)
def load(k):
    return [json.loads(x)for x in (raw/(k+'.ndjson')).read_text().splitlines()if x.strip() and x.strip().endswith('}')]
blocks=c.defaultdict(dict)
for a in load('recover'):
    k=(a['i'],a['diff'])
    assert a['drop']not in blocks[k]
    blocks[k][a['drop']]=a
prev={(a['i'],a['diff']):a for a in load('runs') if a['key']=='balance'}
tags={0:'처음부터 골고루',48:'중1부터 골고루',84:'고1부터 골고루',108:'고3부터 골고루',120:'고3까지 과밀'}
full={k:v for k,v in blocks.items() if set(v)==set(tags)}
if production:assert len(full)==len(blocks)==72
D=['넉넉한 집','맞벌이 집','빠듯한 집']
data=[]
j=0
for k,block in full.items():
    ctrl=block[0]; old=prev[k]
    changed=any(ctrl[t]!=old[t] for t in ['seed','grade','lessons','title','route','turn','cash','debt','tie'])or any(ctrl[t]!=v for t,v in old['metrics'].items())
    if changed:j+=1
    for code in tags:
        item=block[code]
        assert all(24<=t<120 for t,_,_ in item['season'])
        assert item['seed']==ctrl['seed']
        if code>0:
            z=block[120]
            assert [i for i in item['season']if i[0]<code]==[i for i in z['season'] if i[0]<code]
            assert [i for i in item['monthly']if i[0]<=code]==[i for i in z['monthly'] if i[0]<=code]
        item['per']=item['howMany']/len(item['season'])
        item['debtFlag']=int(item['debt']>0)
        item['negative']=int(item['red']>0)
        item['four']=int(item['route']=='대학')
        item['burn']=int('h-burnout'in item['events'])
        item['repeat']=int(item['turn']>=120)
        item['n']=len(item['season'])
        item['money11']=next(x[1]for x in item['monthly'] if x[0]==116)
        item['stress11']=next(x[2]for x in item['monthly'] if x[0]==116)
        item['trust11']=next(x[3]for x in item['monthly'] if x[0]==116)
        data.append([item['seed'],D[item['diff']],tags[code],int(changed),*[round(item[t],3)if type(item[t])==float else item[t]for t in 'n reg per worry red burn money11 stress11 trust11 grade self stress bond spirit tired lessons debt cash repeat route title tie'.split()]])
def write(name,head,rows):
    with (folder/(name+'.csv')).open('w',newline='',encoding='utf-8-sig')as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(head)
        for row in rows:
            assert len(row)==len(head)
            w.writerow(row)
write('recovery','시드 형편 시간표조정시점 원본대조군과결말다름 계절횟수 칠일요청횟수 실제계절당평균수업칸 스트레스70이상월96 월초통장음수월96 소진사건 고3수능달현금 고3수능달스트레스 고3수능달신뢰 등급 결말신뢰 결말스트레스 결말부부 결말열정 결말피로 학비만원 채무만원 현금만원 재수 최종경로 결말 관계코드'.split(),data)
def group(rows):
    total=['burn','negative','debtFlag','repeat','four']
    agg={m:round(st.mean(z[m]for z in rows),2) for m in 'reg per worry red grade self stress bond spirit tired lessons debt cash stress11 trust11 money11'.split()}
    agg.update((m,sum(z[m]for z in rows))for m in total)
    return dict(n=len(rows),**agg)
res={'controlChanged':j,'n':len(full),'full':{},'each':[],'tag':tags}
for code in tags:
    aa=[v[code]for v in full.values()]
    res['full'][code]=group(aa)
    for i,d in enumerate(D):
        subset=[x for x in aa if x['diff']==i]
        if subset:res['each'].append({'diff':i,'drop':code,**group(subset)})
def compare(a,b,t):
    ds=[v[a][t]-v[b][t]for v in full.values()]
    return {'up':sum(x>0 for x in ds),'down':sum(x<0 for x in ds),'same':sum(x==0 for x in ds),'avg':round(st.mean(ds),2)}
res['delta']={f'{a}/{b}':{k:compare(a,b,k)for k in ['lessons','grade','worry','stress','debt','bond','red','self','tired','stress11','trust11']}for a,b in [(120,0),(48,120),(84,120),(108,120),(48,0),(84,0),(108,0)]}
(folder/'recovery.json').write_text(json.dumps(res,indent=1,ensure_ascii=False)+'\n')
if production:assert j==0
print('완료한 쌍',len(full),'원본과 다른 대조군',j)
for key,v in res['full'].items():print(tags[key],*[f'{m}={v[m]}'for m in ['grade','self','stress','stress11','lessons','burn','debtFlag','red','repeat','four']])
