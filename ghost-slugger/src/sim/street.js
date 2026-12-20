// A district is ONE World. Everything, including a thrown body or a lit fuse,
// keeps its world co-ordinates while the camera rolls into the following pack.
import { dismount,updateMounts } from './haetae.js'
import { World, LEFT } from './world.js'
import { VW, Rng, clamp } from '../core/util.js'
import { STAGES } from '../data/stages.js'
import { ENEMIES, AFFIXES } from '../data/enemies.js'
import { CAST, ROUTES } from '../data/route.js'
import { rankRoom } from './arcade.js'
import { rulesFor } from './boss.js'
import { fieldItem, selectLoot } from './street-loot.js'

const DIST = { pursuit: 520, ride: 640, raid: 330, hold: 375, duel: 395, mid: 405 }
const RANGED = new Set(['gungsu','dokbi','jeoseung','blossom','razorfan','stoker','mudang'])
const ROOF = new Set(['geomi','talgwi','yeou','ssanggeom','crow','redmask','twin','wolf'])
const AFFIX = Object.keys(AFFIXES)
const isLive = e => !e.dead && !e.ally && !e.gone

export function makeStreet(run) {
  const {stage,seed,gate} = run
  const st = STAGES[stage]
  let x=0
  const blocks = ROUTES[stage].map((part,index) => {
    const {name,formation,plate,leader,beat,fixture}=part
    const rng=new Rng((seed ^ (stage*104729+index*1299709+3))>>>0)
    const opener = stage===0 && index===0
    const at=x
    x+=DIST[beat]
    const waves=formation.split(' ').map((s,i,all)=>{
      const close=i===all.length-1
      const lanes=rng.shuffle([0,2,1,3])
      const list = Array.from(s,(code,j)=>{
        const type=CAST[code.toLowerCase()]
        if (opener && !i) return {type, side:'R', slot:j}
        const rear=code===code.toUpperCase()
        const lane=lanes[j]
        const side=rear?'L':
          j>0 && ROOF.has(type) && rng.chance(beat==='raid'?0.46:0.09)?'T':
          j>0 && type!=='rider' && rng.chance(beat==='raid'?0.32:0.12)?'B':'R'
        const delay=(j*(beat==='pursuit'?0.47:beat==='ride'?0.4:0.29))+(rear?0.22:0)
        const elite=!leader && !opener && close && j===0 && (gate>=6 || index%3===1)
        const affix=!opener && (elite || rng.chance(0.025+stage*0.014+(gate>=6?0.07:0))) ? [rng.pick(AFFIX)] : []
        return {type,side,lane,delay,affix,elite}
      })
      if (close && leader) list.unshift({type:leader, elite:true, bounty:true,side:'R',delay:0})
      return {list, next:leader && i===all.length-2 ? 1 : (opener && !i ? 1 : 2)}
    })
    // Props are placed in the same view as their pack. A fixture has its
    // own timer; it never buys a round of forced invincibility or a screen.
    return {kind:'fight',index,stage,name,seed:rng.s,plate,beat,leader,at,end:x,
      opener,waves,par:(leader?44:32)+stage*3, cost:formation.replaceAll(' ','').length,
      gims:[fixture],limit:opener?5:beat==='raid' || beat==='hold' ? 7 : 6}
  })
  const rng=new Rng((seed ^ (stage*6413+109328))>>>0)
  blocks.push({kind:'boss',stage,index:blocks.length,name:ENEMIES[st.boss].name,plate:st.bossPlate,
    at:x,end:x,beat:'boss',seed:rng.s,rule:rng.pick(rulesFor(st.boss)),waves:[{list:[{type:st.boss,side:'R'}]}]})
  return blocks
}

