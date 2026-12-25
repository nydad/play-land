"""python peer-signals.py /tmp/peers. peer-sample.py로 받은 공개 평가의 표제어 출현 여부.
맥락이나 정서의 부호는 판독하지 않는다. 비추천 추가 표본은 아래 집계에서 제외한다.
"""
import csv,sys,json,re,unicodedata,itertools
from pathlib import Path
from collections import Counter
root=Path(sys.argv[1] if len(sys.argv)>1 else 'peers')
terms={
'진행·반복':r'반복|지루|노가다|루즈|늘어지|질리|물리네|플레이\s*타임|플탐|스킵|빨리감기|배속|로딩|지겹|느리|느려|귀찮|번거로|피로',
'회차·결말':r'회차|다회|[12일이]회\s*차|n회|엔딩|결말|재플레이|리플레이|다시\s*키|다시\s*하|여러\s*번|두\s*번째\s*판',
'관계·애착':r'애착|정들|정이\s*들|정이\s*가|내\s*딸|우리\s*딸|딸내미|가족|부녀|유대|관계|교감|몰입|감동|눈물|울었|울컥|과몰입|슬펐|마음이|행복',
'선택·이해':r'선택|분기|공략|조건|설명|튜토리얼|불친절|랜덤|운빨|운이\s*[좋나]|억까|난이도|밸런스|스탯|스텟|능력치',
'그림·연출':r'일러|그림|작화|그림체|그래픽|도트|픽셀|연출|애니메이션|cg\b|귀엽|귀여|예쁘|이쁘',
'값·구매':r'가격|가성비|돈값|돈\s*값|할인|세일|정가|비싸|비쌈|환불|돈\s*아|결제|dlc\b|구매|구입|과금',
'조작·품질':r'버그|튕|팅김|최적화|불편|인터페이스|ui\b|한글|번역|오류|호환|조작|편의성|패치|강종|뻗|깨짐',
'놀이':r'미니\s*게임|미니\s*겜|퍼즐|리듬\s*게임',
'향수':r'추억|어릴|어렸|어린\s*시절|예전|향수|그때|옛날|유년|학창|어렸을\s*때|어릴\s*때|감회',
}
terms_en={'진행·반복':r'repetiti|repeating|repeated|repeat[s ]|grind|boring|bored|tedious|pacing|slow|skip|speed up|monoton|drag[s ]|fatigu|same thing',
'회차·결말':r'ending|replay|re-play|playthrough|play.?through|multiple runs|another run|play again|second run',
'관계·애착':r'attach|bond|love my|my (daughter|child|kid)|famil(y|ies)|cry|cried|heart|emotional|immers|relationship|tears',
'선택·이해':r'choice|consequence|impact|decision|agency|guide|unclear|explain|tutorial|stat[s ]|rng|random|difficulty|balanc',
'그림·연출':r'\bart\b|artwork|visual|graphics|cute|adorable|illustration|animation|pixel',
'값·구매':r'price|money|sale\b|refund|expensive|worth|bought|buy|paid|dlc\b',
'조작·품질':r'bug|crash|glitch|interface|\bui\b|locali[sz]|translat|control|lagg',
'놀이':r'mini.?(game|puzzle)|puzzle|rhythm',
'향수':r'nostalg|childhood|when i was'}
def norm(s):return unicodedata.normalize('NFKC',s).lower()
data=list(csv.reader((root/'peers.csv').open(encoding='utf-8-sig')))[1:]
records=[]
for row in data:
 a,name,l,*rest=row
 ds=json.loads((root/'local'/f'sample-{a}-{l}.json').read_text())
 for i,(_,_,kind,up,date,text) in enumerate(ds):
  if kind!='recent': continue
  v=[int(re.search(reg,norm(text)) is not None)for reg in (terms if l=='koreana'else terms_en).values()]
  records.append((int(a),l,int(up),v,len(text),i))
with (root/'signals.csv').open('w',newline='',encoding='utf-8-sig')as f:
 w=csv.writer(f,lineterminator='\n'); w.writerow(['앱','언어','방향','분모',*terms.keys()])
 for a,_,l,*_ in data:
  for up,name in enumerate(['비추천','추천','계']):
   rr=[r for r in records if str(r[0])==a and r[1]==l and (r[2]==up or up==2)]
   w.writerow([a,l,name,len(rr),*[sum(r[3][j]for r in rr)for j in range(len(terms))]])
 if __name__=='__main__':
  for l in ['koreana','english']:
   for up in [0,1,2]:
    for sel in ['전체','시리즈제외','80자이상','제외+80']:
     rr=[r for r in records if r[1]==l and (r[2]==up or up==2)and('제외'not in sel or r[0]not in [2311530,523000,3438810,724250,1155980])and('80'not in sel or r[4]>=80)]
     v=[sum(r[3][j]for r in rr)for j in range(len(terms))]
     print(l,up,sel,len(rr),*v)
     w.writerow([sel,l,['비추천','추천','계'][up],len(rr),*v])
