// Additional hero kits share the simulation clock, targeting and damage rules.
export const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
import {travel,open} from './nav.js'

export function restore(g,u,n){if(u.hp)u.hp=Math.min(u.max,u.hp+n*(u.wounded>g.time?.5:1))}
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
  if(structure(e))restore(g,u,280)
}
export function resolve(u,count){
  u.resolve=Math.min(6,(u.resolve||0)+count)
}

export function scatter(g,u){
  const volley=u.volley
  if(!volley||g.time<volley.start+.35||g.time>=volley.end)return false
  const count=volley.left
  u.volley=null
  u.action='Spell3_4';u.busy=g.time+.6
  for(const foe of g.enemies(u,5)){
    if(structure(foe)||foe.invulnerable>g.time||foe.indomitable>g.time)continue
    foe.dread=g.time+2
    foe.stun=Math.max(foe.stun,g.time+.5)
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

export function thunderAttack(g,u,v,power){
  const t=g.time,melee=dist(u,v)<=3.6,enhanced=u.thunderHit>t,legacy=u.legacyUntil>t
  u.action=enhanced?'Atk4':melee?'Atk2':'Atk1'
  if(melee){u.next=t+u.interval*.7;u.busy=Math.min(u.busy,u.next)}
  if(!structure(v)){
    if(legacy||melee)resolve(u,legacy?2:1)
    if(enhanced){
      u.thunderHit=0
      restore(g,u,75+Math.round(75*(u.level-1)/14)+.012*(u.bonus?.health||0))
      const damage=85+Math.round(85*(u.level-1)/14)+.45*(u.magic||0)
      for(const e of g.enemies(u,legacy?5:3,v))if(!structure(e))
        g.hurt(u,e,damage*(melee||e===v?1:.75),true)
    }
  }
  if(!melee)g.effect('bolt',u,v,'#9ffaff',.32)
  g.hurt(u,v,power)
  if(legacy&&!melee){
    let source=v
    const seen=new Set([v])
    for(let i=0;i<3;i++){
      const next=g.enemies(u,5,source).filter(e=>!structure(e)&&!seen.has(e)).sort((a,b)=>dist(a,source)-dist(b,source))[0]
      if(!next)break
      seen.add(next)
      g.effect('bolt',source,next,'#9ffaff',.32)
      g.hurt(u,next,power*.5)
      source=next
    }
  }
}

export function castKit(g,u,i,{start,v,range,shift,hit,burst,line,dash,shield,color,power}){
  const t=g.time,at=shift(start,v,range)
  const area=(p,r)=>g.enemies(u,r,p).filter(e=>!structure(e))
  const ring=(p,r,d=.4)=>g.effect('ring',p,p,color,d,r)
  const after=(delay,fn)=>g.later(u,delay,fn)
  const rank=u.ranks[i]-1,magic=u.magic||0,bonus=(u.bonus?.attack||0)+(u.armorUntil>t?100:0)
  const allies=r=>g.heroes.filter(a=>a.team===u.team&&a.hp&&dist(a,u)<=r)
  function projectile(width=1.6){
    const e=area(start,14).filter(e=>front(start,e,v)>=0&&Math.abs((e.x-start.x)*v.y-(e.y-start.y)*v.x)<width)
      .sort((a,b)=>front(start,a,v)-front(start,b,v))[0]
    g.effect('line',start,e||shift(start,v,14),color,.25,width)
    return e
  }
  function ricochet(limit,repeats,strike){
    const visits=new Map()
    function bounce(e,left){
      if(!e?.hp)return
      const n=visits.get(e)||0
      visits.set(e,n+1)
      if(!strike(e,n)||left<=1)return
      after(.25,()=>{
        const next=area(e,7).filter(a=>a!==e&&(visits.get(a)||0)<repeats)
          .sort((a,b)=>dist(e,a)-dist(e,b))[0]
        if(next){
          g.effect('line',e,next,color,.23,1)
          bounce(next,left-1)
        }
      })
    }
    bounce(projectile(),limit)
  }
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
    case 537:{
      const damage=(240+48*rank+.5*magic)/power
      if(i<2){u.thunderHit=t+5;u.next=t}
      if(!i){
        line(6,2,damage)
        dash(6)
        shield(360+72*rank+.055*(u.bonus?.health||0),2.5)
      }
      if(i===1){
        const e=projectile()
        const center=e?{x:e.x,y:e.y}:shift(start,v,14)
        ring(center,4,.4)
        after(.35,()=>{
          for(const foe of area(center,4)){
            if(!hit(foe,damage,.35)||foe.indomitable>g.time)continue
            const d=dist(foe,start)
            travel(foe,d?{x:(foe.x-start.x)/d,y:(foe.y-start.y)/d}:v,Math.max(1,4-d*.22))
          }
        })
      }
      if(i===2){
        u.rising=u.indomitable=t+1.5
        u.breeze=t+1.5;u.busy=t+1.5
        u.landing=start
        const struck=new Set()
        for(let j=0;j<5;j++)after(j*.3,()=>{
          const enemies=area(u,8).sort((a,b)=>Number(!!b.hero)-Number(!!a.hero)||dist(u,a)-dist(u,b))
          const foe=enemies.find(a=>!struck.has(a))||enemies[0]
          if(!foe)return
          struck.add(foe)
          g.effect('bolt',u,foe,color,.32)
          if(hit(foe,(100+50*rank+.22*magic)/power)){
            resolve(u,1)
            shield(u.shield+160+80*rank+.025*(u.bonus?.health||0),2)
          }
        })
        after(1.5,()=>{
          if(!open(u.x,u.y))Object.assign(u,u.landing)
          u.legacyUntil=g.time+8
          burst(u,6,(200+rank*100+.45*magic)/power)
        })
      }
      break
    }
    case 129:{
      const rage=n=>{
        if(!n)return
        u.rage=Math.min(6,(u.rageEnd>t?u.rage:0)+n)
        u.rageEnd=t+6
        u.range=u.hero.range+.35*u.rage
      }
      rage(2*Number(u.stun>t)+2*Number(u.silence>t)+Number(u.slow>t||u.chill>t))
      Object.assign(u,{stun:0,silence:0,slow:0,chill:0,frozen:0})
      if(!i){u.rush=t+3;u.empowered=t+4}
      if(i===1){
        const count=burst(u,4,(350+rank*70+1.1*bonus)/power,0,2)
        u.outburst=t+3;u.intensity=count?1:.5
      }
      if(i===2){
        dash(Math.min(range,8));ring(u,4)
        for(const e of area(u,4)){
          if(hit(e,(320+rank*160+.9*bonus)/power,0,3,true)&&e.hero)rage(1)
        }
        u.fury=t+5
      }
      break
    }
    case 184:
      if(!i){
        u.hasteUntil=t+3
        for(let j=0;j<6;j++)after(j*.5,()=>{
          ring(u,8)
          for(const a of g.units)if(a.team===u.team&&(a.hero||a.kind==='minion')&&dist(u,a)<=8)
            restore(g,a,(60+rank*12+.2*magic)*(a.hero?1:.5))
        })
      }
      if(i===1)ricochet(6,2,(e,n)=>hit(e,(270+rank*48+.48*magic)/power*(n?.25:1),n?.1875:.75))
      if(i===2)for(let j=0;j<10;j++)after(j*.5,()=>{
        const a=allies(8).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
        if(!a)return
        ring(a,2)
        restore(g,a,90+rank*45+.45*magic)
        a.ward=200+rank*100+.3*magic;a.wardEnd=g.time+.5
      })
      break
    case 118:{
      u.breeze=t+2
      if(!i){
        const e=projectile()
        if(e&&hit(e,(200+rank*40+.2*magic)/power)){
          const explode=()=>{
            if(e.bomb!==explode)return
            e.bomb=null
            burst(e,4,(575+rank*115+.6*magic)/power,0,2)
          }
          e.bomb=explode
          if(!e.hp)explode()
          else g.later(e,3,explode)
        }
      }
      if(i===1){
        ring(u,9)
        for(const a of allies(9)){
          const flux=a.flux={damage:0}
          a.hasteUntil=t+2
          g.later(a,2,()=>{
            if(a.flux===flux){restore(g,a,flux.damage*.25);a.flux=null}
          })
        }
      }
      if(i===2){
        const e=projectile(2)
        const center=e?{x:e.x,y:e.y}:shift(start,v,14)
        ring(center,6,5)
        for(const a of area(center,6)){
          if(hit(a,(500+rank*250+.45*magic)/power,0,1)&&!(a.indomitable>t)){
            a.silence=g.time+1
            if(a.beam>t){a.beam=t;a.busy=t}
          }
        }
        after(5,()=>burst(center,6,(1500+rank*750+1.35*magic)/power))
      }
      break
    }
    case 193:{
      if(!i){
        let returned=false
        ricochet(4,1,e=>{
          if(!hit(e,(300+rank*60+.85*bonus)/power,0,returned?2:1))return false
          if(!returned){
            restore(g,u,350+.05*(u.bonus?.health||0))
            u.cd[0]-=(u.cd[0]-t)*.3
            u.brand=u.breeze=t+3;returned=true
          }
          return true
        })
      }
      if(i===1){
        for(let j=0;j<2;j++)after(j*.27,()=>{
          const foes=area(u,5).filter(e=>front(u,e,v)>=0&&Math.abs((e.x-u.x)*v.y-(e.y-u.y)*v.x)<3)
          g.effect('line',u,shift(u,v,5),color,.25,3)
          for(const e of foes)hit(e,(160+rank*32+.6*bonus)/power*(foes.length===1?1.5:1),j)
        })
        u.empowered=t+4
      }
      if(i===2)after(1,()=>{
        u.armorUntil=g.time+8
        u.armorHealth=500+rank*250
        u.hp+=u.armorHealth;u.max+=u.armorHealth
        u.breeze=u.armorUntil
        const pulse=damage=>{
          ring(u,4)
          for(const e of area(u,4))g.hurt(u,e,damage,true)
        }
        pulse(250+rank*125+.25*bonus)
        for(let j=1;j<=16;j++)after(j*.5,()=>pulse(50+rank*25+.16*(bonus+100)))
      })
      break
    }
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
        for(const e of list)if(hit(e,leap?3.5:3,leap?1:0)&&u.enchant>g.time)restore(g,u,130)
      }
      if(!i)sweep(6,false)
      if(i===1){
        const souls=area(u,8).filter(e=>front(u,e,v)>=0&&hit(e,.55,0,3))
        ring(u,8)
        if(souls.length){
          shield(Math.min(3,souls.length)*(350+.07*(u.max-u.hero.hp)),5)
          for(let j=1;j<=4;j++)after(j,()=>{
            const n=u.shield*.25;u.shield-=n;restore(g,u,n*.5)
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
