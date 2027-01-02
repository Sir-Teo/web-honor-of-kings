import {fork} from './unit.js'
import {manualHero} from './difficulty.js'
import {controlDuration} from './boots.js'
import {ramDistance,ramDuration,ramTravel,ramWidth,ramDepth,ramRecovery,
  magmaRadius,magmaMiddle,magmaCenter,magmaRecovery,magmaPull,magmaContact,
  tremorRadius,tremorCenter,tremorStart,tremorTravel,tremorSpeed,tremorRecovery,contacts,steeringTime} from './lian-po-timing.js'
import {markLaunch} from './control.js'
import {dist} from './kits.js'
import {destination} from './lu-bu.js'
import {open,travel} from './nav.js'
import {walkTime} from './movement.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {beginSweep,sweepPoint} from './dash-sweep.js'
import {ramMotion} from './assets/ram-motion.js'
import {lianPoActions} from './assets/lian-po-actions.js'
import {effectDamage,effectRate,healthValue} from './effect-values.js'

const {ram:burst,magma,tremor:fists,spiritHeal}=lianPoActions
const ramLaunch=burst.launch/1000,lastLaunch=fists.launch/1000
export const ramDamage=(rank,u)=>effectDamage(burst.damage,rank,bonus(u))
const magmaTier=d=>d<=magmaCenter+1e-8?2:d<=magmaMiddle+1e-8?1:0
export const magmaScale=d=>1+.5*magmaTier(d)
export const magmaLabel=scale=>scale===1?'1×':'≈'+scale+'×'
export function magmaDamage(rank,u,d){
  const tier=magmaTier(d),attack=bonus(u)
  let power=0
  for(let i=0;i<=tier;i++)power+=effectDamage(magma.damage[i],rank,attack)
  return power
}
export const magmaSlow=rank=>effectRate(magma.slow,rank)
export const magmaShield=(rank,u)=>healthValue(magma.shield,rank,u)
export const tremorDamage=(rank,u)=>effectDamage(fists.damage[0],rank,bonus(u))
export const spiritRecovery=u=>healthValue(spiritHeal,u.level-1,u)
export const spiritReduction=u=>u.spirit*.002
export const spiritSpeed=u=>u.spirit===100?.3:0
export function gainSpirit(u,amount,t){
  if(u.spirit===100)return
  u.spirit=Math.min(100,u.spirit+amount)
  if(u.spirit===100)u.fullSpiritAt=t
}

// Damage adds Spirit immediately, before the end-of-tick combat gain.
export function spiritContact(u,t){
  gainSpirit(u,8,t)
  u.combatUntil=advanceTime(t,5)
}

// Combat builds Spirit after this tick's contacts. Outside combat,
// each decay spends ten Spirit and pays a heal, even at low Spirit.
export function spiritTick(u,t,dt){
  if(t<u.combatUntil)gainSpirit(u,dt*8,t)
  else if(u.spirit>0&&!(u.decay>t)){
    u.spirit=Math.max(0,u.spirit-10)
    u.decay=advanceTime(t,.5)
    return spiritRecovery(u)
  }
  return 0
}

const ground=e=>e.kind!=='tower'&&e.kind!=='base'
const bonus=u=>u.bonus?.attack||0
const collision=(u,e)=>e.hero?e.max:u.max
export const ramPower=(base,u,e)=>base+burst.damage.maxHp/10000*collision(u,e)
const color='#ffad54'
const near=(g,u,p,radius)=>g.enemies(u,radius,p).filter(ground)
const point=u=>({x:u.x,y:u.y})
const direction=(a,b)=>{
  const d=dist(a,b)||1
  return {x:(b.x-a.x)/d,y:(b.y-a.y)/d}
}

export const heavyReady=u=>u.ranks[0]>0&&u.ramHits===2
export const heavyDamage=u=>heavyReady(u)?effectDamage(burst.heavy,u.ranks[0]-1,bonus(u)):0
export function heavyStrike(u,v,critical){
  if(!u.ranks[0]||!ground(v))return
  const next=((u.ramHits||0)+1)%3
  if(!next)u.action=critical?'Atk_Suit':'Atk1_Suit'
  return next
}
export function heavyImpact(g,u,v,next){
  u.ramHits=next
  if(next===2)u.heavyAt=g.time
  if(!next)g.effect('ring',v,v,color,.25,2).slam='heavy'
}

function slow(t,e,rate,end){
  if(e.indomitable>t||e.invulnerable>t)return
  if(e.slamSlow>t&&e.slamRate>rate)return
  e.slamSlow=end;e.slamRate=rate
}


export {ramDuration,ramRecovery,contacts}
const ramLifetime=Math.max(...[ramMotion.shield,ramMotion.glow,ramMotion.trail].map(p=>p.delay+p.life))

