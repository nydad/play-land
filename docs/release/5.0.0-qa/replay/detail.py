from pathlib import Path
import sys,json,statistics as st,csv,collections as co
root=Path(sys.argv[1])
authoritative=root.name=='verification'
def load(k):
 a=[]
 for l in Path('sim/'+k+'.ndjson').read_text().splitlines():
    try:a.append(json.loads(l))
    except ValueError:
        if authoritative:raise
 return a
def save(n,o):(root/(n+'.json')).write_text(json.dumps(o,ensure_ascii=False,indent=1)+'\n')
def sheet(k,rows):
 with open(root/(k+'.csv'),'w',encoding='utf-8-sig',newline='')as f:csv.writer(f).writerows(rows)
relay=load('relay')
if authoritative:assert len(relay)==24
out=[]
run=[['시드','시작형편','방식','회차','이름','윗세대또는첫째','이번형편','초기통장','월지원금(초기)','둘째전용','다음세대전용','전용첫달(月번호)','전용첫해','전용중자동통과외','8년사건종류','첫판과공통종류','첫판과유사도','직전과유사도','등록','장래','관계','저장크기']]
mutual=lambda a,b:len(a&b)/len(a|b)
for g in range(3):
 years=[];first=[];stop=[];new=[];sizes=[];sim=[];orig=[];seen=set();uniq=[];a1=0;tuition=[]
 for trial in relay:
    s=trial['steps'][g]
    ids=[{id for t,id,p in q['choices']if t<=119}for q in trial['steps']]
    relevant=[(t,id,p) for t,id,p in s['choices'] if id.startswith(('y-','n-'))]
    assert (not relevant)==(g==0)
    n1=sum(t<36 for t,id,p in relevant);years.append(n1)
    a1+=int(any(t==24 for t,id,p in relevant))
    t0=min([t for t,id,p in relevant],default=None)
    if t0 is not None:first.append(t0)
    N=sum(not p for t,id,p in relevant);stop.append(N)
    new.append(len(relevant));seen.update(id for t,id,p in relevant)
    sizes.append(s['bytes']);uniq.append(len(ids[g]))
    orig.append(mutual(ids[g],ids[0]))
    sim.append(mutual(ids[g],ids[max(0,g-1)]))
    tuition.append(s['upkeep'])
    run.append([trial['seed'],trial['diff'],trial['key'],g+1,s['name'],s.get('elder',''),s['diff'],s['start'],s['upkeep'],s['n'],s['y'],t0,n1,N,len(ids[g]),len(ids[g]&ids[0]),round(orig[-1],5),round(sim[-1],5),s['title'],s['head'],s['tie'],s['bytes']])
 if relay:out.append(dict(n=len(relay),credit=round(st.mean(tuition),2),special=round(st.mean(new),2),special1=round(st.mean(years),2),stop=round(st.mean(stop),2),act1=a1,first=co.Counter(first),unique=round(st.mean(uniq),2),all=len(seen),vs1=round(st.mean(orig),4),similar=round(st.mean(sim),4),maxsave=max(sizes)))
print('이어가기',len(relay),[(v['special'],v['act1'])for v in out]);save('relay',out);sheet('relay',run)
stock=load('app-test')+load('app-rest')
apps=load('calibration')
if authoritative:assert len(apps)==len(stock)==72
compare={(r['i'],r['diff']):r for r in stock}
data=[['시드','형편','진행','수시묶음','원서순서','대학','전형','학과번호','내부단계','내부이름','화면단계','최초결과','강조표시','상담정보','직전기준','올해계산','최초합격','예비여부','충원예정','최초또는충원예정']]
names={'auto':'기존 자동','close':'적정 우선','bold':'소신 우선','safe':'안정 우선'}
missing=0
for t in apps:
 base=compare[t['i'],t['diff']]
 for j,br in enumerate(t['choices']):
    orig=base['choices'][j]
    assert {k:v for k,v in br.items()if k!='actual'}==orig
    if br['actual'] is None:
        missing+=1;continue
    for i,(level,a)in enumerate(zip(br['levels'],br['actual'])):
        assert a['id']==br['ids'][i] and not(a['win']and a['call'])
        data.append([t['seed'],t['diff'],t['key'],names[br['mode']],i+1,a['school'],a['kind'],a['id'],level,['무리','소신','적정','안정'][level],a['label'],a['result'],a['shown'],a['know'],a['was'],a['now'],int(a['win']),int(a['wait']),int(a['call']),int(a['call']or a['win'])])
sheet('calibration',data)
summary={'n':len(apps),'missing':missing,'letters':len(data)-1,'replayed':len(apps)*4}
for k,m in [('*','전부'),*names.items()]:
 rows=[r for r in data[1:]if k=='*'or r[3]==m]
 stats=[]
 for i in range(4):
    a=[r for r in rows if r[10]==['무리','소신','적정','안정'][i]]
    stats.append(dict(count=len(a),win=sum(r[-4]for r in a),wait=sum(r[-3]for r in a),call=sum(r[-2]for r in a),total=sum(r[-1]for r in a),low=sum(r[12]=='최저 모자람' for r in a),changed=sum(r[10]!=r[9] for r in a),reason=co.Counter(r[11]for r in a if not r[-3] and not r[-4])))
 summary[k]=stats
summary['shownNew']=sum(r[10]!=r[9] for r in data[1:]);summary['floor']=sum(r[12]=='최저 모자람' for r in data[1:]);print('원서',len(apps),missing,len(data)-1,[(q['count'],q['win'],q['total'])for q in summary['*']]);save('calibration',summary)
