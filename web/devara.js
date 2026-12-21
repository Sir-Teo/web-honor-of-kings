import {thunderHands,judgmentOrigins} from './assets/shot-origins.js'
import {judgmentCast,judgmentRelease,thunderDuration} from './devara-motion.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'
export {thunderHands,judgmentRelease}
import {fieldLift,weaponOffset,confirmShot} from './attack-motion.js'
import {contact,thunderSound} from './impact-audio.js'
import {basicHit} from './weapons.js'
import {thunderClips} from './heroes.js'
import {shape} from './aim.js'
import {dist,restore,shieldTotal} from './kits.js'
import {open,travel} from './nav.js'
import {destination} from './lu-bu.js'

export const legacyDamage=(rank,magic)=>100+50*rank+.22*magic
export const punchInterval=interval=>interval*.7
export const inPunchRange=(u,v)=>dist(u,v)<=3.6
export const judgmentRadius=4,judgmentDelay=.35,judgmentSpeed=25

const unit=e=>e.kind!=='tower'&&e.kind!=='base'
const resolve=(u,n)=>u.resolve=Math.min(6,(u.resolve||0)+n)
export const thunderDamage=(u,i)=>240+48*(u.ranks[i]-1)+.5*(u.magic||0)
export const thunderShield=u=>360+72*(u.ranks[0]-1)+.055*(u.bonus?.health||0)
export const enhancedHeal=u=>75+Math.round(75*(u.level-1)/14)+.012*(u.bonus?.health||0)
export const enhancedDamage=u=>85+Math.round(85*(u.level-1)/14)+.45*(u.magic||0)

export function thunderTiming(u,v,t,length){
  const enhanced=u.thunderHit>t&&unit(v),legacy=u.legacyUntil>t,melee=inPunchRange(u,v)
  // Alternate left and right strikes separately for each stance.
  const pair=(enhanced?2:0)+(melee?1:0)
  const index=pair+(u.lastThunder===pair?4:0)
  const hand=thunderHands[+legacy][index]
  const duration=thunderDuration(length,legacy,index)
  return {enhanced,legacy,melee,pair,index,hand,duration,delay:duration*hand[0]/hand[1]}
}

export function thunderAttack(g,u,v,power){
  const t=g.time
  const {enhanced,legacy,melee,pair,index,hand,duration,delay}=thunderTiming(u,v,t,u.busy-t)
  g.cue(u,thunderSound(pair,legacy))
  u.action=thunderClips[index]
  u.lastThunder=u.lastThunder===pair?null:pair
  u.busy=t+duration
  const at=t+delay
  u.thunderWindup={v,roll:u.weaponRoll,life:v.life,melee,enhanced,legacy,power,hand,
    at,action:u.action,offset:weaponOffset(u,at,hand)}
  u.swingMotion.legacy=legacy
}