function ram(g,u,{start,v,hit},rank){
  if(u.tremor){
    u.tremor.landed=true
    u.action='Spell3_Suit'
  }
  const wave=g.effect('line',start,start,color,ramLifetime,ramWidth)
  wave.slam='ram'
  const base=ramDamage(rank,u)
  beginSweep(u,wave,v,ramDistance,ramDuration,e=>{
    if(hit(e,1,ramLaunch,0,false,ramPower(base,u,e)))markLaunch(e,g.time,ramLaunch)
  })
  // The box stays active briefly after the five-unit dash reaches its limit.
  u.sweepDash.base=base
  u.sweepDash.travel=ramTravel
  u.sweepDash.depth=ramDepth
}

function charge(g,u,hit,rank){
  const p=point(u),end=g.time+magmaContact
  u.shield=magmaShield(rank,u)
  u.shieldUntil=advanceTime(g.time,magma.shield.duration/1000)
  u.magma={...p,end,rank}
  // The charge stays planted when Burst Ram moves its caster. All
  // three rings resolve as a single spell, including for Shroud.
  const zone=g.warn(u,p,magmaRadius,magmaContact,'magma')
  zone.magma=u.magma
  zone.inner=magmaCenter
  zone.middle=magmaMiddle
  const power=e=>magmaDamage(rank,u,dist(e,p))
  zone.strike={u,life:u.life,slot:1,power}
  if(near(g,u,p,magmaRadius).length)u.cd[0]=0
  function impact(){
    u.magma=null
    // Spell02D's two-second light starts 150 ms into the one-second charge.
    g.effect('ring',p,p,color,1.15,magmaRadius).slam='magma'
    for(const e of near(g,u,p,magmaRadius))hit(e,1,0,0,false,power(e))
  }
  impact.slamZone=zone
  g.later(u,magmaContact,impact)
}

export function tremorSlow(e,rank,i,t){
  const hit=fists.slows[i]
  slow(t,e,effectRate(hit,rank),advanceTime(t,hit.duration/1000*controlDuration(e,t)))
}

export function tremorPower(u,e,rank,i,gap){
  const hit=fists.damage[i],attack=bonus(u)
  const center=gap<=tremorCenter+1e-8?effectDamage(fists.centerDamage[i],rank,attack):0
  return effectDamage(hit,rank,attack)+center+(hit.maxHp?hit.maxHp/10000*collision(u,e):0)
}

export const tremorTail=1.5
export const tremorEnd=contacts[2]+tremorTail
const steerRate=.55

// Only the current fist owns a ground warning. Later contacts remain
// committed for defenses that need to price more than one hit at once.
function warnTremor(g,u,state,index){
  const at=impactTime(g.time,contacts[index])
  const w=g.warn(u,state.goal,tremorRadius,contacts[index],'tremor')
  w.tremor=state
  w.index=index
  if(index)w.start=impactTime(g.time,contacts[index-1])
  // A bot that has seen the windup recognizes the rest of this cast.
  w.seen=state.seen??=w.seen
  const ram=()=>{
    const d=u.sweepDash
    if(d&&d.life===u.life&&u.action===d.action&&!(u.stun>g.time+1/tickRate))return d
  }
  // A committed dash owns the position even on a mid-sweep contact.
  // Future steering is unknown. Never read the caster’s target or input.
  function center(){
    const d=ram()
    return d?sweepPoint(d,at):state.landed?u:state.goal
  }
  function drift(){
    if(!index||state.stage!==index)return 0
    const from=Math.max(g.time,ram()?.end??0,u.stun||0,u.moonUntil||0)
    const time=steeringTime(at-state.start,Math.max(0,at-from))
    return time>1e-8?time*g.walkSpeed(u)*steerRate:0
  }
  Object.defineProperties(w,{
    x:{get:()=>center().x},y:{get:()=>center().y},
    drift:{get:drift},inner:{get:()=>bonus(u)>0?tremorCenter:undefined}
  })
  w.strike={u,life:u.life,slot:2,stun:index===2,power:e=>tremorPower(u,e,state.rank,index,dist(w,e))}
}

function tremor(g,u,{v,range,hit,shift},rank){
  const start=g.time
  const state=u.tremor={start,origin:point(u),goal:destination(u,shift(u,v,range)),rank,landed:false,stage:0}
  for(let i=0;i<contacts.length;i++)warnTremor(g,u,state,i)
  for(const [i,at] of contacts.entries()){
    function impact(){
      state.stage=i+1
      if(i)g.cue(u,'105-'+(i+2))
      g.effect('ring',u,u,color,tremorTail,tremorRadius).slam=['first','second','finish'][i]
      for(const e of near(g,u,u,tremorRadius)){
        const damage=tremorPower(u,e,rank,i,dist(e,u))
        if(!hit(e,1,i===2?lastLaunch:0,0,false,damage))continue
        if(i===2)markLaunch(e,g.time,lastLaunch)
        else tremorSlow(e,rank,i,g.time)
      }
      if(i===2)u.tremor=null
    }
    impact.tremorFist={state,i}
    g.later(u,at,impact)
  }
}

