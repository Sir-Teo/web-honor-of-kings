import {swingRelease} from './attack-motion.js'
import {contact,thunderSound} from './impact-audio.js'
import {basicHit} from './weapons.js'
import {thunderClips} from './heroes.js'
import {shape} from './aim.js'
import {dist,restore,shieldTotal} from './kits.js'
import {open,travel} from './nav.js'
import {destination} from './lu-bu.js'

export const legacyDamage=(rank,magic)=>100+50*rank+.22*magic
export const punchInterval=interval=>interval*.7
export const judgmentRadius=4,judgmentDelay=.35,judgmentRelease=.12,judgmentSpeed=25

const unit=e=>e.kind!=='tower'&&e.kind!=='base'
const resolve=(u,n)=>u.resolve=Math.min(6,(u.resolve||0)+n)
export const thunderDamage=(u,i)=>240+48*(u.ranks[i]-1)+.5*(u.magic||0)
export const thunderShield=u=>360+72*(u.ranks[0]-1)+.055*(u.bonus?.health||0)
export const enhancedHeal=u=>75+Math.round(75*(u.level-1)/14)+.012*(u.bonus?.health||0)
export const enhancedDamage=u=>85+Math.round(85*(u.level-1)/14)+.45*(u.magic||0)

// First hand extension in each of the eight clips for both APK rigs.
// Contact frame, last frame, forward reach, lateral displacement, height.
export const thunderHands=[
  [[5,47,1.47,-.12,1.6],[8,40,1.12,-.59,2.71],[6,43,.07,-.8,2.98],[6,56,.35,.21,2.61],
   [7,43,1.25,.48,2.29],[6,43,1.14,-.07,1.82],[5,46,1.42,-.1,1.07],[8,46,.75,-.37,2.92]],
  [[6,47,1.11,.23,2.49],[6,49,.93,.48,2.1],[7,49,1.53,.24,2.84],[6,51,.08,.15,3.59],
   [6,43,1.39,.46,2.62],[7,43,1.46,-.41,2.67],[5,46,.27,-.98,1.9],[7,46,.33,.51,3.66]]
]

export function thunderAttack(g,u,v,power){
  const t=g.time,melee=dist(u,v)<=3.6,enhanced=u.thunderHit>t&&unit(v),legacy=u.legacyUntil>t
  // Alternate left and right strikes separately for each stance.
  const pair=(enhanced?2:0)+(melee?1:0)
  g.cue(u,thunderSound(pair,legacy))
  u.action=thunderClips[pair+(u.lastThunder===pair?4:0)]
  u.lastThunder=u.lastThunder===pair?null:pair
  if(melee){u.next=t+punchInterval(u.next-t);u.busy=Math.min(u.busy,u.next)}
  const hand=thunderHands[+legacy][thunderClips.indexOf(u.action)]
  u.thunderWindup={v,roll:u.weaponRoll,life:v.life,melee,enhanced,legacy,power,hand,
    at:t+(u.busy-t)*hand[0]/hand[1],action:u.action}
  swingRelease(u,u.thunderWindup.at)
}

export function advanceThunderAttack(g,u){
  const {v,roll,life,melee,enhanced,legacy,power,hand,at,action}=u.thunderWindup
  if(!u.hp||!v.hp||v.life!==life||u.stun>g.time||u.action!==action||g.concealed(v,u.team)){
    u.thunderWindup=null
    return
  }
  if(g.time<at)return
  u.thunderWindup=null
  const d=dist(u,v)
  if(melee&&d>4.2)return
  const dx=(v.x-u.x)/(d||1),dy=(v.y-u.y)/(d||1)
  const [,,forward,side,height]=hand
  const start={x:u.x+dx*forward+dy*side,y:u.y+dy*forward-dx*side}
  if(!melee){
    const wrist=enhanced?{x:v.x-2*dx,y:v.y-2*dy}:v
    g.effect('bolt',start,wrist,'#9ffaff',enhanced?.22:.32).height=height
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
      g.judgments.push({...start,legacy:u.legacyUntil>t,v,u,life:u.life,left:spec.reach,width:spec.width,power,hit,release:t+judgmentRelease})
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

export function advanceThunder(g,u){
  const {start,end,length,at,seen,hit,power}=u.lightningDash
  const f=Math.min(1,(g.time-at)/.24)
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
  if(f===1)u.lightningDash=null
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

export function advanceJudgment(g,dt){
  if(!g.judgments.length)return
  g.judgments=g.judgments.filter(p=>{
    if(p.u.life!==p.life)return false
    if(g.time<p.release)return true
    if(!p.detonate){
      const step=Math.min(p.left,judgmentSpeed*Math.min(dt,g.time-p.release))
      const {target:first,distance:d}=judgmentContact(g,p.u,p,p.v,step,p.width)
      p.x+=p.v.x*d;p.y+=p.v.y*d;p.left-=d
      if(!first&&p.left>1e-7)return true
      p.detonate=g.time+judgmentDelay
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
