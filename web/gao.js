import {targetable} from './targeting.js'
import {splitContact} from './double-motion.js'
import {daggerSpeed} from './projectiles.js'
import {destination} from './lu-bu.js'
import {shape} from './aim.js'

export const shadowDamage=(rank,attack,i)=>[400+80*rank+1.35*attack,200+40*rank+.9*attack,750+375*rank+2.55*attack][i]

export const shadowRank=u=>1+u.ranks[2]
export const shadowCooldown=u=>24-2*(shadowRank(u)-1)
export const shadowRadius=5,shadowDelay=3

export function shadowRemaining(u,t){
  if(!u.hp||!(u.hiddenUntil>t))return 0
  const proximity=u.detected?Math.max(0,shadowDelay-(t-u.detected)):shadowDelay
  return Math.min(proximity,u.hiddenUntil-t)
}

export function strikePath(start,v,reach){
  const axis=k=>Math.max(2,Math.min(98,start[k]+v[k]*reach))
  const end=destination(start,{x:axis('x'),y:axis('y')})
  const dx=end.x-start.x,dy=end.y-start.y,left=Math.hypot(dx,dy)
  return {end,left,v:left?{x:dx/left,y:dy/left}:v,origin:{x:start.x,y:start.y}}
}

export function castGao(g,u,i,{start,v,shift,hit}){
  const rank=u.ranks[i]-1,attack=u.bonus?.attack||0
  const damage=shadowDamage(rank,attack,i)
  const strike=e=>!(e.immune>g.time)&&hit(e,1,0,0,false,damage)
  if(!i){
    const list=g.enemies(u,4.5).filter(e=>e.kind!=='tower'&&e.kind!=='base')
    const target=list.filter(e=>e.hero).sort((a,b)=>a.hp-b.hp)[0]||g.sample(list)
    g.effect('ring',u,u,'#84bcff',.35,4.5).gao='split'
    for(const e of list)strike(e)
    if(target?.hp){
      const dx=u.x-target.x,dy=u.y-target.y,d=Math.hypot(dx,dy)||1
      const face={x:dx/d,y:dy/d}
      u.double={...shift(target,face,-1.5),start:g.time,v:face}
      const life=target.life
      g.later(u,splitContact,()=>{if(targetable(target,g.time,life))strike(target)})
    }
    return
  }
  const {reach,width}=shape(u.hero,i)
  const path={...start,u,v,width,seen:new Set(),strike,left:reach}
  if(i===1){
    const mark={owner:u,life:u.life,heal:350+70*rank+.1*(u.bonus?.health||0),
      base:140+28*rank,rate:.12+.01*Math.floor(attack/50)}
    g.daggers.push({...path,mark})
    return
  }
  const route=strikePath(start,v,reach),launch=g.time+.18
  u.strike={...path,...route,launch,finish:launch+route.left/strikeSpeed}
  u.action='Spell3_1'
}

// Sweep each travelled segment in order so minions in front of a hero
// are marked even when the dagger crosses several units in one frame.
function sweep(g,p,length){
  const {v,width,u}=p
  const along=e=>(e.x-p.x)*v.x+(e.y-p.y)*v.y
  const targets=g.enemies(u,length+width,p).filter(e=>!p.seen.has(e)&&
    e.kind!=='tower'&&e.kind!=='base'&&along(e)>=0&&along(e)<=length&&
    Math.abs((e.x-p.x)*v.y-(e.y-p.y)*v.x)<=width)
  for(const e of targets.sort((a,b)=>along(a)-along(b))){
    p.seen.add(e)
    if(p.strike(e)&&e.hp&&p.mark){
      e.dagger={...p.mark,until:g.time+3}
      if(!(e.indomitable>g.time))e.daggerSlow=g.time+2
    }
    if(p.mark&&e.hero)return false
  }
  p.x+=length*v.x;p.y+=length*v.y;p.left-=length
  return p.left>1e-7
}

const strikeSpeed=40
export function advanceGao(g,dt){
  for(const e of g.units){
    const mark=e.dagger
    if(!mark||mark.until>g.time)continue
    e.dagger=null
    if(e.hp)g.hurt(mark.owner,e,mark.base+mark.rate*(e.max-e.hp),false,false,false,'Sling')
  }
  if(g.daggers.length)g.daggers=g.daggers.filter(p=>sweep(g,p,Math.min(p.left,daggerSpeed*dt)))
  for(const u of g.heroes){
    const p=u.strike
    if(!p||g.time<p.launch)continue
    u.action='Spell3_2'
    if(!sweep(g,p,Math.min(p.left,strikeSpeed*Math.min(dt,g.time-p.launch)))){
      p.x=p.end.x;p.y=p.end.y
      g.effect('strike',p.origin,p,'#84bcff',.25,p.width).gao='strike'
      u.sweepLandedAt=p.finish
      u.strike=null
    }
    u.x=p.x;u.y=p.y
  }
}

export const shadowInfo='Fade for 1.5s, then hide for 30s. Gain 5s of movement speed on entry and 5s of attack speed on exit. Enemies see a warning as you approach. Stealth ends when you attack, cast or spend 3s with an enemy in the gold ring.'