export function castLianPo(g,u,i,ctx){
  const rank=u.ranks[i]-1
  const until=g.time+[ramRecovery,magmaRecovery,tremorRecovery][i]
  u.indomitable=Math.max(u.indomitable||0,until)
  u.busy=Math.max(until,u.tremor?u.tremor.start+tremorRecovery:0)
  if(i===0)ram(g,u,ctx,rank)
  if(i===1)charge(g,u,ctx.hit,rank)
  if(i===2)tremor(g,u,ctx,rank)
}

// During Tremor Smash the ordinary bot loop is suspended. The slams
// cannot hurt towers, so keep the defender in reach from outside the
// firing ring. Re-evaluate every step in case Disrupt ends mid-combo.
function tremorMove(g,u,dt){
  const foe=g.target(u,10,false,true)||g.target(u,10)
  const aim=foe&&ground(foe)&&dist(u,foe)>.5?direction(u,foe):null
  const next=point(u)
  if(aim)travel(next,aim,dt*g.walkSpeed(u,aim)*steerRate)
  for(const d of g.defenses){
    if(!d.hp||d.team===u.team||d.stun>g.time)continue
    const gap=dist(u,d)
    if(gap<=d.range)return gap?direction(d,u):direction(u,u.spawn)
    if(dist(next,d)<=d.range)return null
  }
  return aim
}

export function tremorPoint({origin,goal,start},t){
  const duration=Math.min(tremorTravel,dist(origin,goal)/tremorSpeed),elapsed=t-start
  if(elapsed<tremorStart)return origin
  if(elapsed>=tremorStart+duration)return goal
  const k=(elapsed-tremorStart)/duration
  return {x:origin.x+(goal.x-origin.x)*k,y:origin.y+(goal.y-origin.y)*k}
}

export function pullMagma(m,e,t,dt){
  if(e.invulnerable>t||e.indomitable>t)return
  slow(t,e,magmaSlow(m.rank),m.end)
  const pull=Math.min(m.end,t)-Math.max(t-dt,m.end-magmaContact+magmaPull)
  if(pull>0&&!e.hero&&!e.boss&&!e.flight&&!e.sideObjective)
    travel(e,direction(e,m),Math.min(9*pull,Math.max(0,dist(e,m)-.8)))
}

export function advanceLianPo(g,u,dt){
  const m=u.magma
  if(m&&g.time-dt<m.end)for(const e of near(g,u,m,magmaRadius))pullMagma(m,e,g.time,dt)
  const state=u.tremor
  // Burst Ram owns the horizontal movement. The queued fist impacts
  // continue to use Tremor Smash's original start and current position.
  if(!state||u.sweepDash)return
  tremorStep(g,u,g.time,dt,u===manualHero(g)?g.input.move:null,true)
}

// Only a live step can consume a map order. A projection uses a private
// pose and the player's current heading, including partial steering ticks.
export function tremorStep(g,u,t,dt,move,live=false){
  const state=u.tremor
  dt=walkTime(u,t,dt)
  if(dt<1e-8)return
  const elapsed=t-state.start
  if(!state.landed){
    const p=tremorPoint(state,t)
    if(open(p.x,p.y))Object.assign(u,p)
    if(p!==state.goal)return
    state.landed=true
  }
  dt=steeringTime(elapsed,dt)
  if(dt<1e-8)return
  const order=g.input.order
  const target=move&&(order?.target&&g.canFocus(order.target)?order.target:order?.goal)
  const aim=!move?tremorMove(g,u,dt):move.x||move.y?move:target&&dist(u,target)>.5?direction(u,target):null
  if(aim){
    if(live&&move&&(move.x||move.y))g.input.order=null
    u.face=aim
    travel(u,aim,dt*g.walkSpeed(u,aim,t)*steerRate)
  }
}

// Share one private route between the aim guide and farming forecasts.
// A Ram can carry any fist. Its last partial tick can also include steering.
export function tremorPath(g,u,frames,flash){
  const pose=Object.assign(fork(u),{tremor:{...u.tremor}})
  if(flash)Object.assign(pose,{x:flash.x,y:flash.y})
  const move=u===manualHero(g)?g.input.move:null
  const path=[point(pose)]
  const scene=Object.create(g)
  // Steering can follow a visible opponent, never a hidden one revealed
  // only by a future move. Keep the player's orders on the live match.
  scene.concealed=(e,team)=>g.concealed(e,team)
  return at=>{
    const ticks=Math.round((at-g.time)*tickRate)
    while(path.length<=ticks){
      const i=path.length,f=frames?.[i]
      scene.time=advanceTime(g.time,i/tickRate)
      if(f){
        Object.assign(pose,f.p)
        if(f.at+1e-8>=u.sweepDash.end)pose.walkFrom=u.sweepDash.end
      }
      if(!f||f.at+1e-8>=u.sweepDash.end)tremorStep(scene,pose,scene.time,1/tickRate,move)
      path.push(point(pose))
    }
    return path[ticks]
  }
}
