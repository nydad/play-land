"""같은 집에서 신호로 구별되는 말, 순위, 수영 대회 뒤 장면 수를 센다."""
import json,csv,sys,re
from pathlib import Path
from collections import Counter
src=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
hh=list(map(json.loads,src.open()))
assert len(hh)==len(set(h['seed']for h in hh))
lines=['바로잡아 줌','줄에 팔이 걸림','옆으로 휨','막판 추월','네 번 그대로','네 번 천장','마지막에 세게','벽에서 세게','힘이 남음','처음에 힘을 씀','기록을 써 붙임']
match=['팔 닿았을 때','걸렸는데','옆 레인','눈으로','네 번','천장에 뭐','빙빙','벽 차고','힘 좀 남았는데','처음에 수건','냉장고']
crit=lambda t:next((i for i,v in enumerate(match)if v in t),None)
summary=[['저장','초기난수','난이도','가능한 입력','메달','실격','4~6위','자동 순위','최선 순위','이전 다른 대사','변경 후 다른 대사',*lines]]
examples=[['상황','신호','가족','순위','초','기존 대사','새 대사','변경 없는 효과','그 상황의 경우 수']]
counts=Counter();example={};elected={}
for h in hh:
 p=h['paths']
 assert len(set(i['key'] for i in p))==len(p)
 auto=next(i for i in p if i['key']==h['auto'])
 story=[i for i in p if i['place']>=4]
 medal=sum(1 for i in p if 0<i['place']<4)
 out=sum(i['out']for i in p)
 assert len(p)==len(story)+medal+out
 val=Counter(crit(i['after'])for i in story)
 assert None not in val
 for i in story:example.setdefault(crit(i['after']),(h,i))
 counts+=val
 kinds=lambda col:len({re.sub(r'\d+\.\d초','숫자',i[col])for i in story})
 assert kinds('after')==h['variants']
 summary.append([h['file'],h['seed'],h['diff'],len(p),medal,out,len(story),auto['place'],min(i['place']for i in p if not i['out']),kinds('before'),kinds('after'),*[val[j] for j in range(len(match))]])
assert len(example)==len(lines)
for n,name in enumerate(lines):
 h,p=example[n]
 examples.append([name,p['key'],h['file'],p['place'],p['time'],p['before'],p['after'],p['fx'],counts[n]])
 elected[n]=dict(scene=name,file=h['file'],path=p['key'],line=p['after'],slot=n,place=p['place'],time=p['time'])
for name,arr in [('ride120',summary),('ride11',examples)]:
 with (dest/(name+'.csv')).open('w',newline='',encoding='utf-8-sig')as f:csv.writer(f,lineterminator='\n').writerows(arr)
(dest/'ride11.json').write_text(json.dumps(list(elected.values()),ensure_ascii=False,indent=1)+'\n')
print('총 입력, 메달, 실격, 기타',*[sum(x[i]for x in summary[1:])for i in [3,4,5,6]])
print('전체',Counter(r[10]for r in summary[1:]),'메달 없음',Counter(r[10]for r in summary[1:]if not r[4]))
print('같은 집 수정 전',Counter(r[9]for r in summary[1:]),'최장',max(len(p['after'])for h in hh for p in h['paths'] if p['place']>3))