export function advanceThunderAttack(g,u){
  const {v,roll,life,melee,enhanced,legacy,power,hand,at,action,offset}=u.thunderWindup
  if(!u.hp||!v.hp||v.life!==life||u.stun>g.time||u.action!==action||g.concealed(v,u.team)){
    u.thunderWindup=null
    return
  }
  if(g.time+1e-8<at)return
  u.thunderWindup=null
  const d=dist(u,v)
  if(melee&&d>4.2)return
  confirmShot(u,at,g.time)
  const dx=(v.x-u.x)/(d||1),dy=(v.y-u.y)/(d||1)
  const start={x:u.x+offset.x,y:u.y+offset.y}
  if(!melee){
    const wrist=enhanced?{x:v.x-2*dx,y:v.y-2*dy}:v
    g.effect('bolt',start,wrist,'#9ffaff',enhanced?.22:.32).height=hand[4]+fieldLift
  }
  if(enhanced||melee)g.effect('fist',start,v,'#9ffaff',.22,enhanced?3:1.85)
  if(unit(v)&&(legacy||melee))resolve(u,legacy?2:1)
  const hp=v.hp,shield=shieldTotal(v,g.time)
  if(enhanced){
    u.thunderHit=0;u.range=u.hero.range
    restore(g,u,enhancedHeal(u))
    const damage=enhancedDamage(u)
    for(const e of g.enemies(u,legacy?5:3,v))if(unit(e))
      g.hurt(u,e,damage*(melee||e===v?1:.75),true,false,!melee,'Wish of the Living')
  }
  basicHit(g,u,v,roll,power,false,false,enhanced&&!melee)
  if(v.hp<hp||shieldTotal(v,g.time)<shield){
    const prefix=legacy?'537-legacy-':'537-'
    contact(g,v,melee&&enhanced?'537-close-enhanced-hit':prefix+(melee?'close-hit':'hit'))
  }
  if(legacy&&!melee&&unit(v)){
    const seen=new Set([v])
    function chain(source){
      const next=g.enemies(u,5,source).filter(e=>unit(e)&&!seen.has(e)).sort((a,b)=>dist(a,source)-dist(b,source))[0]
      if(!next)return
      seen.add(next)
      g.effect('bolt',source,next,'#9ffaff',.25)
      g.hurt(u,next,power*.5,false,false,true,'Millennium Echo')
      if(seen.size<4)g.later(u,.11,()=>chain(next))
    }
    chain(v)
  }
}

export function castDevara(g,u,i,{start,v,shift,hit,shield,color}){
  const t=g.time,rank=u.ranks[i]-1,magic=u.magic||0
  u.thunderCast={action:u.action,at:t,yaw:Math.atan2(v.x,v.y),legacy:u.legacyUntil>t}
  if(i<2){
    u.thunderHit=t+5;u.next=t
    if(u.legacyUntil>t)u.range=u.hero.range+3
    const spec=shape(u.hero,i),power=thunderDamage(u,i)
    if(!i){
      const end=destination(start,shift(start,v,spec.reach))
      const length=dist(start,end)
      Object.assign(u.thunderCast,{origin:start,length})
      u.lightningDash={start,end,length,at:t,hit,power,seen:new Set()}
      shield(thunderShield(u),2.5)
    }else{
      u.busy=t+judgmentCast
      g.judgments.push(prepareShot(g,{...start,v,u,legacy:u.thunderCast.legacy,
        left:spec.reach,width:spec.width,power,hit},judgmentRelease))
    }
    return
  }
  u.rising=t+1.5
  u.indomitable=Math.max(u.indomitable||0,u.rising)
  u.busy=u.rising;u.landing=start
  const struck=new Set()
  for(let j=0;j<5;j++)g.later(u,j*.3,()=>{
    const enemies=g.enemies(u,8).filter(unit).sort((a,b)=>Number(!!b.hero)-Number(!!a.hero)||
      Number(struck.has(a))-Number(struck.has(b))||dist(u,a)-dist(u,b))
    const foe=enemies[0]
    if(!foe)return
    struck.add(foe)
    g.effect('bolt',u,foe,color,.32)
    if(hit(foe,1,0,0,false,legacyDamage(rank,magic))){
      resolve(u,1)
      u.shield+=160+80*rank+.025*(u.bonus?.health||0)
      u.shieldUntil=g.time+2
    }
  })
  g.later(u,1.5,()=>{
    if(!open(u.x,u.y))Object.assign(u,u.landing)
    u.legacyUntil=g.time+8
    g.effect('thunder',u,u,color,.45,6).echo=true
    for(const e of g.enemies(u,6))if(unit(e))hit(e,1,0,0,false,200+rank*100+.45*magic)
  })
}

