"""5.0.0 자동 진행 기록을 대조한다. python3 analysis.py runs.ndjson 출력폴더"""
import json,sys,csv,re,math
from pathlib import Path
from collections import Counter,defaultdict
from statistics import mean,median
from itertools import combinations
root=Path(sys.argv[2])
root.mkdir(parents=True,exist_ok=True)
rows=[]
for l in open(sys.argv[1]):
    try: rows.append(json.loads(l))
    except ValueError: raise ValueError('읽을 수 없는 진행 기록')
difs=['넉넉한 집','맞벌이 집','빠듯한 집']
pol={'study':'공부 먼저','balance':'골고루','like':'아이 말대로','easy':'쉬엄쉬엄','save':'아껴 쓰기','heart':'그때그때'}
def save(n,obj):
    (root/n).write_text(json.dumps(obj,ensure_ascii=False,indent=1)+'\n')
def csvfile(n,fields,data):
    with (root/n).open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f);w.writerow(fields);w.writerows(data)
counts=Counter(r['i'] for r in rows)
s=[r for r in rows if counts[r['i']]==18]
if root.name=='verification': assert len(s)==len(rows)==432
assert len(s)>0 and len(s)==len(set((r['seed'],r['diff'],r['key']) for r in s))
for r in s:
    m=r['monthly']
    assert r['turn'] in (119,131) and len(m)==r['turn']-23
    assert r['key'] in pol and r['diff'] in range(3)
    assert (r['route']=='대학')==(r['college'] is not None) and sum(r['stops'].values())==sum(t['stops']for t in m)
    assert r['college'] is None or r['college']>=0
    r['preset']=difs[r['diff']]; r['way']=pol[r['key']]
    r['retake']=int(r['turn']>119)
    r['univ']=int(r['route']=='대학')
    r['med']=int('의예과' in r['title'].split())
    r['pharm']=int('약학과' in r['title'].split())
    r['debtFlag']=int(r['debt']>0)
    r['inRed']=sum(t['cash']<0 for t in m[:96])
    r['longRed']=int(r['inRed']>15)
    r['everRed']=int(r['inRed']>0)
    r['adN']=len(r['ad'])
    r['ad1']=int(2 in r['ad'])
    r['ad2']=int(3 in r['ad'])
    r['slot0']=int(not r['ad'])
    r['medKey']=r['title'].split(' ')[-2] if ' ' in r['title'] else r['title']
    r['stopped']=sum(r['stops'].values());r['stopped96']=sum(t['stops'] for t in m[:96])
    r['first3']=sum(t['stops'] for t in m[:3])
    r['first24']=sum(t['stops'] for t in m[:24])
    r['maxN']=max(t['stops'] for t in m[:96])
    r['highN']=sum(t['stops']>=5 for t in m[:96])
    r['minTrust']=min(t['trust'] for t in m[:96])
    r['maxStress']=max(t['stress'] for t in m[:96])
    r['stressed']=sum(t['stress']>=70 for t in m[:96])
    r['red6']=next((t['turn'] for t in m[:96] if t['cash']<0),-1)
    r['storyN']=len(r['stories'])
    r['crisis']=sum(t[2]for t in r['stories'])
    r['storyPass']=sum(t[3]for t in r['stories'])
    r['storySet']={t[1] for t in r['stories'] if t[0]<=119}
    r['uniqueN']=len(r['storySet'])
    r['storyReplay']=sum(t[0]<=119 for t in r['stories'])-r['uniqueN']
    r['firstSet']={t[1] for t in r['stories'] if t[0]<27}
    r['first24Set']={t[1] for t in r['stories'] if t[0]<48}
    for k,v in r['metrics'].items():r['end_'+k]=v
    r['gap']=abs(r['trust']-r['end_self'])
    r['stressGap']=abs(r['stress']-r['end_stress'])
    r['gap10']=int(r['gap']>=10)
    r['stressGap20']=int(r['stressGap']>=20)
    r['self70']=int(r['end_self']>=70)
    r['annoy']=int(r['maxStress']>=85)
    r['turned']=int(r['tie']=='twohomes')
    r['adopted']=r['style'].get(r['key'],0) if r['key']!='heart' else None
    r['seasons']=sum(r['style'].values())
    r['momName']='엄마' if r['mom'] else '아빠';r['girlName']='딸' if r['girl'] else '아들'
