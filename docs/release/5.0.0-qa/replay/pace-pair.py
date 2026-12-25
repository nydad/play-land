"""python3 pace-pair.py before.ndjson after.ndjson out_dir
같은 seed, 형편, 방침, 자녀, 부모를 맞춘 자동 진행 대조. 화면 클릭 추산에는 쓰지 않는다."""
import sys,json,csv,statistics as S
from pathlib import Path
from collections import Counter
def load(x):
 rows=[json.loads(t)for t in open(x)if t.endswith('\n')]
 m={(r['seed'],r['diff'],r['key'],r['mom'],r['girl']):r for r in rows}
 assert len(rows)==len(m)
 return m
a,b=[load(p)for p in sys.argv[1:3]]
same=sorted(set(a)&set(b))
out=Path(sys.argv[3])
out.mkdir(parents=True,exist_ok=True)
print('대조 가능',len(same),'/',len(a),len(b))
stages=[(24,48,'초5·6'),(48,84,'중학교'),(84,108,'고1·2'),(108,120,'고3'),(120,132,'재수월평균')]
def items(x):return [q for q in x['core'] if q[2]not in ('yearend','talk','receipt','end')]
def row(x):
 j=items(x)
 w=Counter(t for t,*_ in j)
 d={'제외전':len(x['core']),'재수포함':len(j),'첫입시':sum(t<120 for t,*_ in j),'재수구간':sum(t>=120 for t,*_ in j),'사건':sum(q[2]=='story' for q in j),'놀이6종':len(x['mini']),'시험전':x['stops'].get('eve',0),'시험뒤':x['stops'].get('marks',0),'고3_2월':w[119],'월최다':max(w.values()),'6건이상달':sum(v>=6 for v in w.values()),'신뢰':x['trust'],'부부':x['spouse'],'스트레스':x['stress'],'열정':x['drive'],'피로':x['fatigue'],'현금':x['cash'],'재수':int(x['turn']>=120),'채무':int(x['debt']>0),'진학':int(x['route']=='대학'),'의예':int('의예과' in x['title'].split()),'3개월고유사건':len(set(q[3]for q in j if q[0]<27 and q[2]=='story'))}
 for l,h,name in stages:d[name]=round(sum(w.get(t,0) for t in range(l,h))/(h-l),5)if x['turn']>=l else None
 return d
p=[row(a[k])for k in same];q=[row(b[k])for k in same]
def write(name,rows):
 with (out/name).open('w',encoding='utf-8-sig',newline='')as f:csv.writer(f,lineterminator='\n').writerows(rows)
kys=list(q[0]);write('pace-pairs.csv',[['버전','seed','형편','방침','부모','자녀','학교','등록','결말',*kys]]+[[name,*k,v[k]['school'],v[k]['college'],v[k]['title'],*u[i].values()]for i,k in enumerate(same)for name,v,u in [('이전',a,p),('이후',b,q)]])
grid=[['항목','이전n','이전평균','이전중앙','이전최소','이전최대','이후n','이후평균','이후중앙','이후최소','이후최대','감소','동일','증가']]
for ky in kys:
 def val(rows):
  r=[w[ky]for w in rows if w[ky]is not None]
  return [len(r),round(S.mean(r),3),round(S.median(r),3),min(r),max(r)]if r else [0,'','','','']
 dif=[m[ky]-n[ky]for m,n in zip(q,p)if None not in(m[ky],n[ky])]
 grid.append([ky,*val(p),*val(q),sum(t<0 for t in dif),sum(t==0 for t in dif),sum(t>0 for t in dif)])
 print(ky,*grid[-1][2:4],'=>',*grid[-1][7:11],'감소·동일·증가',*grid[-1][-3:])
write('pace-summary.csv',grid)
for k,v in [('이전',a),('이후',b)]:
 c=Counter(q[2]for u in same for q in items(v[u])if q[0]<120)
 print(k,' '.join(f'{j}={n}'for j,n in c.most_common(10)), '290초과',sum(len(items(v[u]))>290 for u in same),'재수제외',sum(len([q for q in items(v[u])if q[0]<120])>290 for u in same))
