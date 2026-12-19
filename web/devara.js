import {thunderClips} from './heroes.js'
import {shape} from './aim.js'
import {dist,restore} from './kits.js'
import {open,travel} from './nav.js'
import {destination} from './lu-bu.js'

export const legacyDamage=(rank,magic)=>100+50*rank+.22*magic

const unit=e=>e.kind!=='tower'&&e.kind!=='base'
const resolve=(u,n)=>u.resolve=Math.min(6,(u.resolve||0)+n)
export const thunderDamage=(u,i)=>240+48*(u.ranks[i]-1)+.5*(u.magic||0)
export const thunderShield=u=>360+72*(u.ranks[0]-1)+.055*(u.bonus?.health||0)
export const enhancedHeal=u=>75+Math.round(75*(u.level-1)/14)+.012*(u.bonus?.health||0)
export const enhancedDamage=u=>85+Math.round(85*(u.level-1)/14)+.45*(u.magic||0)

export function thunderAttack(g,u,v,power){
  const t=g.time,melee=dist(u,v)<=3.6,enhanced=u.thunderHit>t&&unit(v),legacy=u.legacyUntil>t
  // Alternate left and right strikes separately for each stance.
  const pair=(enhanced?2:0)+(melee?1:0)
  u.action=thunderClips[pair+(u.lastThunder===pair?4:0)]
  u.lastThunder=u.lastThunder===pair?null:pair
  if(melee){u.next=t+(u.next-t)*.7;u.busy=Math.min(u.busy,u.next)}
  if(unit(v)&&(legacy||melee))resolve(u,legacy?2:1)
  if(enhanced){
    u.thunderHit=0;u.range=u.hero.range
    restore(g,u,enhancedHeal(u))
    const damage=enhancedDamage(u)
    for(const e of g.enemies(u,legacy?5:3,v))if(unit(e))
      g.hurt(u,e,damage*(melee||e===v?1:.75),true,false,!melee,'Wish of the Living')
  }
  if(!melee)g.effect('bolt',u,v,'#9ffaff',.32)
  g.hurt(u,v,power,false,false,enhanced&&!melee)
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
  if(i<2){
    u.thunderHit=t+5;u.next=t
    if(u.legacyUntil>t)u.range=u.hero.range+3
    const spec=shape(u.hero,i),power=thunderDamage(u,i)
    if(!i){
      const end=destination(start,shift(start,v,spec.reach))
      const length=dist(start,end)
      u.lightningDash={start,end,length,at:t,hit,power,seen:new Set()}
      shield(thunderShield(u),2.5)
    }else{
      g.judgments.push({...start,v,u,life:u.life,left:spec.reach,width:spec.width,power,hit,release:t+.12})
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
    g.effect('thunder',u,u,color,.45,6)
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

export function advanceJudgment(g,dt){
  if(!g.judgments.length)return
  g.judgments=g.judgments.filter(p=>{
    if(p.u.life!==p.life)return false
    if(g.time<p.release)return true
    if(!p.detonate){
      const step=Math.min(p.left,25*Math.min(dt,g.time-p.release))
      const along=e=>(e.x-p.x)*p.v.x+(e.y-p.y)*p.v.y
      const first=g.enemies(p.u,step+p.width,p).filter(e=>unit(e)&&along(e)>=0&&along(e)<=step&&
        Math.abs((e.x-p.x)*p.v.y-(e.y-p.y)*p.v.x)<=p.width).sort((a,b)=>along(a)-along(b))[0]
      const d=first?along(first):step
      p.x+=p.v.x*d;p.y+=p.v.y*d;p.left-=d
      if(!first&&p.left>1e-7)return true
      p.detonate=g.time+.35
    }
    if(g.time<p.detonate)return true
    g.effect('thunder',p,p,'#8fdaff',.36,4)
    for(const e of g.enemies(p.u,4,p)){
      if(!unit(e)||!p.hit(e,1,.35,0,false,p.power)||!e.hp||e.indomitable>g.time)continue
      const d=dist(e,p.u)
      travel(e,d?{x:(e.x-p.u.x)/d,y:(e.y-p.u.y)/d}:p.v,Math.max(1,4-d*.22))
    }
    return false
  })
}
