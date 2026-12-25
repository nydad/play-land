#!/usr/bin/env python3
"""memory-view.mjs가 남긴 화면과 장면 검사 결과를 그대로 묶는다."""
import csv,json,sys
from pathlib import Path
screens,measured,output=map(Path,sys.argv[1:4])
scenes=['shoes-3','shoes-4','desk-1','work-2','work-3','meal-1','meal-4','red-mart','red-mate']
families=['아빠·아들','아빠·딸','엄마·아들','엄마·딸']
pivots={}
for a in range(4):
 items=json.loads((screens/('360-%d.json'%a)).read_text())
 assert items==json.loads((screens/('1280-%d.json'%a)).read_text())
 assert len(items)==60==len({(i,p) for i,p,*rest in items})
 for i,p,source,actor,shown,acted,title,picks in items:
  if i in scenes:
   cell=scenes.index(i)+1
   assert shown=='moments9:'+str(cell)
   assert acted==(actor if cell in {4,5} else 'none')
   if p==a%3:pivots[a,i]=(source,actor,shown,acted,title)
  else:assert (source,actor)==(shown,acted)
assert len(pivots)==36
seen=set()
with output.open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f,lineterminator='\n')
 w.writerow(['화면','가족','사건','사건제목','무대대체텍스트','기본장소','기본배역','연출장소','연출배역','선택한그림','비교오차','가로넘침px','화면파일'])
 for name,where,title,overflow,which,err in csv.reader(measured.open(),delimiter='\t'):
  width,home,idx,i=name.split('-',3)
  a,cell=int(home),int(idx)
  assert (screens/(name+'.png')).is_file() and name not in seen
  seen.add(name)
  src,who,ill,acted,prev=pivots[a,i]
  assert where==src and title and prev and int(which)==cell==scenes.index(i)+1
  assert int(overflow)==0 and int(err)<=54
  w.writerow([width+'×'+{'360':'560','1280':'800'}[width],families[a],i,prev,title,src,who,ill,acted,which,err,overflow,name+'.png'])
assert len(seen)==72
print('4개 조합 × 20개 사건 × 선행 선택 3종, 크기별 실제 장면 36개 통과')