def fq(a,key,limit=10):return dict(Counter(r[key] for r in a).most_common(limit))
def step(arr,n):
    v=sorted(arr)
    return v[max(0,math.ceil(n*len(v))-1)]
def r2(k):return round(k,2)
def agg(a):
    v={'n':len(a)}
    for k in 'grade trust stress spouse end_self end_stress end_partner end_bond end_steady end_spirit end_tired gap stressGap debt lessons inRed cash adN stopped stopped96 first3 first24 highN maxN minTrust maxStress stressed storyN crisis storyPass uniqueN storyReplay bytes offers seasons'.split():
        d=[r[k]for r in a]
        v[k]=r2(mean(d))
        if k in {'debt','grade','cash','lessons','inRed','adN','first24','maxN','stressGap','bytes','stopped','first3'}:
            v[k+'_middle']=median(d)
            v[k+'_p10']=step(d,.1);v[k+'_p90']=step(d,.9);v[k+'_max']=max(d)
    for k in 'retake med pharm univ debtFlag everRed longRed gap10 stressGap20 self70 annoy turned apart ad1 ad2 slot0 lover'.split():
        v[k]=sum(bool(r[k]) for r in a)
    v['adSum']=sum(r['adN'] for r in a)
    v['stories']=len(set.union(*(r['storySet']for r in a)))
    v['endings']=len({r['title'] for r in a})
    v['careers']=len({r['head'] for r in a})
    v['ties']=len({r['tie'] for r in a})
    v['allStories']=len({p[1]for r in a for p in r['stories']})
    for k in 'route title head school tie adN'.split():v['top_'+k]=fq(a,k,30 if k=='tie' else 7)
    v['adFreq']=[sum(y in r['ad'] for r in a) for y in range(2,9)]
    return v
def numrows(d=None,k=None):return [r for r in s if (d is None or r['diff']==d) and (k is None or r['key']==k)]
overview={'all':agg(s)}
for d,name in enumerate(difs):overview[name]=agg(numrows(d))
for k,name in pol.items():
    overview[k]=agg(numrows(None,k))
    for d in range(3):overview[str(d)+k]=agg(numrows(d,k))
for k in ('med','pharm'):
    if any(r[k] for r in s):overview[k]=agg([r for r in s if r[k]])
save('overview.json',overview)
fields='i seed preset way momName girlName route title head school tie apart retake med pharm offers grade trust end_self end_partner spouse end_bond stress end_stress end_spirit end_steady end_tired cash debt lessons inRed adN ad1 ad2 stopped first3 first24 stopped96 highN maxN storyN uniqueN storyPass crisis bytes'.split()
names='번호 시드 형편 진행 부모 자녀 경로 결말표제 장래 고교 관계코드 따로거주 재수 의예 약학 종료시보유합격수 평균등급 직전신뢰 결말신뢰 결말배우자신뢰 직전부부 결말부부 직전스트레스 결말스트레스 결말열정 결말성실 결말피로 현금만원 결말채무만원 누적학비만원 음수잔액월96 광고기회상한 초5기회 초6기회 비자동통과합 첫3개월 첫24개월 첫96개월 5건이상월96 피크96 사건수 고3까지사건종류 사건자동통과 위기 저장바이트'.split()
assert len(names)==len(fields)
csvfile('cohort.csv',names,[[r[k] for k in fields]for r in s])
fields2='n univ retake med pharm grade end_self end_partner end_stress end_bond debtFlag debt lessons cash_middle everRed longRed inRed stopped96 first3 first24 adN ad1 ad2 slot0 ties endings careers'.split()
csvfile('groups.csv',['표본']+'판수 대학 재수 의예 약학 내신평균 신뢰 배우자신뢰 스트레스 부부 채무판수 채무평균 교육비평균 현금중앙값 음수잔액경험 15개월초과 음수잔액월평균 비자동통과96 첫3개월 첫24개월 광고기회평균 초5기회판수 초6기회판수 기회없는판수 관계수 표제수 장래수'.split(),[[k if k in difs else pol.get(k, difs[int(k[0])]+' '+pol[k[1:]] if k[0].isdigit() else k)]+[g[x] for x in fields2]for k,g in overview.items()])

