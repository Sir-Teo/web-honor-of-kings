import {targetable} from './targeting.js'
import {shape} from './aim.js'
import {dist,restore} from './kits.js'
import {intercept} from './projectiles.js'

export const songHeal=(rank,magic)=>60+rank*12+.2*magic
export const earwormDamage=(rank,magic)=>270+rank*54+.48*magic
export const tuneHeal=(rank,magic)=>90+rank*45+.45*magic

const inRange=(u,a)=>a.hp&&a.team===u.team&&dist(u,a)<=8
export function tuneTarget(g,u){
  let best
  for(const a of g.heroes)if(inRange(u,a)&&(!best||a.hp/a.max<best.hp/best.max))best=a
  return best
}

function heal(g,u,a,amount){
  const restored=restore(g,a,amount,u)
  if(a.hero&&restored>=1){
    a.healPulse=g.time+.46
  }
}

export const hymnBoost=u=>.35+.025*(u.level-1)
export const hymnHeal=u=>250+20*(u.level-1)+.5*(u.magic||0)
export function hymnSpeed(u,t){
  const passive=u.hymn>t?hymnBoost(u)*(u.hymn-t)/2:0
  return 1+passive+(u.songEnd>t?.4:0)
}

export function triggerHymn(g,u){
  if(u.hymnReady>g.time)return
  u.hymnReady=g.time+10
  u.hymn=g.time+2
  for(const delay of [1,2])g.later(u,delay,()=>heal(g,u,u,hymnHeal(u)))
}

function notePath(u,start,v){
  const length=Math.hypot(v.x,v.y)
  const {reach,width}=shape(u.hero,1)
  return {...start,u,dx:length?v.x/length:1,dy:length?v.y/length:0,left:reach,width}
}

export function earwormTarget(g,u,v){
  const n=notePath(u,{x:u.x,y:u.y},v)
  const visible=candidates(g,n,n.left+n.width).filter(e=>!g.concealed(e,u.team))
  return intercept(g,n,n.left,n.width,visible)?.first
}

export function castSong(g,u,i,{start,v,hit}){
  const rank=u.ranks[i]-1,magic=u.magic||0
  if(i===1){
    g.notes.push({...notePath(u,start,v),hit,
      visits:new Map(),contacts:0,damage:earwormDamage(rank,magic)})
    return
  }
  if(!i){
    u.songEnd=g.time+3
    for(let j=0;j<6;j++)g.later(u,j*.5,()=>{
      u.songPulse=g.time
      for(const a of g.units)if((a.hero||a.kind==='minion')&&inRange(u,a))
        heal(g,u,a,(songHeal(rank,magic))*(a.hero?1:.5))
    })
  }else{
    u.tuneEnd=g.time+5
    for(let j=0;j<10;j++)g.later(u,j*.5,()=>{
      const a=tuneTarget(g,u)
      if(!a)return
      heal(g,u,a,tuneHeal(rank,magic))
      a.ward=200+rank*100+.3*magic
      a.wardEnd=g.time+.5
      u.tunePulse=g.time
      u.recipient=a
    })
  }
}

const candidates=(g,n,r)=>g.enemies(n.u,r,n).filter(e=>e.kind!=='tower'&&e.kind!=='base')
function bounce(g,n,e){
  const count=n.visits.get(e)||0
  if(!n.hit(e,0,count?.1875:.75,0,false,n.damage*(count?.25:1)))return false
  g.effect('earworm',e,e,null,.28,count?1.35:2)
  n.x=e.x;n.y=e.y
  n.visits.set(e,count+1)
  if(++n.contacts===6)return false
  const next=candidates(g,n,7).filter(a=>a!==e&&!(a.invulnerable>g.time)&&(n.visits.get(a)||0)<2)
    .sort((a,b)=>dist(a,n)-dist(b,n))[0]
  if(!next)return false
  n.target=next;n.life=next.life;n.remaining=.25
  return true
}

export function advanceNotes(g,dt){
  if(!g.notes.length)return
  g.notes=g.notes.filter(n=>{
    let elapsed=dt
    if(!n.target){
      const step=Math.min(n.left,elapsed*28)
      const contact=intercept(g,n,step,n.width,candidates(g,n,step+n.width))
      if(!contact){
        n.x+=n.dx*step;n.y+=n.dy*step;n.left-=step
        return n.left>1e-8&&n.x>=0&&n.x<=100&&n.y>=0&&n.y<=100
      }
      if(!bounce(g,n,contact.first))return false
      elapsed-=contact.distance/28
    }
    // Carry unused time into each leg so six hits take the same time at any tick rate.
    while(elapsed>1e-8){
      const e=n.target
      if(!targetable(e,g.time,n.life)||e.returning)return false
      const step=Math.min(n.remaining,elapsed),fraction=step/n.remaining
      n.x+=(e.x-n.x)*fraction;n.y+=(e.y-n.y)*fraction
      n.remaining-=step
      elapsed-=step
      if(n.remaining<=1e-8&&!bounce(g,n,e))return false
    }
    return true
  })
}

export function supportTeam(g,u){
  const a=tuneTarget(g,u)
  if(!a)return false
  if(a.hp<a.max*.5&&g.cast(u,2))return true
  return a.hp<a.max*.8&&g.cast(u,0)
}
