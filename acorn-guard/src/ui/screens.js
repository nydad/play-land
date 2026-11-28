import {CHAPTERS} from '../data/chapters.js';
import {TOWERS,TOWER_ORDER} from '../data/towers.js';
import {ENEMIES} from '../data/enemies.js';
import {HOWTO,STORY,ENEMY_INTRO} from '../data/text.js';
import {PERKS} from '../data/perks.js';
import {art,button,el,number} from './dom.js';
import {clock,records,receivedRecord,runRecord,shareRecord} from './share.js';
import {ENDLESS} from '../data/constants.js';

export const eliteIntro=()=>ENEMY_INTRO.elite || '왕관 쓴 정예 · 네 배 튼튼해요 · 도토리도 세 배예요';
export const currentEndless=s=>s.endless.current ?? Math.max(0,s.wave.latest-ENDLESS.offset);

const perkById=new Map(PERKS.map(p=>[p.id,p]));
const traits={fast:'빠름',swarm:'무리',flying:'하늘',hidden:'숨기',armored:'갑옷',rolling:'구르기',healer:'회복',transform:'변신',thief:'도둑',event:'황금 친구',boss:'보스'};
const rarityName={common:'보통',rare:'귀함',epic:'전설'};
const settingNames={sound:'소리',music:'음악',shake:'흔들림',flash:'번쩍임',vibrate:'진동'};
const perkImages={allDmg:'sling',allRange:'sniper',heroDmg:'hero',magnet:'acorn',speed:'hero',auraRange:'hero',waveBonus:'tree',discount:'market',wetShock:'shroom',shatter:'freeze',plague:'hornet',shrapnel:'burst',mark:'owl',cheer:'hero',ultCharge:'ult',acornValue:'acorn',goldChance:'goldtree',crit:'sniper',chainPop:'burst',bossHunter:'bear',doubleShot:'rapid',blessing:'leaf',goldenAcorn:'goldtree'};
const focusQuery='button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]';
const festivalSeconds=12;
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
  let festivalLeft=null,commitNickname=null;
  let celebrationLeft=0,lossReason=null;
  const leaks=new Map();
  const panel=el('section','ag-panel');
  panel.tabIndex=-1;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  overlay.append(panel);overlay.hidden=true;
  overlay.addEventListener('click',e=>{
    if(screen==='intro' && !e.target.closest('button')) command({type:'skipIntro'});
  });
  function open(name,title) {
    commitNickname?.();commitNickname=null;
    if(!screen) previousFocus=document.activeElement;
    clear();screen=name;game.inert=true;
    overlay.hidden=false;overlay.dataset.screen=name;
    panel.replaceChildren();panel.className='ag-panel ag-'+name;
    panel.setAttribute('aria-label',title);
    if(name!=='title' && name!=='festival') panel.append(el('h2','ag-heading',title));
    panel.scrollTop=0;
  }
  function focus() {
    const n=panel.querySelector('[data-initial]') || panel.querySelector(focusQuery) || panel;
    n.focus({preventScroll:true});
  }
  function close() {
    if(!screen) return;
    commitNickname?.();commitNickname=null;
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
    const main=goButton('새로 시작',()=>newRun('newGame'));
    panel.append(main);
    if(titleData?.hasSave) {
      const c=goButton('이어 하기',()=>menu({action:'continue'}));
      const save=titleData.saveInfo;
      if(save) {
        const progress=save.waveIndex===0?'준비 중':'웨이브 '+(save.waveIndex+1)+' 전';
        c.append(el('small','','('+save.chapter+'장 · '+progress+')'));
      }
      c.dataset.initial='';panel.append(c);
    }
    const forest=titleData?.endless;
    if(forest?.unlocked) endlessButtons(forest.save,title);
    const best=records().fair;
    const r=button('이 기기 기록',recordBook,'ag-secondary');
    const chapters=best.times.filter(t=>t!=null).length;
    if(best.total!=null) r.append(el('small','','전체 시간 · '+clock(best.total)));
    else if(best.endless) r.append(el('small','','끝없는 숲 · 웨이브 '+best.endless));
    else if(chapters) r.append(el('small','',chapters+'장까지 지켰어요'));
    panel.append(r);focus();
  }
  function endlessButtons(save,backTo) {
    if(save) {
      const progress='웨이브 '+save.wave;
      panel.append(button('끝없는 숲 이어 하기 ('+progress+')',
        ()=>menu({action:'endless',difficulty:'normal',resume:true}),'ag-gold'));
    }
    panel.append(button(save?'끝없는 숲 새로 시작':'끝없는 숲',()=>newRun('endless',backTo),'ag-gold'));
  }
  function endlessSave() {
    return api.getEndlessSave ? api.getEndlessSave() : titleData?.endless?.save;
  }
  function newRun(action,backTo=title) {
    const endless=action==='endless';
    const start=()=>menu(endless?{action,difficulty:'normal',resume:false}:{action,difficulty:'normal'});
    const save=endless?endlessSave():titleData?.saveInfo;
    if(!(endless?save:titleData?.hasSave)) {start();return;}
    const progress=endless?'웨이브 '+save.wave:save?save.chapter+'장 · 웨이브 '+(save.waveIndex+1):'이야기';
    open(endless?'replaceEndless':'replaceStory',endless?'끝없는 숲을 새로 시작할까요?':'이야기를 새로 시작할까요?');
    panel.append(el('p','','저장한 '+progress+' 기록이 새 판으로 바뀌어요.'),
      goButton('기록을 남길래요',backTo),button('새로 시작',start,'ag-danger-btn'));
    focus();
  }
  function recordBook() {
    open('records','이 기기 최고 기록');
    const groups=Object.entries(records()).filter(([,r])=>r.times.some(t=>t!=null) || r.endless || r.total!=null);
    if(groups.length) {
      const table=el('table','ag-record-table');
      const header=table.createTHead().insertRow();
      header.append(el('th','','기록'));
      for(const [group] of groups) header.append(el('th','',group==='assisted'?'도움받은 판':'도움 없이 지킨 판'));
      const body=table.createTBody();
      function row(name,values,format) {
        if(values.every(value=>value==null)) return;
        const line=body.insertRow();
        const heading=el('th','',name);heading.scope='row';line.append(heading);
        for(const value of values) line.append(el('td','',value==null?'—':format(value)));
      }
      for(let i=0;i<5;i++) row((i+1)+'장',groups.map(([,r])=>r.times[i]),clock);
      row('전체 시간',groups.map(([,r])=>r.total),clock);
      row('끝없는 숲',groups.map(([,r])=>r.endless || null),wave=>'웨이브 '+wave);
      panel.append(table);
    } else panel.append(el('p','','첫 장을 지키면 여기에 기록이 남아요.'));
    back(title);focus();
  }
  function receivedCard(r) {
    open('received','숲에서 온 기록');
    panel.prepend(art('hero'));
    panel.append(el('p','',(r.n || '다람쥐 대장')+'의 수비 기록이에요.'));
    const grid=el('div','ag-stats');
    statPair(grid,'처치',number(r.k));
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
      for(const h of HOWTO) list.append(entry(h.icon,h.title,h.body));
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
      const [name,...details]=eliteIntro().split(' · ');
      list.append(entry('elite',name,details.join(' · ')));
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
    input.autocomplete='off';
    commitNickname=()=>{
      if(input.value!==settings.nick) setting('nick',input.value);
      input.value=settings.nick;
    };
    input.onchange=commitNickname;
    nick.append(input);form.append(q,nick);
    panel.append(form);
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
      card.style.setProperty('--deal',i*110+'ms');
      card.append(el('small','ag-rarity',rarityName[p.rarity]),art(family || perkImages[p.id] || 'acorn'),el('b','',p.name),el('span','',p.desc));
      cards.append(card);
    });
    const reroll=button('다시 뽑기 ('+s.perks.rerolls+')',()=>command({type:'reroll',offerId:offer.id}),'ag-secondary ag-reroll');
    reroll.setAttribute('aria-keyshortcuts','R');
    reroll.append(el('kbd','','R'));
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
    const bear=lossReason==='boss';
    open('lost',bear?'곰이 곳간에 닿았어요':'곳간이 비었어요');
    panel.prepend(art(bear?'bear':'barn'));
    panel.append(el('p','','괜찮아요, 다시 지켜 봐요!'));
    if(leaks.size) {
      const top=[...leaks].sort((a,b)=>b[1]-a[1]).slice(0,3);
      const advice=el('section','ag-loss-advice');
      advice.append(el('h3','','이번에 놓친 친구'));
      for(const [id,count] of top) {
        const enemy=ENEMIES[id],row=el('div','ag-loss-row');
        row.append(art(id),el('b','',enemy.name+' · '+count+'마리'),el('span','',enemy.counter));
        advice.append(row);
      }
      panel.append(advice);
    }
    const endless=s.mode==='endless';
    if(endless) {
      panel.append(el('b','','끝없는 숲 · 웨이브 '+currentEndless(s)),button('기록 자랑하기',share));
    }
    const restart=()=>command({type:'retry',from:'chapter'});
    const retryWave=goButton('이번 웨이브 다시',()=>command({type:'retry',from:'wave'}));
    if(!endless) retryWave.append(el('small','','곳간을 절반까지 채워 드려요'));
    panel.append(retryWave,
      button(endless?'처음부터 다시':'이 장 처음부터',endless?()=>{
        open('restartEndless','끝없는 숲을 처음부터 다시 할까요?');
        panel.append(el('p','','웨이브 1부터 다시 시작해요.'),goButton('돌아가기',()=>lost(s)),
          button('처음부터 다시',restart,'ag-danger-btn'));
        focus();
      }:restart),button('제목 화면',()=>menu({action:'title'}),'ag-secondary'));focus();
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
      statPair(grid,'가장 긴 연속 처치',number(s.stats.bestCombo)+' 연속');
    }
    panel.append(grid);
    if(final) {
      const splits=el('div','ag-splits');
      s.stats.chapterTimes.forEach((t,i)=>{
        const family=mvp.chapters[i+1]?.family;
        const winner=Object.hasOwn(TOWERS,family)?' · '+TOWERS[family].name:'';
        splits.append(el('span','',(i+1)+'장 '+clock(t)+winner));
      });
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
    if(final) endlessButtons(endlessSave(),()=>result(s,true));
    else panel.append(goButton('다음 장으로',()=>command({type:'nextChapter'})));
    panel.append(button('기록 자랑하기',share));
    if(final) panel.append(button('축제 다시 보기',()=>{menu({action:'replayFinale'});festivalLeft=festivalSeconds;festival(s);}));
    if(final) panel.append(button('제목 화면',()=>menu({action:'title'}),'ag-secondary'));
    focus();
  }
  function festival(s) {
    open('festival','도토리 축제');
    panel.append(button('건너뛰기',()=>{festivalLeft=0;result(s,true);},'ag-secondary'));
    focus();
  }
  function sync(s,dt=0) {
    if(titleData || paused || !s) return;
    if(celebrationLeft>0 && (s.phase==='chapterClear' || s.suspended?.phase==='chapterClear')) {
      celebrationLeft=Math.max(0,celebrationLeft-dt);
      if(celebrationLeft>0) {
        if(screen!=='celebration') {open('celebration',s.chapter+'장을 지켰어요!');focus();}
        return;
      }
    }
    if(s.phase==='perk' && s.perks.offer) {
      if(screen!=='perk' || offerId!==s.perks.offer.id) perks(s);
    } else if(s.phase==='chapterIntro') {if(screen!=='intro') intro(s);}
    else if(s.phase==='lost') {if(screen!=='lost' && screen!=='restartEndless') lost(s);}
    else if(s.phase==='victory') {
      if(screen==='replaceEndless') return;
      festivalLeft=Math.max(0,(festivalLeft ?? festivalSeconds)-dt);
      if(festivalLeft>0) {if(screen!=='festival') festival(s);}
      else if(screen!=='victory') result(s,true);
    } else if(s.phase==='chapterClear') {
      if(screen!==s.phase) result(s,false);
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
      if(titleData) {title();return;}
      if(state()?.phase==='victory') return;
      if(screen==='restartEndless') lost(state());
      else if(paused && screen==='pause') menu({action:'resume'});
      else if(paused) pause();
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
    updateTitle(data) {
      titleData=data;
      if(screen==='title' || screen==='replaceStory' || screen==='replaceEndless') title();
    },
    hideTitle() {titleData=null;overlay.classList.remove('ag-cover');close();},
    setLogo(url) {logo=typeof url==='string'?url:'';if(screen==='title') panel.querySelector('.ag-brand').replaceWith(displayLogo());},
    setPaused(on) {if(!!on===paused || titleData) return;paused=!!on;if(paused) pause();else {close();sync(state());}},
    recordLeak(id) {if(ENEMIES[id]) leaks.set(id,(leaks.get(id) || 0)+1);},
    recordLoss(reason) {lossReason=reason;},
    chapterStart() {chapterDetail=null;leaks.clear();lossReason=null;},
    chapterClear(e) {chapterDetail=e;celebrationLeft=1.2;},
    reset() {chapterDetail=null;festivalLeft=null;celebrationLeft=0;lossReason=null;leaks.clear();if(!titleData){paused=false;close();}}
  };
}