export class StreetWorld extends World {
  constructor(run) {
    const blocks=makeStreet(run)
    super(run,blocks[0])
    this.blocks=blocks
    this.mounts=[]
    this.belt={index:0,gate:0,checkpoint:0,started:0,firstFrame:0,cleared:0}
    this.cap.melee+=1
    this.left=LEFT
    this.right=VW-LEFT
    this.floor=[194,262]
    this.player.y=228
    this.enterBlock(0)
  }
  get roomL(){return this.cam.x}
  get roomR(){return this.cam.x+VW}
  setupProps(){
    // World calls this in its constructor, before there is a street.
    if(!this.belt) return
    const prev=this.props
    this.props=[]
    super.setupProps()
    if(!this.arena) for(const k of this.props) {
      k.x=this.cam.x+Math.round(70+(k.x-60)*0.66)
      if(!k.gim && this.room.beat==='raid') k.kind='drum'
    }
    this.props.unshift(...prev.filter(k=>!k.gone && k.x>=this.cam.x-20))
  }
  rollDrop(){
    // A slow stretch may have a lunchbox. Most of the stock is meant to be thrown.
    const r=this.rng.next()
    return r<0.18?'rice':r<0.22?'chicken':r<0.32?'soda':r<0.55?'coins':r<0.95?'item':r<0.99?'card':'toad'
  }
  enterBlock(index) {
    const b=this.belt
    this.run.pos=b.index=index
    const room=this.room=this.blocks[index]
    this.plate=room.plate
    this.arena=room.kind==='boss'
    this.wave=-1
    this.gimArea=-1
    this.area=0
    this.foe=null
    this.target=null
    this.setupProps()
    b.started=this.time
    b.firstFrame=this.frames||0
    b.gate=room.at
    b.checkpoint++
    b.loot=selectLoot(this)
    b.count=0
    b.startStats={...this.stats}
    b.open=false
    if(this.arena) {
      this.bossStart=this.time
      this.run.homers+=this.stats.homer
      this.run.perfects+=this.stats.perfect
      for(const k in this.stats) this.stats[k]=0
      this.stats.noHit=true
      this.bossLeft=false
      this.sfx('warn')
      b.warning=2.3
      this.player.shield=this.b.has.has('bell')?1:this.player.shield
    }
    if(index>0) {
      this.phase='fight'
      this.phaseT=0
      this.nextWave()
    }
  }
  nextWave(){
    super.nextWave()
    const b=this.belt, r=this.room
    const motion=r.beat==='ride'||r.beat==='pursuit'
    const progress=(this.wave+1)/r.waves.length
    b.gate=r.at+(r.end-r.at)*progress*(motion?0.94:0.72)
    this.run.streetProgress=b.index+this.wave/r.waves.length
  }
  spawn(q){
    const st=this.room
    if(q.lane!=null) q.y=this.floor[0]+6+q.lane*18+this.rng.range(-2,2)
    const e=super.spawn(q)
    if(!e.def.boss){
      e.speed*=st.beat==='pursuit'?1.24:1.14
      e.cd*=0.64
      if(!q.slot && !st.opener && this.stage>0) e.tellMul*=0.96
      if(q.side==='R' && !e.approach && !RANGED.has(e.type)) e.vx=-e.speed
    }
    return e
  }
  updateCamera(dt){
    const c=this.cam,b=this.belt,p=this.player
    // Follow the slugger at 42% of the screen. Never rewind or push the
    // player out of the frame, even on a back throw or a knock-down.
    const lead=VW*0.42
    const tx=clamp(p.x-lead,c.x,b.gate)
    let scroll=Math.min(tx-c.x,dt*300,(tx-c.x)*dt*10)
    if(tx-c.x<0.45) scroll=tx-c.x
    c.x+=scroll
    this.left=c.x+LEFT
    this.right=c.x+VW-LEFT
    this.props=this.props.filter(k=>k.x>=c.x-45 || k.fly)
    // A stationary item has to remain within pickup distance while visible.
    // Leave abandoned equipment behind instead of towing it along with us.
    this.items=this.items.filter(k=>k.x>=this.left-7 || k.fly || k.lit!=null)
    if(this.mounts.length||p.ride)updateMounts(this,dt)
    for (const k of this.pickups) if(k.x<c.x-10)k.magnet=true
    if(b.warning>0)b.warning-=dt
    if(this.arena && this.boss) this.run.streetProgress=b.index+1-this.boss.hp/this.boss.max
  }
  finishBlock(){
    const b=this.belt,run=this.run,stats={}
    for(const k in this.stats) stats[k]=this.stats[k]-(b.startStats[k]||0)
    stats.noHit=!stats.hurt
    const {rank,bonus}=rankRoom({stats,b:this.b,room:this.room,time:this.time-b.started})
    run.ranks.push(rank)
    if(rank==='S' && this.stage>=3) run.tick('srank','srank')
    this.score(bonus,true)
    if(this.room.leader)run.eliteWins++
    run.roomsCleared++
    b.cleared++
    b.open=true
    b.gate=this.room.end
    if(this.b.has.has('bento') && b.index%2===0) this.heal(6)
    for(const k of this.pickups) k.magnet=true
    if(b.loot) this.fieldDrop(this.player.x+38,this.player.y)
    this.endCombo()
    this.phase='go'
    this.phaseT=0
  }
  director(dt){
    const p=this.player,b=this.belt,r=this.room
    if(this.phase==='intro'|| this.arena) return super.director(dt)
    if(p.dying||p.hp<=0)return
    if(this.phase==='go'){
      // A new pack runs in as the road comes into view; no edge trigger,
      // walk script, camera reset, pause, score tally or screen cut.
      if(this.cam.x>=r.end-0.5) {
        this.cam.x=r.end
        this.enterBlock(b.index+1)
      }
      return
    }
    let live=this.enemies.filter(isLive)
    let places=r.limit-live.length
    if(places>0) {
      for(const q of this.queue) q.delay-=dt
      for(let i=0; i<this.queue.length && places>0;i++){
        const q=this.queue[i]
        if(q.delay>0 || (RANGED.has(q.type) && live.filter(e=>RANGED.has(e.type)).length>=2 && live.length>2)) continue
        live.push(this.spawn(q))
        places--
        this.queue.splice(i--,1)
      }
    }
    if(this.queue.length) return
    const last=this.wave>=r.waves.length-1
    if(!last && live.length<=r.waves[this.wave].next) this.nextWave()
    if(last && !live.length) this.finishBlock()
    // All but a couple of pursuers are down: let the player carry them
    // into the next formation. Boss gates and lieutenants must be cleared.
    else if(last && live.length<=2 && !r.leader && b.index<this.blocks.length-2 && !live.some(e=>e.bounty)){
      b.gate=r.end
      if(this.cam.x>=r.end-0.5) {
        this.finishBlock()
        this.enterBlock(b.index+1)
      }
    }
  }
  hit(e,info) {
    // A launcher, a throw or a home run unseats the cavalry in one blow.
    if(e.type==='rider' && (info.breaks || info.launch || info.kind==='fly')) {
      return super.hit(e,{...info,dmg:Math.max(info.dmg,e.max+1)})
    }
    return super.hit(e,info)
  }
  kill(e,info) {
    if(e.dead) return
    const b=this.belt
    b.count++
    dismount(this,e)
    super.kill(e,info)
    if(b.loot && (e.bounty || (!this.room.leader && b.count>=8))) this.fieldDrop(e.x,e.y)
  }
  fieldDrop(x,y) {
    this.drop(clamp(x,this.left,this.right),y,'seal')
    this.pickups.at(-1).loot=this.belt.loot
    this.belt.loot=null
  }
  takeFieldItem(k) {return fieldItem(this,k)}
  spendCoins(){
    const fee=this.run.gate>=2?150:120
    // No shop breaks up a rush. Loose coins fill the spirit meter in sets.
    if(this.run.coins>=fee && this.player.sp<=250){
      this.run.coins-=fee
      this.spirit(50)
      this.sfx('power')
      this.belt.coinAt=this.time
    }
  }
}
