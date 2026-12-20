import {targetable} from './targeting.js'
import {controlDuration} from './boots.js'
import {shape} from './aim.js'

export function captivatePenalty(v,t){
  return v.captivated>t?v.stacksMagic*v.resistPerStack:0
}

export const reductionPerStack=u=>Math.round(36+36*(u.level-1)/14)
export function dajiDamage(u,i){
  const rank=u.ranks[i]-1,magic=u.magic||0
  return [570+65*rank+1.2*magic,285+35*rank+.66*magic,325+80*rank+.75*magic][i]
}

export function heartTargets(g,u,i){
  return g.enemies(u,shape(u.hero,i).reach).filter(e=>
    e.kind!=='base'&&e.kind!=='tower'&&!(e.invulnerable>g.time)&&!g.concealed(e,u.team))
}

export function charmTarget(g,u,aim,locked){
  const candidates=heartTargets(g,u,1)
  if(locked)return candidates.includes(locked)?locked:null
  const reach=shape(u.hero,1).reach
  const distance=aim?Math.min(reach,aim.distance??(aim.fraction??1)*reach):0
  const x=u.x+(aim?.x||0)*distance,y=u.y+(aim?.y||0)*distance
  let best,nearest=Infinity
  for(const e of candidates){
    if(best?.hero&&!e.hero)continue
    const d=Math.hypot(e.x-x,e.y-y)
    if(d<nearest||e.hero&&!best?.hero){best=e;nearest=d}
  }
  return best
}

export function castDaji(g,u,i,{start,v,target,hit}){
  const power=dajiDamage(u,i),reduction=reductionPerStack(u)
  const struck=new Set()
  function impact(e){
    if(!e.hp||e.returning||e.invulnerable>g.time)return
    const repeat=struck.has(e)
    if(!i&&repeat)return
    const charm=i===1&&!(e.indomitable>g.time)?g.time+1.5*controlDuration(e,g.time):0
    if(!hit(e,1,i===1?1.5:0,0,false,power*(repeat?.5:1),true))return
    struck.add(e)
    g.effect('heartHit',e,e,null,.28,repeat?1.4:2.2).spell=i
    if(!e.hp)return
    e.stacksMagic=e.captivated>g.time?Math.min(3,e.stacksMagic+1):1
    e.captivator=u
    e.resistPerStack=reduction
    e.captivated=g.time+3
    if(charm&&e.stun>g.time)e.charmEnd=charm
  }
  if(!i){
    const {reach,width}=shape(u.hero,i)
    g.dajiShots.push({u,i,...start,dx:v.x,dy:v.y,left:reach,width,impact})
    return
  }
  function launch(e,order=0){
    if(e)g.dajiShots.push({u,i,x:u.x,y:u.y,target:e,life:e.life,impact,start:g.time,order})
  }
  if(i===1)launch(target)
  else for(let n=0;n<5;n++)g.later(u,n*.12,()=>launch(g.sample(heartTargets(g,u,2)),n))
}

function advance(g,s,dt){
  const e=s.target
  if(e){
    if(!targetable(e,g.time,s.life))return false
    const dx=e.x-s.x,dy=e.y-s.y,d=Math.hypot(dx,dy),step=dt*32
    if(d<=step){s.impact(e);return false}
    s.x+=dx*step/d;s.y+=dy*step/d
    return true
  }
  // Sweep the full width between frames so a dropped frame cannot skip a hit.
  const step=Math.min(s.left,dt*30)
  for(const enemy of g.enemies(s.u,step+s.width,s)){
    if(enemy.kind==='tower'||enemy.kind==='base')continue
    const x=enemy.x-s.x,y=enemy.y-s.y,along=x*s.dx+y*s.dy
    if(along>=0&&along<=step&&Math.abs(x*s.dy-y*s.dx)<=s.width)s.impact(enemy)
  }
  s.x+=s.dx*step;s.y+=s.dy*step;s.left-=step
  return s.left>0
}

export function advanceDaji(g,dt){
  if(g.dajiShots.length)g.dajiShots=g.dajiShots.filter(s=>advance(g,s,dt))
}
