"""공개 Steam 평가의 표본 추출. 계정·닉네임·원문은 결과 CSV에 남기지 않는다.
python3 peer-sample.py /tmp/peers [--fresh]
requests 필요. API 문서는 https://partner.steamgames.com/doc/webapi/IUserReviewsService
경로 안 local만 원문을 임시 보관한다. 비교표를 배포할 때 포함하지 않는다.
"""
import csv,hashlib,json,sys,time,requests,os,datetime,re
from pathlib import Path
from collections import Counter
IDS=[2311530,523000,3438810,724250,1155980,736190,1191120,1669980,1148760,738270,1274710,251990,1233720,2430730,1129190,821880]
API='https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/'
SHOP='https://store.steampowered.com/api/appdetails'
root=Path(sys.argv[1] if len(sys.argv)>1 else 'peers')
c=root/'local'; c.mkdir(parents=True,exist_ok=True,mode=0o700)
def fetch(file,url,p):
 f=c/(str(file)+'.json')
 if f.exists() and '--fresh' not in sys.argv: return json.loads(f.read_text())
 for i in range(3):
  try:
   time.sleep(0.95)
   r=requests.get(url,params=p,timeout=25)
   if r.status_code==429:
    print("공유 API 사용량 한도에 닿아 중단. 재실행하면 남은 것부터 받습니다.",flush=True)
    sys.exit(2)
   r.raise_for_status()
   obj=r.json()
   if url==SHOP:
    app=obj[str(p['appids'])].get('data') or {}
    if not app: return {}
    data={k:app.get(k)for k in ['name','short_description','detailed_description','supported_languages','price_overview','developers','release_date','is_free']}
   else:
    d=obj['response']; data={'summary':d.get('query_summary',{}),'records':[]}
    for q in d.get('reviews',[]):
     if q['language']!=p['languages[0]']:raise ValueError('언어 불일치')
     data['records'].append([hashlib.sha256(str(q['recommendationid']).encode()).hexdigest()[:20],int(q['timestamp_created']),bool(q.get('voted_up',False)),q['review']])
   f.write_text(json.dumps(data,ensure_ascii=False))
   return data
  except (requests.RequestException,KeyError,ValueError) as e:
   print('재시도',file,str(e)[:85],flush=True)
   if i<2:time.sleep(3*(i+1))
 raise ValueError(file)
def page(app,lang,kind):
 return fetch(f'{app}-{lang}-{kind}',API,{'appid':app,'languages[0]':lang,'filter':1,'review_type':0 if kind=='recent'else 2,'purchase_type':1,'num_per_page':100 if kind=='recent'else 25})
def collect():
 rows=[]
 for i,app in enumerate(IDS):
  shop=fetch(str(app),SHOP,{'appids':app,'cc':'kr','l':'koreana'})
  if not shop: shop=fetch(str(app)+'-us',SHOP,{'appids':app,'cc':'us','l':'english'})
  if not shop:raise ValueError('게임명 미확인 '+str(app))
  for lang in ['koreana','english']:
   p=page(app,lang,'recent')
   alln=int(p['summary'].get('total_reviews',len(p['records'])))
   good=int(p['summary'].get('total_positive',0))
   seen=set(); rowsA=[]
   for kind in ['recent','adverse']:
    if kind=='adverse':
     if len(p['records'])>=alln or alln==good:break
     p=page(app,lang,kind)
    for tag,t,up,body in p['records']:
     if tag in seen:continue
     seen.add(tag)
     assert kind!='adverse' or not up
     rowsA.append([app,lang,kind,up,datetime.datetime.fromtimestamp(t,datetime.timezone.utc).date().isoformat(),body])
   n=sum(r[2]=='recent'for r in rowsA)
   up=sum(r[2]=='recent'and r[3]for r in rowsA)
   lo=min([r[4]for r in rowsA if r[2]=='recent']or['-'])
   hi=max([r[4]for r in rowsA if r[2]=='recent']or['-'])
   print(i+1,app,shop['name'][:34],lang,alln,good,n,up,len(rowsA)-n,lo,hi,flush=True)
   rows.append([app,shop['name'],lang,alln,good,n,up,n-up,len(rowsA)-n,lo,hi,'https://store.steampowered.com/app/'+str(app)+'/'])
   (c/f'sample-{app}-{lang}.json').write_text(json.dumps(rowsA,ensure_ascii=False))
   if lang=='koreana'and n>=30:break
 with (root/'peers.csv').open('w',encoding='utf-8-sig',newline='')as f:
  w=csv.writer(f,lineterminator='\n');w.writerow('app_id,표시명,Steam_언어,언어별_전체,언어별_추천,최신표본,표본추천,표본비추천,추가비추천_중복제외,최신표본_시작일UTC,최신표본_종료일UTC,제품링크'.split(','))
  w.writerows(rows)
if __name__=='__main__':collect()