const dashDuration=.24
export function advanceThunder(g,u){
  const {start,end,length,at,seen,hit,power}=u.lightningDash
  const f=Math.min(1,(g.time-at)/dashDuration)
  const dx=end.x-start.x,dy=end.y-start.y
  const from=dist(u,start)
  u.x=start.x+f*dx;u.y=start.y+f*dy
  for(const e of g.enemies(u,length+2,start)){
    if(!unit(e)||seen.has(e))continue
    const x=e.x-start.x,y=e.y-start.y
    const projection=length?(x*dx+y*dy)/length:0
    const lateral=length?Math.abs(x*dy-y*dx)/length:dist(start,e)
    if(projection<from-1e-6||projection>length*f+1e-6||lateral>2)continue
    seen.add(e)
    hit(e,1,0,0,false,power)
  }
  if(f===1){
    u.sweepLandedAt=at+dashDuration
    u.lightningDash=null
  }
}

// A glancing hit stops the orb on its original line, never at the
// interceptor's center. Only the pre-cast guide filters by visibility.
function judgmentContact(g,u,origin,v,reach,width,hidden){
  let target,distance=reach
  for(const e of g.enemies(u,reach+width,origin)){
    if(!unit(e)||hidden?.has(e))continue
    const x=e.x-origin.x,y=e.y-origin.y
    const along=x*v.x+y*v.y
    if(along<0||along>distance||target&&along===distance||Math.abs(x*v.y-y*v.x)>width)continue
    target=e
    distance=along
  }
  return {target,distance}
}

export function judgmentPreview(g,hidden){
  const {player:u,input}=g
  const {preview:v,shape:spec}=input
  if(!v||u.hero.id!==537||spec!==shape(u.hero,1)||!u.hp||input.cancel||input.castError)return
  const length=Math.hypot(v.x,v.y)
  if(!length)return
  const dir={x:v.x/length,y:v.y/length}
  const {target,distance}=judgmentContact(g,u,u,dir,spec.reach,spec.width,hidden)
  const center={x:u.x+dir.x*distance,y:u.y+dir.y*distance}
  return {target,distance,center,radius:judgmentRadius}
}

export function judgmentPush(u,e,heading){
  const d=dist(e,u)
  travel(e,d?{x:(e.x-u.x)/d,y:(e.y-u.y)/d}:heading,Math.max(1,4-d*.22))
}

// Keep the simulation and the gold warning on the original aim line.
// Earlier replays lack the launch point and stay on that line throughout.
export function judgmentPoint(p,height){
  const {x,y,v,origin}=p
  if(!origin||p.detonate)return {x,y,height}
  const distance=(x-origin.x)*v.x+(y-origin.y)*v.y
  return launchPoint({x,y,dx:v.x,dy:v.y},judgmentOrigins[p.legacy?1:0],height,distance)
}

export function judgmentStep(g,p,elapsed,hidden){
  const step=Math.min(p.left,judgmentSpeed*elapsed)
  const {target,distance}=judgmentContact(g,p.u,p,p.v,step,p.width,hidden)
  p.x+=p.v.x*distance
  p.y+=p.v.y*distance
  p.left-=distance
  return !!target||p.left<=1e-7
}

export function advanceJudgment(g,dt){
  if(!g.judgments.length)return
  g.judgments=g.judgments.filter(p=>{
    if(p.u.life!==p.sourceLife){
      if(p.warning)g.warnings=g.warnings.filter(w=>w!==p.warning)
      return false
    }
    let elapsed=dt
    if(p.drawing){
      elapsed=releaseShot(g,p,dt)
      if(elapsed===null)return false
      if(p.drawing)return true
      p.origin={x:p.x,y:p.y}
    }
    if(!p.detonate){
      if(!judgmentStep(g,p,elapsed))return true
      p.detonate=g.time+judgmentDelay
      p.warning=g.warn(p.u,p,judgmentRadius,judgmentDelay)
    }
    if(g.time<p.detonate)return true
    g.cue(p,p.legacy?'537-legacy-blast':'537-blast')
    g.effect('thunder',p,p,'#8fdaff',.7,judgmentRadius).judgment=true
    for(const e of g.enemies(p.u,judgmentRadius,p)){
      if(!unit(e)||!p.hit(e,1,.35,0,false,p.power)||!e.hp||e.indomitable>g.time)continue
      judgmentPush(p.u,e,p.v)
    }
    return false
  })
}
