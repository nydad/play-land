import {CHAPTERS} from '../data/chapters.js';
import {TOWERS,TOWER_ORDER} from '../data/towers.js';
import {ENEMIES} from '../data/enemies.js';
import {HOWTO,STORY} from '../data/text.js';
import {PERKS} from '../data/perks.js';
import {art,button,el,number} from './dom.js';
import {clock,difficulties,records,receivedRecord,runRecord,shareRecord} from './share.js';

const perkById=new Map(PERKS.map(p=>[p.id,p]));
const traits={fast:'빠름',swarm:'무리',flying:'하늘',hidden:'숨기',armored:'갑옷',rolling:'구르기',healer:'회복',transform:'변신',thief:'도둑',event:'황금 친구',boss:'보스'};
const rarityName={common:'보통',rare:'귀함',epic:'전설'};
const settingNames={sound:'소리',music:'음악',shake:'흔들림',flash:'번쩍임',vibrate:'진동'};
const perkImages={allDmg:'sling',allRange:'sniper',heroDmg:'hero',magnet:'acorn',speed:'hero',auraRange:'hero',waveBonus:'tree',discount:'market',wetShock:'shroom',shatter:'freeze',plague:'hornet',shrapnel:'burst',mark:'owl',cheer:'hero',ultCharge:'ult',acornValue:'acorn',goldChance:'goldtree',crit:'sniper',chainPop:'burst',bossHunter:'bear',doubleShot:'rapid',blessing:'leaf',goldenAcorn:'goldtree'};
const helpIcons={'🐿️':'hero','🌰':'acorn','🔨':'sling','🌿':'tree','🔎':'detect','📣':'ult'};
const focusQuery='button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]';
const goButton=(name,fn)=>button(name,fn,'ag-primary');