# 난수와 형편/방식이 같은 짝끼리만 대비한다. 교체 직후에는 이후 난수 사용 순서도 달라질 수 있다.
def paired(label,pairs):
    stats={'pair':label,'n':len(pairs)}
    for k in ['grade','end_self','end_partner','end_bond','end_stress','lessons','inRed','debt','cash','stopped96']:
        dx=[a[k]-b[k] for a,b in pairs]
        stats[k]={'mean':r2(mean(dx)),'med':r2(median(dx)),'lower':sum(v<0 for v in dx),'equal':sum(v==0 for v in dx),'higher':sum(v>0 for v in dx)}
    for k in ['storySet','firstSet','first24Set']:
        j=[len(a[k]&b[k])/max(1,len(a[k]|b[k]))for a,b in pairs]
        stats[k]={'jaccard':round(mean(j),4),'same':sum(v==1 for v in j),'novel':r2(mean(len(a[k]-b[k]) for a,b in pairs))}
    for k in ['title','head','tie','route','retake']:
        stats[k+'_same']=sum(a[k]==b[k]for a,b in pairs)
    return stats
families=sorted(set(r['i'] for r in s))
where={(r['i'],r['diff'],r['key']):r for r in s}
comparisons=[]
for a,b in combinations(pol,2):comparisons.append(paired(a+'-'+b,[(where[i,d,a],where[i,d,b])for d in range(3)for i in families]))
for a,b in combinations(range(3),2):comparisons.append(paired(str(a)+'-'+str(b),[(where[i,a,k],where[i,b,k])for k in pol for i in families]))
for mode,pairs in [
    ('方式',[(where[i,d,a],where[i,d,b])for d in range(3)for i in families for a,b in combinations(pol,2)]),
    ('형편',[(where[i,a,k],where[i,b,k])for i in families for k in pol for a,b in combinations(range(3),2)]),
    ('가족',[(where[i,d,k],where[j,d,k])for i,j in combinations(families,2)for d in range(3)for k in pol]),
    ('같은 부모와 자녀 역할',[(where[i,d,k],where[j,d,k])for i,j in combinations(families,2) if i%4==j%4 for d in range(3)for k in pol])
]:
    if pairs: comparisons.append(paired(mode.replace('方式','방식'),pairs))
save('pairs.json',comparisons)
byid=Counter()
first=Counter()
shown=Counter()
bydiff=defaultdict(Counter)
for r in s:
    byid.update(set(t[1]for t in r['stories']))
    first.update(r['firstSet'])
    shown.update(set(t[1]for t in r['stories'] if not t[3]))
    bydiff[r['diff']].update(set(t[1]for t in r['stories']))
csvfile('events.csv',['사건 ID','경험 판수','첫 석 달 경험','자동 통과 제외 경험',*difs],[[k,v,first[k],shown[k],*(bydiff[i][k] for i in range(3))]for k,v in sorted(byid.items(),key=lambda pair:(-pair[1],pair[0]))])
month=[]
for t in range(24,132):
    a=[r['monthly'][t-24] for r in s if r['turn']>=t]
    if not a:continue
    grade=['초3','초4','초5','초6','중1','중2','중3','고1','고2','고3','재수'][t//12]
    month.append([t,grade,(t+2)%12+1,len(a)]+[r2(mean(m[k] for m in a))for k in ('stops','story','week','lines','stress','trust','spouse')]+[sum(m['cash']<0 for m in a),r2(median(m['cash'] for m in a)),sum(m['stops']>=5 for m in a)])
csvfile('months.csv',['월번호','학년','월','판수','자동통과외 평균','이야기 평균','주차진행 평균','진행문구 평균','월초스트레스','월초신뢰','월초부부','월초음수잔액 판수','월초현금 중앙값','5건이상 판수'],month)
print(len(s),'판',len(byid),'종',len(shown),'종 자동 통과 외', '첫 석 달 빈출',first.most_common(5))
print('가장 바쁜 달',sorted(month,key=lambda x:-x[4])[:3])
print('대조',[(v['pair'],v['n'],v['storySet']['jaccard'],v['firstSet']['jaccard'],v['tie_same'])for v in comparisons[-4:]])
