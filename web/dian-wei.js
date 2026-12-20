import {controlDuration} from './boots.js'
import {shape,reach} from './aim.js'
import {dist,clearControl} from './kits.js'
import {clearSlows} from './traits.js'
import {destination} from './lu-bu.js'
import {swingRelease} from './attack-motion.js'
import {rushLock,stompTime,stompWave,leapStart,leapTime,cleaveTime,dianPoint} from './dian-motion.js'

const unit=e=>e.kind!=='base'&&e.kind!=='tower'
export const ragePerStack=u=>14+u.level
export const rageAttack=(u,t)=>u.rageEnd>t?u.rage*ragePerStack(u):0
const reachPerStack=.35
export const maxRageReach=6*reachPerStack
export const chargeRange=u=>u.hero.range+maxRageReach
export function dianDamage(u,i,t){
  const rank=u.ranks[i]-1,bonus=(u.bonus?.attack||0)+rageAttack(u,t)
  return [220+44*rank+.5*bonus,350+70*rank+1.1*bonus,320+160*rank+.9*bonus][i]
}
export function outburstHeal(u,damage){
  const rank=u.ranks[1]-1
  return u.intensity*(30+6*rank+(.2+.04*rank)*damage)
}

function gainRage(u,t,count){
  if(!count)return
  u.rage=Math.min(6,(u.rageEnd>t?u.rage:0)+count)
  u.rageEnd=t+6
  u.range=u.hero.range+reachPerStack*u.rage
}

export function leapTarget(g,u,aim){
  const spec=shape(u.hero,2)
  const point=aim?{x:u.x+aim.x*reach(spec,aim),y:u.y+aim.y*reach(spec,aim)}:u
  return g.enemies(u,spec.reach).filter(e=>unit(e)&&!g.concealed(e,u.team)&&!(e.invulnerable>g.time))
    .sort((a,b)=>(aim?0:Number(!!b.hero)-Number(!!a.hero))||dist(a,point)-dist(b,point))[0]
}

// Keep the damage preview and the committed jump on the same open ground.
export function leapLanding(start,target){
  const d=dist(start,target),f=Math.max(0,1-1.25/(d||1))
  return destination(start,{x:start.x+(target.x-start.x)*f,y:start.y+(target.y-start.y)*f})
}

export function castDian(g,u,i,{start,target,hit,color}){
  const t=g.time
  const hard=Number(u.stun>t)+Number(u.silence>t)
  clearControl(u)
  const soft=clearSlows(u,t)
  gainRage(u,t,2*hard+soft)
  if(!i){
    u.busy=t+rushLock
    u.rush=t+3;u.empowered=t+4
    return
  }
  const power=dianDamage(u,i,t),rank=u.ranks[i]-1
  const land=()=>{
    let count=0,heroes=0
    g.effect('ring',u,u,color,stompWave,4).dian=i===2?'leap':'stomp'
    for(const e of g.enemies(u,4)){
      if(!unit(e)||i===1&&e.immune>g.time||!hit(e,1,0,0,i===2,power))continue
      count++
      if(e.hero)heroes++
      if(e.hp&&!(e.indomitable>g.time)){
        e.dianRate=i===1?.25+.05*rank:.3+.15*rank
        e.dianSlow=g.time+(i===1?2:3)*controlDuration(e,g.time)
      }
    }
    if(i===1){
      u.outburst=g.time+3;u.intensity=count?1:.5
    }else if(count){
      gainRage(u,g.time,heroes)
      u.fury=g.time+5
    }
  }
  if(i===1)g.later(u,stompTime,land)
  else{
    const end=leapLanding(start,target)
    u.dianStart=t
    u.dianMotion={start,end,from:t+leapStart,until:t+leapTime,land,life:u.life}
  }
}

export function beginCleave(g,u,v,shot){
  const start={x:u.x,y:u.y},d=dist(u,v)
  const f=d>u.range?1-1.5/d:0
  const end=destination(start,{x:u.x+(v.x-u.x)*f,y:u.y+(v.y-u.y)*f})
  u.action='Spell4'
  const until=g.time+cleaveTime(u.busy-g.time)
  swingRelease(u,until)
  u.dianMotion={start,end,from:g.time,until,life:u.life,cleaveTarget:v,land(){
    if(v.life!==shot.life||!v.hp||dist(u,v)>chargeRange(u))return
    g.effect('ring',v,v,'#ffc071',.28,3).dian='cleave'
    for(const e of g.enemies(u,3,v)){
      if(e!==v&&!unit(e))continue
      g.shots.push({...shot,x:e.x,y:e.y,v:e,life:e.life})
    }
  }}
}

export function advanceDian(g,u){
  const motion=u.dianMotion
  const {until,land,cleaveTarget}=motion
  if(cleaveTarget&&g.concealed(cleaveTarget,u.team))motion.lostTarget=true
  const p=dianPoint(motion,g.time)
  u.x=p.x;u.y=p.y
  if(g.time+1e-8>=until){
    u.sweepLandedAt=until
    u.dianMotion=null
    if(!motion.lostTarget)land()
  }
}
