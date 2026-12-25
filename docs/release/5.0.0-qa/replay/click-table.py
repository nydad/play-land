"""python3 click-table.py ../proof ../result"""
import json,sys,csv
from pathlib import Path
root,out=map(Path,sys.argv[1:3])
out.mkdir(exist_ok=True,parents=True)
rows=[['빌드','시작턴','기기','seed','도달턴','입력','주간 다음','시험 전','성적','모의고사','기타','상태']]
trace=[['빌드','시작턴','기기','seed','입력번호','턴','주','화면','사건종류','사건','주간다음','표시문구']]
def one(folder,commit,key,partial=False):
 p=root/folder/'click'/(key+('.part' if partial else '.json'))
 j=json.loads(p.read_text());r=j['rows']
 if not partial:assert not j['errs']and j['at']['turn']>=j['first']+j['months']
 go=sum(x['f']for x in r)
 exam=[sum(not x['f']and x['k']==k for x in r)for k in ['eve','marks','mock']]
 rem=len(r)-go-sum(exam)
 stem=[commit,j['first'],j['device'],j['seed']+20260301]
 rows.append(stem+[j['at'].get('turn',r[-1]['t']),len(r),go,*exam,rem,'진행 멈춤' if partial else '완료'])
 for k,q in enumerate(r,1):
  txt=q['label'].rstrip()
  if txt.startswith(('=','+','-','@')):txt="'"+txt
  trace.append(stem+[k,q['t'],q['w'],q['v'],q['k'],q['id'],int(q['f']),txt])
 return [(q['t'],q['w'],q['v'],q['k'],q['id'],q['label'])for q in r]
key='24-6-1-휴대폰'
one('c01','c01e6da1',key)
x=one('b1','b1d0cd09',key,True)
y=one('fix','f5d06b45',key)
assert x[:32]==y[:32]and x[32]!=y[32]and len(x)==211
for key in ['24-6-2-PC','108-6-1-휴대폰']:
 for folder,code in [('c01','c01e6da1'),('b1','b1d0cd09')]:one(folder,code,key)
for key in ['24-6-2-PC','24-6-3-작은휴대폰']:one('fix','f5d06b45',key)
for f,data in [('clicks',rows),('steps',trace)]:
 with (out/(f+'.csv')).open('w',encoding='utf-8-sig',newline='')as fp:csv.writer(fp,lineterminator='\n').writerows(data)
for row in rows:print(*row)
