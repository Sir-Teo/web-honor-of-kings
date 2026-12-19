import {dist,restore} from './kits.js'
import {intercept} from './projectiles.js'

export const songHeal=(rank,magic)=>60+rank*12+.2*magic
export const earwormDamage=(rank,magic)=>270+rank*54+.48*magic
export const tuneHeal=(rank,magic)=>90+rank*45+.45*magic

const inRange=(u,a)=>a.hp&&a.team===u.team&&dist(u,a)<=8
function weakest(g,u){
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

export function hymnSpeed(u,t){
  const passive=u.hymn>t?(.35+.025*(u.level-1))*(u.hymn-t)/2:0
  return 1+passive+(u.songEnd>t?.4:0)
}

export function triggerHymn(g,u){
  if(u.hymnReady>g.time)return
  u.hymnReady=g.time+10
  u.hymn=g.time+2
  for(const delay of [1,2])g.later(u,delay,()=>heal(g,u,u,250+20*(u.level-1)+.5*(u.magic||0)))
}

export function castSong(g,u,i,{start,v,hit}){
  const rank=u.ranks[i]-1,magic=u.magic||0
  if(i===1){
    const len=Math.hypot(v.x,v.y)
    g.notes.push({...start,u,hit,dx:len?v.x/len:1,dy:len?v.y/len:0,left:14,
      visits:new Map(),contacts:0,damage:earwormDamage(rank,magic)})
    return
  }
  if(!i){
    u.songEnd=g.time+3
    for(let j=0;j<6;j++)g.later(u,j*.5,()=>{
      for(const a of g.units)if((a.hero||a.kind==='minion')&&inRange(u,a))
        heal(g,u,a,(songHeal(rank,magic))*(a.hero?1:.5))
    })
  }else{
    u.tuneEnd=g.time+5
    for(let j=0;j<10;j++)g.later(u,j*.5,()=>{
      const a=weakest(g,u)
      if(!a)return
      heal(g,u,a,tuneHeal(rank,magic))
      a.ward=200+rank*100+.3*magic
      a.wardEnd=g.time+.5
      u.recipient=a
    })
  }
}

const candidates=(g,n,r)=>g.enemies(n.u,r,n).filter(e=>e.kind!=='tower'&&e.kind!=='base')
function bounce(g,n,e){
  const count=n.visits.get(e)||0
  if(!n.hit(e,0,count?.1875:.75,0,false,n.damage*(count?.25:1)))return false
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
    if(n.target){
      const e=n.target
      if(!e.hp||e.life!==n.life||e.returning)return false
      const fraction=Math.min(1,dt/n.remaining)
      n.x+=(e.x-n.x)*fraction;n.y+=(e.y-n.y)*fraction
      n.remaining-=dt
      return n.remaining>1e-8||bounce(g,n,e)
    }
    const step=Math.min(n.left,dt*28)
    const contact=intercept(g,n,step,1.6,candidates(g,n,step+1.6))
    if(contact)return bounce(g,n,contact.first)
    n.x+=n.dx*step;n.y+=n.dy*step;n.left-=step
    return n.left>1e-8&&n.x>=0&&n.x<=100&&n.y>=0&&n.y<=100
  })
}

export function supportTeam(g,u){
  const a=weakest(g,u)
  if(!a)return false
  if(a.hp<a.max*.5&&g.cast(u,2))return true
  return a.hp<a.max*.8&&g.cast(u,0)
}
