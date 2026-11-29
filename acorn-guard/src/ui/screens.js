import {CHAPTERS,HERO_SKILLS,newChapterSkills} from '../data/chapters.js';
import {TOWERS,TOWER_ORDER} from '../data/towers.js';
import {ENEMIES} from '../data/enemies.js';
import {HOWTO,STORY,ENEMY_INTRO} from '../data/text.js';
import {WAVES} from '../data/waves.js';
import {PERKS} from '../data/perks.js';
import {art,button,el,number} from './dom.js';
import {clock,records,receivedRecord,runRecord,shareRecord} from './share.js';
import {ENDLESS} from '../data/constants.js';
import {THREATS,THREAT_NAMES,THREAT_LONG,THREAT_ICONS,roles,strongLine,weakLine,threatExamples} from './counters.js';
import {ownedCards} from './perk-effects.js';
import {chapterBrief,endlessBrief} from './briefing.js';
import {openRoads,secondRoadStage} from './roads.js';

export const eliteIntro=()=>ENEMY_INTRO.elite || '왕관 쓴 정예 · 네 배 튼튼해요 · 도토리도 세 배예요';
export const currentEndless=s=>s.endless.current ?? Math.max(0,s.wave.latest-ENDLESS.offset);

const perkById=new Map(PERKS.map(p=>[p.id,p]));
const traits={fast:'빠름',swarm:'떼',flying:'하늘',hidden:'숨어 옴',armored:'갑옷',rolling:'구르기',healer:'회복',transform:'변신',thief:'도둑',event:'황금 친구',boss:'보스'};
const rarityName={common:'보통',rare:'귀함',epic:'전설'};
const settingNames={sound:'소리',music:'음악',shake:'흔들림',flash:'번쩍임',vibrate:'진동'};
const perkImages={allDmg:'sling',allRange:'sniper',heroDmg:'hero',magnet:'acorn',speed:'hero',auraRange:'hero',waveBonus:'tree',discount:'market',wetShock:'shroom',shatter:'freeze',plague:'hornet',shrapnel:'burst',mark:'owl',cheer:'hero',ultCharge:'ult',acornValue:'acorn',goldChance:'goldtree',crit:'sniper',chainPop:'burst',bossHunter:'bear',doubleShot:'rapid',blessing:'leaf',goldenAcorn:'goldtree'};
// Honey cards (§20.18) arrive with the sim's ids; recognise them by id or stat.
function perkArt(id) {
  const card=perkById.get(id);
  const family=card?.tags?.find(t=>TOWERS[t]);
  if(family) return family;
  if(perkImages[id]) return perkImages[id];
  const key=id+' '+(card?.effect?.stat || '');
  if(/honey/i.test(key)) return /cd|cool|fast|quick|speed/i.test(key)?'honeyFast':'honeyWide';
  return card?.effect?.kind==='heroStat' ? 'hero' : 'acorn';
}
// offer: the sim's offer card ({ id, owned, max }); its counts win over the local data.
function stackLine(offer,owned) {
  const id=offer.id,card=perkById.get(id);
  if(!card || card.fallback || card.effect?.kind==='instant') return '바로 받아요';
  const max=Number.isFinite(offer.max) ? offer.max : card.max ?? 1;
  const have=Number.isFinite(offer.owned) ? offer.owned : owned.find(o=>o.id===id)?.stacks ?? 0;
  return '가진 것 '+have+'/'+max+'→'+Math.min(max,have+1)+'/'+max;
}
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
  let celebrationLeft=0,lossReason=null,briefAt=0;
  const leaks=new Map();
  const panel=el('section','ag-panel');
  panel.tabIndex=-1;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  overlay.append(panel);overlay.hidden=true;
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
      if(save) c.append(el('small','','('+save.chapter+'스테이지 · 웨이브 '+(save.waveIndex+1)+'부터)'));
      c.dataset.initial='';panel.append(c);
    }
    const forest=titleData?.endless;
    if(forest?.unlocked) endlessButtons(forest.save,title);
    const best=records().fair;
    const r=button('이 기기 기록',recordBook,'ag-secondary');
    const cleared=best.times.filter(t=>t!=null).length;
    if(best.total!=null) r.append(el('small','','전체 시간 · '+clock(best.total)));
    else if(best.endless) r.append(el('small','','끝없는 숲 · 웨이브 '+best.endless));
    else if(cleared) r.append(el('small','','스테이지 '+cleared+'/'+CHAPTERS.length+' 클리어'));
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
    const progress=endless?'웨이브 '+save.wave:save?save.chapter+'스테이지 웨이브 '+(save.waveIndex+1):'이야기';
    open(endless?'replaceEndless':'replaceStory',endless?'끝없는 숲을 새로 시작할까요?':'이야기를 새로 시작할까요?');
    panel.append(el('p','','저장해 둔 '+progress+' 기록이 새 판으로 바뀌어요.'),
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
      for(let i=0;i<CHAPTERS.length;i++) row('스테이지 '+(i+1),groups.map(([,r])=>r.times[i]),clock);
      row('전체 시간',groups.map(([,r])=>r.total),clock);
      row('끝없는 숲',groups.map(([,r])=>r.endless || null),wave=>'웨이브 '+wave);
      panel.append(table);
    } else panel.append(el('p','','첫 스테이지를 클리어하면 여기에 기록이 남아요.'));
    back(title);focus();
  }
  function receivedCard(r) {
    open('received','숲에서 온 기록');
    panel.prepend(art('hero'));
    panel.append(el('p','',(r.n || '다람쥐 대장')+'의 수비 기록이에요.'));
    const grid=el('div','ag-stats');
    statPair(grid,'처치',number(r.k));
    r.t.forEach((t,i)=>statPair(grid,'스테이지 '+(i+1),clock(t)));
    if(r.t.length) statPair(grid,'전체 시간',clock(r.t.reduce((a,b)=>a+b,0)));
    if(r.w) statPair(grid,'끝없는 숲',r.w+' 웨이브');
    panel.append(grid,el('small','',r.f?'도움 없이 지켰어요':'도움받은 기록이에요'),goButton('숲으로 가요',title));focus();
  }
  function pause() {
    open('pause','잠깐 쉬어요');
    panel.prepend(art('leaf'));
    const count=(state()?.perks?.owned || []).length;
    const cards=button('내 카드',myCards);
    cards.append(el('small','',count?count+'장 · 이 판 내내 적용돼요':'아직 고른 카드가 없어요'));
    panel.append(goButton('계속하기',()=>menu({action:'resume'})),cards,button('스테이지 안내 다시 보기',()=>briefing(state(),true)),
      button('하는 법 · 상성표 · 도감',()=>guide('how')),button('설정',preferences),
      button('처음부터',confirmRestart),button('제목 화면',()=>menu({action:'title'}),'ag-secondary'));
    focus();
  }
  // "내 카드": every owned defence card with its stacks and combined effect (§20.14).
  function myCards() {
    open('cards','내 카드');
    panel.append(el('p','ag-perk-note','고른 카드는 이 판이 끝날 때까지 계속 적용돼요. 스테이지가 바뀌어도 그대로예요.'));
    const owned=ownedCards(state());
    const list=el('div','ag-book-list');
    if(!owned.length) list.append(el('p','','레벨이 오를 때마다 카드를 한 장씩 골라요.'));
    for(const c of owned) {
      const row=entry(perkArt(c.id),c.name+(c.stacks>1?' ×'+c.stacks:''),c.effect || perkById.get(c.id)?.desc || '');
      row.classList.add('ag-card-entry',c.rarity);
      row.append(el('small','ag-traits',rarityName[c.rarity]+' · '+c.stacks+'/'+c.max+(c.stacks>=c.max?' · 다 모았어요':'')));
      list.append(row);
    }
    panel.append(list);back(pause);focus();
  }
  // 상성표: towers × threats (§20.1). ◎ strong, × weak, blank = ordinary.
  function counterChart(list) {
    const s=state(),unlocked=s?.unlocked || [];
    const table=el('table','ag-counter-table');
    const caption=el('caption','','초소마다 잘 잡는 적과 못 잡는 적이 달라요');
    table.append(caption);
    const head=table.createTHead().insertRow();
    head.append(el('th','','초소'));
    for(const threat of THREATS) {
      const th=el('th');th.scope='col';th.title=THREAT_LONG[threat];
      th.append(art(THREAT_ICONS[threat]),el('span','',THREAT_NAMES[threat]));head.append(th);
    }
    const body=table.createTBody();
    for(const family of TOWER_ORDER) {
      const t=TOWERS[family],r=roles(family),line=body.insertRow();
      const name=el('th');name.scope='row';
      name.append(art(family),el('span','',t.name));
      if(r.support) name.append(el('small','',r.support));
      if(s && !unlocked.includes(family)) {line.classList.add('locked');name.append(el('small','',t.unlockChapter+'스테이지에 열려요'));}
      line.append(name);
      for(const threat of THREATS) {
        const good=r.strong.includes(threat),bad=r.weak.includes(threat);
        const cell=el('td',good?'good':bad?'weak':'',good?'◎':bad?'×':'');
        cell.setAttribute('aria-label',THREAT_LONG[threat]+' '+(good?'잘 잡아요':bad?'잘 못 잡아요':'보통이에요'));
        line.append(cell);
      }
    }
    list.append(table,el('small','ag-legend','◎ 잘 잡아요 · × 잘 못 잡아요 · 빈칸은 보통이에요'));
    for(const threat of THREATS) {
      const best=TOWER_ORDER.filter(f=>roles(f).strong.includes(threat)).map(f=>TOWERS[f].name).join(', ');
      list.append(entry(THREAT_ICONS[threat],THREAT_LONG[threat],threatExamples(threat).join(' · ')+(best?' — '+best:'')));
    }
  }
  function guide(which) {
    tab=which;open('guide','수비대 안내서');
    const tabs=el('nav','ag-tabs');
    tabs.setAttribute('aria-label','안내서 목록');
    for(const [k,name] of [['how','하는 법'],['counter','상성표'],['tower','초소 도감'],['enemy','친구 도감']]) {
      const b=button(name,()=>guide(k),k===tab?'selected':'');
      b.setAttribute('aria-pressed',String(k===tab));
      if(k===tab) b.dataset.initial='';
      tabs.append(b);
    }
    panel.append(tabs);
    const list=el('div','ag-book-list');
    if(which==='how') {
      for(const h of HOWTO) list.append(entry(h.icon,h.title,h.body));
      // How long the run is and where the animals come from, counted from the data.
      const perStage=WAVES[0]?.length,even=perStage>0 && WAVES.every(w=>w.length===perStage),second=secondRoadStage();
      list.append(entry('barn','스테이지와 웨이브','스테이지는 모두 '+CHAPTERS.length+'개예요. 스테이지마다 웨이브'+
          (even?' '+perStage+'개':'')+'를 막으면 클리어! 마지막 웨이브에는 보스가 와요.'+
          (second?' '+second+'스테이지부터는 굴 두 곳에서 함께 몰려와요.':'')),
        entry('rush','숲의 기세','적을 굴 가까이에서 일찍 막을수록 숲의 기세가 올라요. 기세가 오르면 적이 더 튼튼해지고 도토리도 더 줘요. 곳간 앞까지 밀리면 다시 가라앉아요.'));
      list.append(entry('honey','끈끈이 꿀단지','꿀단지 버튼이나 F를 눌러요. 대장 앞 무리에 꿀을 쏟아 잠깐 느리게 해요. 하늘 적도 날개가 끈적여요.'),
        entry('target','겨냥 바꾸기','초소 판의 겨냥 버튼이나 T로 곳간 앞 적 · 체력 큰 적 · 초소 곁 적 · 곳간에서 먼 적 중에서 골라요.'),
        entry('evolve','수비 카드','고른 카드는 이 판이 끝날 때까지 계속 적용돼요. 멈춤 화면의 내 카드에서 합친 효과를 봐요.'),
        entry('hero','키보드로 조작해요','WASD·방향키로 걸어요. 1~8로 짓고 Q·E로 갈래를 골라요. T로 겨냥하고 X를 꾹 눌러 팔아요. Enter·N으로 불러요. 기술이 열리면 F로 꿀단지, C로 나팔, Space로 폭격, V로 통나무를 써요. Tab은 지도, Esc·P는 멈춤이에요.'));
    } else if(which==='counter') counterChart(list);
    else if(which==='tower') {
      for(const family of TOWER_ORDER) {
        const t=TOWERS[family],row=entry(family,t.name,t.role),r=roles(family);
        if(r.strong.length || r.weak.length) {
          const chips=el('div','ag-roles');
          if(r.strong.length) chips.append(el('span','good',strongLine(r.strong)));
          if(r.weak.length) chips.append(el('span','weak',weakLine(r.weak)));
          row.append(chips);
        }
        for(const b of Object.values(t.branches)) {
          const branch=el('div','ag-book-branch');branch.append(art(b.id),el('span','',b.name+' · '+b.desc));
          // A branch that changes the family's matchups (D1) says so in its own words.
          const own=family!=='tree' && (b.strong || b.weak) ? roles(family,null,b.id) : null;
          if(own && (own.strong.join()!==r.strong.join() || own.weak.join()!==r.weak.join())) {
            const chips=el('span','ag-roles');
            if(own.strong.length) chips.append(el('span','good',strongLine(own.strong)));
            if(own.weak.length) chips.append(el('span','weak',weakLine(own.weak)));
            branch.append(chips);
          }
          row.append(branch);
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
    // Most common/rare cards stack to 3 and epics to 1, but honey cards stop at 2 (D11): each card says its own limit.
    panel.append(el('p','ag-perk-note','이 판 끝까지 계속 적용돼요 · 겹치면 효과가 더해져요'));
    const cards=el('div','ag-perk-deck');
    const owned=s.perks.owned || [];
    offer.cards.forEach((p,i)=>{
      const card=button('',()=>command({type:'pickPerk',offerId:offer.id,index:i}),'ag-perk-card '+p.rarity);
      card.style.setProperty('--deal',i*110+'ms');
      card.append(el('small','ag-rarity',rarityName[p.rarity]),art(perkArt(p.id)),el('b','',p.name),el('span','',p.desc),
        el('small','ag-stacks',stackLine(p,owned)));
      cards.append(card);
    });
    const reroll=button('다시 뽑기 ('+s.perks.rerolls+')',()=>command({type:'reroll',offerId:offer.id}),'ag-secondary ag-reroll');
    reroll.setAttribute('aria-keyshortcuts','R');
    reroll.append(el('kbd','','R'));
    reroll.disabled=s.perks.rerolls<1;panel.append(cards,reroll);focus();
  }
  function startChapter() {
    // A double tap on the button that led here must not dismiss the briefing unread.
    if(performance.now()-briefAt<350 || state()?.phase!=='chapterIntro') return;
    command({type:'skipIntro'});sync(state());
  }
  // Stage briefing: which animals come (out of which burrow, once two are open), the bosses and what
  // works on them. At a stage start only its button begins the stage (the sim holds the intro);
  // `review` is the read-only copy from the pause menu.
  function briefing(s,review=false) {
    const endless=s.mode==='endless',ch=CHAPTERS[s.chapter-1] ?? {},roadsOpen=openRoads(s);
    const brief=endless?endlessBrief(s):chapterBrief(s.chapter,roadsOpen);
    open(review?'brief':'intro',endless?'끝없는 숲':'스테이지 '+s.chapter+' · '+ch.name);
    panel.classList.add('ag-briefing');briefAt=performance.now();
    const body=el('div','ag-brief-body');
    const head=text=>body.append(el('h3','ag-subheading',text));
    body.append(el('p','',endless?'숲이 끝없이 몰려와요. 몇 웨이브까지 버틸 수 있을까요?':STORY.chapters[s.chapter-1]?.intro ?? ''));
    if(!endless) for(const id of newChapterSkills(s.chapter)) {
      const {name,tip}=HERO_SKILLS[id];
      body.append(el('p','ag-brief-tip','새 기술: '+name+' · '+tip));
    }
    // A burrow that opens beside an older one gets one line of its own, like a new skill.
    for(const side of brief.opened) {
      const tip=el('p','ag-brief-tip ag-brief-burrow');
      tip.append(art('burrow'),'새 굴: '+side+' 굴 · 이제 '+(roadsOpen.length>2?'여러 굴':'양쪽')+'에서 몰려와요');
      body.append(tip);
    }
    if(brief.roads.length) {
      // One open burrow needs no name; with two, every row says which burrow its animals leave.
      const named=brief.roads.some(r=>r.burrow);
      head(endless?'다음 웨이브에 오는 동물':named?'굴마다 오는 동물':'이번 스테이지에 오는 동물');
      const roads=el('div','ag-roads');
      for(const r of brief.roads) {
        const block=el('div','ag-road'+(r.isNew?' new':''));
        if(r.burrow) {
          const sign=el('b','ag-road-sign'),arrow=art('arrow');
          arrow.dataset.side=r.side;
          sign.append(arrow,r.burrow);block.append(sign);
          if(r.isNew) block.append(el('small','ag-tag','새 굴'));
          if(r.busiest) block.append(el('small','ag-tag busy','더 붐벼요'));
        }
        for(const a of r.animals) {
          const chip=el('span','ag-face');
          chip.append(art(a.id),a.name);
          if(a.isNew) chip.append(el('small','','새 동물'));
          block.append(chip);
        }
        roads.append(block);
      }
      body.append(roads);
    }
    if(brief.bosses.length) {
      // A finale can bring two or three bosses at once: one heading, then a row for each.
      const when=b=>b.last?'마지막 웨이브':'웨이브 '+b.wave;
      const together=brief.bosses.length>1 && brief.bosses.every(b=>b.wave===brief.bosses[0].wave);
      if(together) head(when(brief.bosses[0])+' · 보스 '+brief.bosses.length+'마리');
      for(const b of brief.bosses) {
        const row=el('div','ag-brief-boss');
        row.append(art(b.id),el('b','',[together?'':when(b),b.name,b.burrow].filter(Boolean).join(' · ')),el('small','',b.tip));
        body.append(row);
      }
    }
    if(brief.animals.length) {
      head('이렇게 막아요');
      const list=el('div','ag-brief-list');
      for(const a of brief.animals) {
        const row=el('div','ag-brief-row'),notes=el('span','ag-brief-notes');
        if(a.good) notes.append(el('span','good','잘 듣는 초소: '+a.good));
        if(a.bad) notes.append(el('span','weak',a.bad));
        if(a.tip) notes.append(el('span','',a.tip));
        row.append(art(a.id),el('b','',a.name),notes);list.append(row);
      }
      body.append(list);
    }
    const unlock=endless?[]:(ch.unlock ?? []).filter(family=>TOWERS[family]);
    if(unlock.length) {
      head('새 초소');
      const list=el('div','ag-brief-list ag-brief-towers');
      for(const family of unlock) {
        const t=TOWERS[family],row=el('div','ag-brief-row'),notes=el('span','ag-brief-notes');
        notes.append(el('span','',t.desc ?? t.role));
        row.append(art(family),el('b','',t.name),notes);list.append(row);
      }
      body.append(list);
    }
    if(!endless && s.chapter<=2) {
      const tip=el('p','ag-brief-tip');
      tip.append(art('tree'),'도토리 나무는 울타리 친 나무 터에만 심어요');body.append(tip);
    }
    panel.append(body,goButton(review?'닫기':endless?'시작!':'스테이지 시작!',review?pause:startChapter));focus();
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
      button(endless?'처음부터 다시':'이 스테이지 처음부터',endless?()=>{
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
    open(final?'victory':'chapterClear',final?'도토리 축제가 열렸어요!':'스테이지 '+s.chapter+' 클리어!');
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
        splits.append(el('span','','스테이지 '+(i+1)+' '+clock(t)+winner));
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
    else panel.append(goButton('다음 스테이지로',()=>command({type:'nextChapter'})));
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
        if(screen!=='celebration') {open('celebration','스테이지 '+s.chapter+' 클리어!');focus();}
        return;
      }
    }
    if(s.phase==='perk' && s.perks.offer) {
      if(screen!=='perk' || offerId!==s.perks.offer.id) perks(s);
    } else if(s.phase==='chapterIntro') {if(screen!=='intro') briefing(s);}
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
    const briefed=screen==='intro' || screen==='brief';
    const scroll=briefed && {ArrowDown:1,ArrowUp:-1,PageDown:5,PageUp:-5}[e.code];
    if(scroll) {e.preventDefault();panel.querySelector('.ag-brief-body').scrollBy(0,scroll*56);return;}
    if(e.repeat) {e.preventDefault();return;}
    // A focused button presses itself; anywhere else Enter and Space answer the briefing.
    if(briefed && ['Enter','NumpadEnter','Space'].includes(e.code) && !e.target.closest?.('button')) {
      e.preventDefault();
      if(screen==='intro') startChapter();else pause();
      return;
    }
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
