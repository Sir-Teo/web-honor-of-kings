import {castHammer} from './wuyan.js'
import {support,disable} from './rewards.js'
import {castHalberd} from './lu-bu.js'
import {castIce} from './zhaojun.js'
// Remove the physical control state and its animation together. The per-target
// petrification cooldown is separate and survives cleansing.
export function clearControl(u){
  u.stun=u.silence=u.frozen=u.launchedUntil=u.petrifiedUntil=0
}
export const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)

export function restore(g,u,n,source,active=true){
  if(!u.hp)return 0
  const before=u.hp
  u.hp=Math.min(u.max,u.hp+n*(u.wounded>g.time?.5:1))
  const healed=u.hp-before
  if(source&&source!==u&&u.hero&&source.team===u.team)source.healing+=healed
  if(active&&source)support(g,source,u,healed)
  return healed
}
const front=(u,e,v)=>(e.x-u.x)*v.x+(e.y-u.y)*v.y
const structure=e=>e.kind==='tower'||e.kind==='base'

export function scatter(g,u){
  const volley=u.volley
  if(!volley||g.time<volley.start+.35||g.time>=volley.end)return false
  const count=volley.left
  u.volley=null
  u.action='Spell3_4';u.busy=g.time+.6
  for(const foe of g.enemies(u,5)){
    if(structure(foe)||foe.invulnerable>g.time||foe.indomitable>g.time)continue
    foe.dread=g.time+2
    disable(g,u,foe,g.time+.5)
  }
  for(let j=0;j<count;j++){
    const angle=j*2*Math.PI/count
    volley.fire({x:Math.cos(angle),y:Math.sin(angle)})
  }
  return true
}

export function keenFeathers(g,u,v,power){
  const a=u.face
  const damage=120+Math.round(120*(u.level-1)/14)+power+.35*(u.magic||0)
  const end={x:u.x+11*a.x,y:u.y+11*a.y}
  g.effect('arrow',u,end,'#ffdf8f',.32,.45)
  for(const e of g.enemies(u,11)){
    if(e!==v&&(front(u,e,a)<0||Math.abs((e.x-u.x)*a.y-(e.y-u.y)*a.x)>1))continue
    g.hurt(u,e,damage*(structure(e)?.5:1),true)
  }
}

export function castKit(g,u,i,{start,v,range,shift,hit,burst,shield,color,power}){
  const t=g.time,at=shift(start,v,range)
  const area=(p,r)=>g.enemies(u,r,p).filter(e=>!structure(e))
  const ring=(p,r,d=.4)=>g.effect('ring',p,p,color,d,r)
  const after=(delay,fn)=>g.later(u,delay,fn)
  const rank=u.ranks[i]-1,magic=u.magic||0,bonus=(u.bonus?.attack||0)
  switch(u.hero.id){
    case 110:{
      if(!i){
        ring(at,4,2.5)
        for(let j=0;j<5;j++)after(j*.5,()=>{
          ring(at,4)
          for(const e of area(at,4)){
            if(hit(e,(150+rank*30+.3*magic)/power)&&!(e.indomitable>g.time)){
              e.featherSlow=g.time+1;e.featherRate=.15+.03*rank
            }
          }
        })
      }
      if(i===1){
        shield(300+rank*30+.55*magic,3)
        u.wingSpeed=t+3
        burst(u,5,(200+40*rank+.4*magic)/power)
      }
      if(i===2){
        const volley=u.volley={direction:v,start:t,end:t+5,left:90}
        const damage=54+27*rank+.1*magic
        volley.fire=direction=>{
          volley.left--
          const target=area(u,24).filter(e=>front(u,e,direction)>0&&
            Math.abs((e.x-u.x)*direction.y-(e.y-u.y)*direction.x)<1.2)
            .sort((a,b)=>dist(u,a)-dist(u,b))[0]
          g.effect('arrow',u,target||shift(u,direction,24),'#ffdc72',.24,.25)
          if(target)hit(target,damage/power)
        }
        for(let j=0;j<90;j++)after(j/18,()=>{
          if(u.volley!==volley||!volley.left)return
          const angle=((j*7)%15-7)*.014
          const c=Math.cos(angle),s=Math.sin(angle)
          volley.fire({x:v.x*c-v.y*s,y:v.y*c+v.x*s})
        })
        after(5,()=>{if(u.volley===volley)u.volley=null})
      }
      break
    }
    case 152:
      castIce(g,u,i,at,area,hit)
      break
    case 123:
      castHalberd(g,u,i,{start,at,v,hit,area,shield,restore,bonus,color})
      break
    case 117:
      castHammer(g,u,i,{start,v,range,shift,area,hit})
      break
  }
}
