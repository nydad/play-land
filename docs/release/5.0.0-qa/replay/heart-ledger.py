"""고마움 단서 전후 대조. 학년을 고정한 시험 표본을 실제 사람으로 집계하지 않는다."""
from pathlib import Path
from collections import Counter
import sys,csv,json
before,after,out=sys.argv[1:4]
def read(name):return {r['file']:r for r in map(json.loads,Path(name).read_text().splitlines())}
base,new=read(before),read(after)
assert set(base)==set(new)
changed=Counter()
tied=0
totals=Counter()
with Path(out).open('w',encoding='utf-8-sig')as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow('저장 사건 카드수 정답위치 정답과효과가같은다른기억수 원문 적용후 사건번호누락 변경 첫정답경로 도움후정답경로 두번오답경로'.split())
    for file,r in base.items():
        q=new[file]
        diff={k for k in set(r)|set(q)if r.get(k)!=q.get(k)}
        assert diff<={'hint','oldHint','ambiguous'},(file,diff)
        if r['kind']=='love':
            assert not diff
            totals['첫사랑']+=1;totals['추리경로']+=q['choices']
            continue
        totals['고마움']+=1
        totals['기억경로']+=sum(q['by'].values())
        if diff:
            assert r['ambiguous'] and not q['ambiguous']
            assert r['hint']!=q['hint'] and r['oldHint']!=q['oldHint']
            changed[r['id']]+=1
            if q['hint']==q['oldHint']:totals['순서만']+=1
        if r['ties']:tied+=1
        w.writerow([file,r['id'],q['cards'],q['right']+1,q['ties'],r['hint'],q['hint'],q['oldHint'],int(bool(diff)),*[q['by'][x]for x in ['first','late','miss']]])
print(dict(totals),'같은효과',tied,'단서수정',sum(changed.values()),dict(changed))