function statPair(parent,key,value) {
  const cell=el('div','ag-stat');
  cell.append(el('span','',key),el('b','',value));parent.append(cell);
}
function entry(id,title,desc) {
  const row=el('article','ag-book-entry');
  row.append(art(id),el('h3','',title),el('p','',desc));
  return row;
}
export function makeScreens(overlay, game, api) {
  const {state,settings,command,menu,setting,clear,toast,mvp}=api;
  let screen='',titleData=null,paused=false,logo='',offerId=null,previousFocus=null;
  let received=receivedRecord(location.hash),tab='how';
  let chapterDetail=null;
  const panel=el('section','ag-panel');
  panel.tabIndex=-1;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  overlay.append(panel);overlay.hidden=true;
  overlay.addEventListener('click',e=>{
    if(screen==='intro' && !e.target.closest('button')) command({type:'skipIntro'});
  });
  function open(name,title) {
    if(!screen) previousFocus=document.activeElement;
    clear();screen=name;game.inert=true;
    overlay.hidden=false;overlay.dataset.screen=name;
    panel.replaceChildren();panel.className='ag-panel ag-'+name;
    panel.setAttribute('aria-label',title);
    if(name!=='title') panel.append(el('h2','ag-heading',title));
    panel.scrollTop=0;
  }
  function focus() {
    const n=panel.querySelector('[data-initial]') || panel.querySelector(focusQuery) || panel;
    n.focus({preventScroll:true});
  }
  function close() {
    if(!screen) return;
    clear();screen='';offerId=null;
    overlay.hidden=true;panel.replaceChildren();game.inert=false;
    if(previousFocus?.isConnected && !previousFocus.closest('[hidden],[inert]')) previousFocus.focus({preventScroll:true});
    previousFocus=null;
  }
  function back(fn) {panel.append(button('돌아가기',fn,'ag-secondary'));}
  function subhead(text) {panel.append(el('h3','ag-subheading',text));}
  function displayLogo() {
    const brand=el('div','ag-brand');
    const fallback=el('h1','ag-logo');
    fallback.append(art('acorn'),el('span','','도토리'),el('b','','수비대'));
    brand.append(fallback);
    if(logo) {
      const img=el('img','ag-logo-img');
      img.alt='도토리 수비대';img.hidden=true;
      img.onload=()=>{fallback.hidden=true;img.hidden=false;};
      img.onerror=()=>{fallback.hidden=false;img.hidden=true;};
      img.src=logo;brand.append(img);
    }
    return brand;
  }
  function title() {
    open('title','도토리 수비대');
    panel.append(displayLogo());
    const main=goButton('새로 시작',difficulty);
    panel.append(main);
    if(titleData?.hasSave) {
      const c=goButton('이어 하기',()=>menu({action:'continue'}));
      const save=titleData.saveInfo;
      if(save) c.append(el('small','',save.chapter+'장 · 웨이브 '+(save.waveIndex+1)+' 전 · '+difficulties[save.difficulty]));
      c.dataset.initial='';panel.append(c);
    }
    if(titleData?.endlessUnlocked) panel.append(button('끝없는 숲',()=>menu({action:'endless'}),'ag-gold'));
    const rec=records();
    const rows=Object.entries(rec.fair);
    const best=rows.filter(([,r])=>r.total!=null).sort((a,b)=>a[1].total-b[1].total)[0];
    const r=button('이 기기 기록',recordBook,'ag-secondary');
    if(best) r.append(el('small','',difficulties[best[0]]+' · '+clock(best[1].total)));
    else {
      const endless=Math.max(...rows.map(([,row])=>row.endless));
      const chapters=Math.max(...rows.map(([,row])=>row.times.filter(n=>n!=null).length));
      if(endless) r.append(el('small','','끝없는 숲 · 웨이브 '+endless));
      else if(chapters) r.append(el('small','',chapters+'장까지 지켰어요'));
    }
    panel.append(r);focus();
  }
  function difficulty() {
    open('difficulty','숲의 난이도를 골라요');
    for(const [d,name] of Object.entries(difficulties)) {
      const b=button(name,()=>menu({action:'newGame',difficulty:d}),d==='normal'?'ag-primary':'ag-secondary');
      b.append(el('small','',{easy:'곳간 체력이 넉넉해요',normal:'숲 친구들과 겨뤄요',hard:'더 센 친구들이 와요'}[d]));
      panel.append(b);
    }
    back(title);focus();
  }
  function recordBook() {
    open('records','이 기기 최고 기록');
    let found=false;
    for(const [group,rows] of Object.entries(records())) for(const [d,r] of Object.entries(rows)) {
      if(!r.times.some(t=>t!=null) && !r.endless && r.total==null) continue;
      found=true;subhead(difficulties[d]+(group==='assisted'?' · 도움받은 판':''));
      const grid=el('div','ag-stats');
      r.times.forEach((t,i)=>{if(t!=null) statPair(grid,(i+1)+'장',clock(t));});
      if(r.total!=null) statPair(grid,'전체 시간',clock(r.total));
      if(r.endless) statPair(grid,'끝없는 숲',r.endless+' 웨이브');
      panel.append(grid);
    }
    if(!found) panel.append(el('p','','첫 장을 지키면 여기에 기록이 남아요.'));
    back(title);focus();
  }
  function receivedCard(r) {
    open('received','숲에서 온 기록');
    panel.prepend(art('hero'));
    panel.append(el('p','',(r.n || '다람쥐 대장')+'의 수비 기록이에요.'));
    const grid=el('div','ag-stats');
    statPair(grid,'난이도',difficulties[r.d]);statPair(grid,'처치',number(r.k));
    r.t.forEach((t,i)=>statPair(grid,(i+1)+'장',clock(t)));
    if(r.t.length) statPair(grid,'전체 시간',clock(r.t.reduce((a,b)=>a+b,0)));
    if(r.w) statPair(grid,'끝없는 숲',r.w+' 웨이브');
    panel.append(grid,el('small','',r.f?'도움 없이 지켰어요':'도움받은 기록이에요'),goButton('숲으로 가요',title));focus();
  }
  function pause() {
    open('pause','잠깐 쉬어요');
    panel.prepend(art('leaf'));
    panel.append(goButton('계속하기',()=>menu({action:'resume'})),
      button('하는 법 · 도감',()=>guide('how')),button('설정',preferences),
      button('처음부터',confirmRestart),button('제목 화면',()=>menu({action:'title'}),'ag-secondary'));
    focus();
  }
  function guide(which) {
    tab=which;open('guide','수비대 안내서');
    const tabs=el('nav','ag-tabs');
    tabs.setAttribute('aria-label','안내서 목록');
    for(const [k,name] of [['how','하는 법'],['tower','초소 도감'],['enemy','친구 도감']]) {
      const b=button(name,()=>guide(k),k===tab?'selected':'');
      b.setAttribute('aria-pressed',String(k===tab));
      if(k===tab) b.dataset.initial='';
      tabs.append(b);
    }
    panel.append(tabs);
    const list=el('div','ag-book-list');
    if(which==='how') {
      for(const h of HOWTO) list.append(entry(helpIcons[h.icon] || h.icon,h.title,h.body));
      list.append(entry('hero','키보드로 조작해요','WASD·방향키로 걸어요. 1~8로 짓고 Q·E로 갈래를 골라요. T로 겨냥하고 X를 꾹 눌러 팔아요. Enter·N으로 부르고 Space로 폭격해요. Tab은 지도, Esc·P는 멈춤이에요.'));
    } else if(which==='tower') {
      for(const family of TOWER_ORDER) {
        const t=TOWERS[family],row=entry(family,t.name,t.role);
        for(const b of Object.values(t.branches)) {
          const branch=el('div','ag-book-branch');branch.append(art(b.id),el('span','',b.name+' · '+b.desc));row.append(branch);
        }
        list.append(row);
      }
    } else {
      for(const [id,e] of Object.entries(ENEMIES)) {
        const row=entry(id,e.name,e.desc);
        const tags=e.traits.map(t=>traits[t]).filter(Boolean);
        if(tags.length) row.append(el('small','ag-traits',tags.join(' · ')));
        if(e.counter) row.append(el('span','ag-counter',e.counter));
        list.append(row);
      }
    }
    panel.append(list);back(pause);focus();
  }
  function preferences() {
    open('settings','설정');
    const form=el('div','ag-settings-grid');
    for(const [key,name] of Object.entries(settingNames)) {
      const b=button('',()=>{
        setting(key,!settings[key]);sync();
      },'ag-toggle');
      function sync() {
        b.replaceChildren(el('span','',name),el('b','',settings[key]?'켜짐':'꺼짐'));
        b.setAttribute('aria-pressed',String(settings[key]));
      }
      sync();form.append(b);
    }
    const q=el('label','ag-setting-row','그래픽');
    const quality=el('select');
    for(const [k,n] of [['auto','자동'],['high','높음'],['low','낮음']]) {
      const opt=el('option','',n);opt.value=k;quality.append(opt);
    }
    quality.value=settings.quality;
    quality.onchange=()=>setting('quality',quality.value);q.append(quality);
    const nick=el('label','ag-setting-row','닉네임'), input=el('input');
    input.maxLength=12;input.type='text';input.placeholder='다람쥐 대장';input.value=settings.nick;
    input.autocomplete='off';input.onchange=()=>{setting('nick',input.value);input.value=settings.nick;};
    nick.append(input);form.append(q,nick);
    panel.append(form);
    const s=state(),order=['easy','normal','hard'];
    if(s && order.indexOf(s.difficulty)>0 && !['perk','lost','victory'].includes(s.phase)) {
      const value=order[order.indexOf(s.difficulty)-1];
      panel.append(button('난이도 낮추기 · '+difficulties[value],()=>{
        open('lower','난이도를 낮출까요?');
        panel.append(el('p','','이 판은 도움받은 기록으로 남아요.'),
          goButton(difficulties[value]+'으로 계속하기',()=>{
            menu({action:'resume'});command({type:'difficulty',value});
          }));
        back(preferences);focus();
      }));
    }
    back(pause);focus();
  }
  function confirmRestart() {
    open('restart','처음부터 시작할까요?');
    panel.append(el('p','','이번 판의 저장 기록이 새 판으로 바뀌어요.'),
      goButton('계속 지킬래요',pause),button('처음부터 시작',()=>menu({action:'restart'}),'ag-danger-btn'));
    focus();
  }
  function perks(s) {
    const offer=s.perks.offer;
    open('perk','수비 카드 한 장을 골라요');offerId=offer.id;
    const cards=el('div','ag-perk-deck');
    offer.cards.forEach((p,i)=>{
      const family=perkById.get(p.id)?.tags.find(t=>TOWERS[t]);
      const card=button('',()=>command({type:'pickPerk',offerId:offer.id,index:i}),'ag-perk-card '+p.rarity);
      card.style.setProperty('--deal',i*65+'ms');
      card.append(el('small','ag-rarity',rarityName[p.rarity]),art(family || perkImages[p.id] || 'acorn'),el('b','',p.name),el('span','',p.desc));
      cards.append(card);
    });
    const reroll=button('다시 뽑기 '+s.perks.rerolls,()=>command({type:'reroll',offerId:offer.id}),'ag-secondary');
    reroll.disabled=s.perks.rerolls<1;panel.append(cards,reroll);focus();
  }
  function intro(s) {
    const ch=CHAPTERS[s.chapter-1];
    const endless=s.mode==='endless';
    open('intro',endless?'끝없는 숲':s.chapter+'장 · '+ch.name);
    panel.append(el('p','',endless?'숲길이 모두 열렸어요. 몇 번째 무리까지 지킬 수 있을까요?':STORY.chapters[s.chapter-1].intro));
    const unlock=el('div','ag-unlocks');
    for(const family of endless?s.unlocked:ch.unlock) {const chip=el('span');chip.append(art(family),TOWERS[family].name);unlock.append(chip);}
    panel.append(unlock,goButton('숲으로 가요',()=>command({type:'skipIntro'})));focus();
  }
  function lost(s) {
    open('lost','곳간이 텅 비었어요');
    panel.prepend(art('barn'));
    panel.append(el('p','',(s.barn.hp>0?'보스가 곳간에 닿았어요. ':'')+'괜찮아요, 다시 지켜 봐요!'));
    if(s.mode==='endless') {
      panel.append(el('b','','끝없는 숲 · 웨이브 '+s.endless.wave),button('기록 자랑하기',share));
    }
    panel.append(goButton('이번 웨이브 다시',()=>command({type:'retry',from:'wave'})),
      button('이 장 처음부터',()=>command({type:'retry',from:'chapter'})),button('제목 화면',()=>menu({action:'title'}),'ag-secondary'));focus();
  }
  function share() {
    const r=runRecord(state(),settings.nick);
    menu({action:'share'});
    void shareRecord(r,toast).catch(()=>toast('기록 링크를 만들 수 없어요'));
  }
  function result(s,final) {
    open(final?'victory':'chapterClear',final?'도토리 축제가 열렸어요!':s.chapter+'장을 지켰어요!');
    panel.prepend(art(final?'hero':'barn'));
    panel.append(el('p','ag-story',final?STORY.finale.join(' '):STORY.chapters[s.chapter-1].clear));
    const grid=el('div','ag-stats');
    const split=s.stats.chapterTimes[s.chapter-1];
    const detail=chapterDetail;
    const chapterStats=detail?.stats || s.stats.chapterStats;
    statPair(grid,final?'전체 시간':'걸린 시간',clock(final?s.t:detail?.time ?? split ?? s.t));
    statPair(grid,'처치',number(final?s.stats.kills:chapterStats.kills));
    statPair(grid,'놓친 친구',number(final?s.stats.leaks:chapterStats.leaks));
    let best=chapterStats.mvp?.family,damage=chapterStats.mvp?.dmgDealt || 0;
    if(final && mvp.best?.damage>damage && Object.hasOwn(TOWERS,mvp.best.family)) {
      best=mvp.best.family;damage=mvp.best.damage;
    }
    if(final) for(const tower of s.towers) {
      if(tower.dmgDealt>damage) {damage=tower.dmgDealt;best=tower.type;}
    }
    statPair(grid,'가장 많이 도운 초소',best?TOWERS[best].name:'수비대장이 지켰어요');
    if(final) {
      statPair(grid,'난이도',difficulties[s.difficulty]);
      statPair(grid,'가장 긴 연속 처치',number(s.stats.bestCombo)+' 연속');
    }
    panel.append(grid);
    if(final) {
      const splits=el('div','ag-splits');
      s.stats.chapterTimes.forEach((t,i)=>splits.append(el('span','',(i+1)+'장 '+clock(t))));
      panel.append(splits);
    }
    const picks=final?s.stats.picks:chapterStats.picks;
    if(picks.length) {
      const tally=new Map();
      for(const id of picks) tally.set(id,(tally.get(id)||0)+1);
      subhead('고른 카드');
      panel.append(el('p','ag-picks',Array.from(tally,([id,n])=>(perkById.get(id)?.name || '도토리 주머니')+(n>1?' ×'+n:'')).join(' · ')));
    }
    if(s.run.assisted || s.run.practice) panel.append(el('small','','도움받은 기록이에요'));
    panel.append(goButton(final?'끝없는 숲':'다음 장으로',()=>final?menu({action:'endless'}):command({type:'nextChapter'})),button('기록 자랑하기',share));
    if(final) panel.append(button('제목 화면',()=>menu({action:'title'}),'ag-secondary'));
    focus();
  }
  function sync(s) {
    if(titleData || paused || !s) return;
    if(s.phase==='perk' && s.perks.offer) {
      if(screen!=='perk' || offerId!==s.perks.offer.id) perks(s);
    } else if(s.phase==='chapterIntro') {if(screen!=='intro') intro(s);}
    else if(s.phase==='lost') {if(screen!=='lost') lost(s);}
    else if(s.phase==='victory' || s.phase==='chapterClear') {
      if(screen!==s.phase) result(s,s.phase==='victory');
    } else if(screen) close();
  }
  function key(e) {
    if(!screen) return;
    if(e.code==='Tab') {
      const items=panel.querySelectorAll(focusQuery),first=items[0],last=items[items.length-1];
      if(!first) {e.preventDefault();return;}
      if(e.shiftKey && (document.activeElement===first || document.activeElement===panel)) {e.preventDefault();last.focus();}
      else if(!e.shiftKey && document.activeElement===last) {e.preventDefault();first.focus();}
      return;
    }
    if(e.target.matches?.('input,select,textarea') && e.code!=='Escape') return;
    if(e.repeat) {e.preventDefault();return;}
    if(screen==='perk') {
      const index=['Digit1','Digit2','Digit3'].indexOf(e.code),s=state();
      if(index>=0 && index<(s?.perks.offer?.cards.length||0)) {e.preventDefault();command({type:'pickPerk',offerId,index});return;}
      if(e.code==='KeyR' && s.perks.rerolls>0) {e.preventDefault();command({type:'reroll',offerId});return;}
    }
    if(e.code==='Escape' || e.code==='KeyP') {
      e.preventDefault();
      if(paused && screen==='pause') menu({action:'resume'});
      else if(paused) pause();
      else if(titleData) title();
      else if(!['lost','victory','chapterClear'].includes(screen)) menu({action:'pause'});
    }
  }
  return {
    sync,key,blocked:()=>!!screen || !!titleData || paused,get screen(){return screen;},
    showTitle(data) {
      paused=false;titleData=data;
      overlay.classList.add('ag-cover');
      if(received) {const r=received;received=null;receivedCard(r);} else title();
    },
    hideTitle() {titleData=null;overlay.classList.remove('ag-cover');close();},
    setLogo(url) {logo=typeof url==='string'?url:'';if(screen==='title') panel.querySelector('.ag-brand').replaceWith(displayLogo());},
    setPaused(on) {if(!!on===paused || titleData) return;paused=!!on;if(paused) pause();else {close();sync(state());}},
    chapterStart() {chapterDetail=null;},
    chapterClear(e) {chapterDetail=e;},
    reset() {chapterDetail=null;if(!titleData){paused=false;close();}}
  };
}
