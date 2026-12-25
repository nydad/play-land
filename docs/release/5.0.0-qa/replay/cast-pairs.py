"""같은 버전에서 인물을 요청한 캔버스와 빈 캔버스를 대조한다. 조명 변화는 따로 기록한다."""
from pathlib import Path
import csv,sys,hashlib
logs,imgs,out=map(Path,sys.argv[1:4])
heads=['부자','부녀','모자','모녀'];counts={}
def parse(f):
 rows=list(csv.reader(f.open(),delimiter='\t')); assert len(rows)==36
 return {x[0]:x[1:]for x in rows}
def dig(f):
 return hashlib.sha256(f.read_bytes()).hexdigest()
with out.open('w',encoding='utf-8-sig',newline='')as f:
 w=csv.writer(f,lineterminator='\n')
 w.writerow(['그림','가족','인물요청','표정','통합판 인물 차이px','수정판 인물 차이px','수정판 비율%','인물 영역','버전 간 차이','원본SHA256','비교판SHA256','저장 유지'])
 for bank,expected in [('8',{2,3,5,6}),('9',{4,5})]:
  a,b=(parse(logs/('c01-'+name+bank+'.log'))for name in ('base','new'))
  assert set(a)==set(b)
  for k in sorted(a):
   home,seq=map(int,k.split('-'))
   place,role,face,pixels,prop,box,same=b[k]
   assert a[k][:3]==b[k][:3] and int(a[k][3])==0 and a[k][-1]==same=='true'
   assert (int(pixels)>0)==(seq in expected)
   before,after=[dig(imgs/(name+bank)/(k+'.png'))for name in ('base','new')]
   tint=bank=='9' and seq in [1,5,9]
   assert (before!=after)==(tint or seq in expected)
   category=('배역+빛'if tint else '배역')if int(pixels)else '빛' if tint else '동일'
   counts[category]=counts.get(category,0)+1
   w.writerow([place,heads[home],role,face,0,pixels,prop,box if int(pixels)else '',category,before,after,same])
print(counts)
