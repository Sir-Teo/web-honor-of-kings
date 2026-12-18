// Additional hero kits share the simulation clock, targeting and damage rules.
export const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
import {travel} from './nav.js'

const heal=(u,n)=>{if(u.hp)u.hp=Math.min(u.max,u.hp+n)}
const front=(u,e,v)=>(e.x-u.x)*v.x+(e.y-u.y)*v.y
const structure=e=>e.kind==='tower'||e.kind==='base'

export function iceShield(u){
  u.shield=450+.58*(u.magic||0)
  u.shieldUntil=Infinity
}
export function mechHit(g,u,e,damage,stun){
  if(e.invulnerable>g.time||structure(e)&&g.locked(e))return
  if(stun&&!(e.indomitable>g.time))e.stun=Math.max(e.stun,g.time+(structure(e)?1.2:1))
  g.hurt(u,e,damage)
  if(structure(e))heal(u,280)
}
export function castKit(g,u,i,{start,v,range,shift,hit,burst,line,dash,shield,color,power}){
  const t=g.time,at=shift(start,v,range)
  const area=(p,r)=>g.enemies(u,r,p).filter(e=>!structure(e))
  const ring=(p,r,d=.4)=>g.effect('ring',p,p,color,d,r)
  const after=(delay,fn)=>g.later(u,delay,fn)
  switch(u.hero.id){
    case 152:
      if(!i){g.scout(u,at,3.6,2);burst(at,3.6,2.25,0,2)}
      if(i===1){
        ring(at,3.5,.85)
        after(.85,()=>{
          ring(at,3.5)
          for(const e of area(at,3.5))if(hit(e,1.6,2.5,2)&&!(e.indomitable>g.time))e.frozen=g.time+2.5
        })
      }
      if(i===2){
        iceShield(u)
        for(let j=0;j<10;j++)after(j*.5,()=>burst(at,6,1.25,0,2))
      }
      break
    case 123:{
      const sweep=(r,leap)=>{
        const list=area(u,r).filter(e=>leap||front(u,e,v)>=0)
        if(list.some(e=>e.hero))u.enchant=g.time+8
        else if(!leap)u.enchant=0
        ring(u,r)
        for(const e of list)if(hit(e,leap?3.5:3,leap?1:0)&&u.enchant>g.time)heal(u,130)
      }
      if(!i)sweep(6,false)
      if(i===1){
        const souls=area(u,8).filter(e=>front(u,e,v)>=0&&hit(e,.55,0,3))
        ring(u,8)
        if(souls.length){
          shield(Math.min(3,souls.length)*(350+.07*(u.max-u.hero.hp)),5)
          for(let j=1;j<=4;j++)after(j,()=>{
            const n=u.shield*.25;u.shield-=n;heal(u,n*.5)
          })
        }
      }
      if(i===2){
        u.indomitable=t+.7
        ring(at,6,.65)
        after(.65,()=>{
          dash(range)
          sweep(6,true)
          const center={x:u.x,y:u.y}
          u.arena={center,until:g.time+6}
          const crossed=new Set()
          for(let j=0;j<24;j++)after(j*.25,()=>{
            if(j%4===0)ring(center,6,1)
            for(const e of area(center,6.7))if(dist(center,e)>5.3&&!crossed.has(e)){
              hit(e,.75,0,2);crossed.add(e)
            }
          })
        })
      }
      break
    }
    case 112:
      u.barrage=true
      if(!i)after(.3,()=>{g.scout(u,at,3.5,2);burst(at,3.5,2.8,0,2)})
      if(i===1){
        const inPath=area(start,140).filter(e=>front(start,e,v)>=0&&Math.abs((e.x-start.x)*v.y-(e.y-start.y)*v.x)<1.5)
        const target=inPath.filter(e=>e.hero).sort((a,b)=>dist(start,a)-dist(start,b))[0]
        for(const e of inPath)if(dist(start,e)<4&&!(e.indomitable>t))travel(e,v,4)
        const end=target||shift(start,v,140)
        g.effect('line',start,end,color,.35,1)
        if(target)burst(end,3,2.55)
      }
      if(i===2)for(let j=0;j<14;j++)after(j,()=>{
        const zone=shift(start,v,4+2*j),list=area(zone,7)
        g.scout(u,zone,7,1)
        ring(zone,7,1)
        if(list.length){
          const {x,y}=g.sample(list)
          ring({x,y},3,.45)
          after(.45,()=>burst({x,y},3,2.7,0,.6))
        }
      })
      break
    case 114:
      if(!i){shield(650+.16*(u.max-u.hero.hp),3);u.hasteUntil=t+3;u.slam=t+4}
      if(i===1){
        ring(u,5)
        for(const e of g.enemies(u,5))if(front(u,e,v)>.45*dist(u,e))mechHit(g,u,e,power*3,true)
      }
      if(i===2)for(let j=0;j<6;j++)after(j*.5,()=>{
        ring(u,5)
        for(const e of g.enemies(u,5)){
          mechHit(g,u,e,power*1.9,false)
          if(!structure(e)&&!(e.indomitable>g.time))e.slow=g.time+.5
        }
      })
      break
    case 117:
      if(!i){dash(5);u.hammer=t+4}
      if(i===1){
        const center=shift(start,v,Math.min(4,range))
        ring(center,3.5)
        after(.35,()=>{for(const e of area(center,3.5))hit(e,dist(center,e)<1.8?5.25:3.5)})
      }
      if(i===2){
        u.breeze=t+3.2
        for(let j=0;j<8;j++)after(.4*j,()=>{
          ring(u,5)
          if(j<4){u.shield+=80+40*(u.ranks[2]-1);u.shieldUntil=t+4}
          for(const e of area(u,5))hit(e,dist(u,e)>3?2.25:1.5)
        })
      }
      break
    case 153:
      if(!i){
        const list=area(u,4.5).sort((a,b)=>Number(!!b.hero)-Number(!!a.hero)||a.hp-b.hp)
        burst(u,4.5,2)
        if(list.length)after(.16,()=>{if(list[0].hp)hit(list[0],2)})
      }
      if(i===1){
        g.effect('line',start,shift(start,v,14),color,.3,1)
        for(const e of area(start,14).sort((a,b)=>dist(start,a)-dist(start,b))){
          if(front(start,e,v)<0||Math.abs((e.x-start.x)*v.y-(e.y-start.y)*v.x)>1.4)continue
          if(hit(e,1,0,2)&&e.hp){
            const mark=e.dagger={owner:u}
            after(3,()=>{
              if(e.dagger!==mark||!e.hp)return
              e.dagger=null;g.hurt(u,e,140+.12*(e.max-e.hp))
            })
          }
          if(e.hero)break
        }
      }
      if(i===2){line(9,2,3.6);dash(9)}
      break
  }
}
