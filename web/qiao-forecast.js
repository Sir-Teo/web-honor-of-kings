import {heroSpellHit} from './lane-time.js'
import {advanceFan,fanPower,sweepWind} from './xiao-qiao.js'
import {fanFront,fanSpeed,windLaunch} from './qiao-timing.js'
import {steering,steeringPath} from './ground-steering.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {fallingMeteor} from './meteor-contacts.js'
import {targetable} from './targeting.js'

// The spent targets reset at the turn. The damage penalty survives it.
// Only the local player supplies a direction for the return path.
export function copyFan(g,frame,a,bodies,contact,clock){
  const caster=Object.create(a)
  const walk=steering(g,a)&&steeringPath(g,caster)
  const seen=new Set(Array.from(a.fan.seen,m=>bodies.get(m)))
  caster.fan={...a.fan,seen,hit(m,mult,stun,slow,pure,power){
    if(m.hero){
      const hit={u:a,at:frame.time,power,magic:true,spell:true,attackPoint:{x:caster.x,y:caster.y}}
      if(!heroSpellHit(g,m,hit))return false
      if(!m.hp)clock?.explode(m,'fan')
    }else if(!contact(caster,m,power))return false
    // A successful hit accelerates the catcher before the next sweep.
    caster.breeze=Math.max(caster.breeze||0,advanceTime(frame.time,2))
    return true
  }}
  return {caster,walk}
}

export function campQiao(g,pack,horizon,include){
  const fans=g.heroes.filter(a=>a.hp&&a.fan?.x!=null&&
    include(a.fan,(horizon-g.time)*fanSpeed+Math.hypot(fanFront,a.fan.width),a))
  const jobs=[],winds=new Map()
  for(const [order,{at:due,fn}] of g.queue.entries()){
    if(due>horizon+1e-8)continue
    const w=fn.breeze,meteor=fn.meteor
    if(w?.strike){
      if(!winds.has(w))winds.set(w,include(w,w.radius,w.strike.u))
      if(!winds.get(w))continue
    }else if(!meteor?.owner||!pack.includes(meteor.target)||!fallingMeteor(meteor,g.time)||
      !include(meteor.target,0,meteor.owner))continue
    jobs.push({at:impactTime(g.time,due-g.time),order,w,meteor})
  }
  if(fans.length||jobs.length)return {fans,jobs}
}

export function qiaoFlight(g,plan,frame,bodies,target,hits,spellLands,damageOther,clock){
  const fields=new Map(),throws=new Map()
  const guarded=g.practice&&new Set(Array.from(g.practice.guard,m=>bodies.get(m)))
  function hit(a,m,power,name,stun,order,fanReturn=false){
    const at=frame.time
    if(m.invulnerable>at)return false
    const caster=throws.get(a)?.caster
    if(m===target&&!guarded?.has(m)&&!m.teleportGuards&&!(a.fury>at)){
      // Only an outward sweep can justify saving Smite. Allow for
      // the maximum penalty even if a new target crosses its path.
      const minimum=order==null?fanPower(a.fan.power,Infinity):power
      hits.push({u:a,at,order,power,minimum,magic:true,name,qiao:true,fanReturn})
    }
    if(!spellLands(m,caster??a,stun,at))return false
    // A soldier killed on the outward pass cannot weaken the return.
    if(m!==target)damageOther(a,m,power,'wave',caster)
    if(caster&&order!=null)caster.breeze=Math.max(caster.breeze||0,advanceTime(at,2))
    return true
  }
  for(const a of plan.fans){
    throws.set(a,copyFan(g,frame,a,bodies,(caster,m,power)=>{
      const returning=caster.fan.left<=0
      return hit(a,m,power,returning?'Fan return':'Fan',0,undefined,returning)
    },clock))
  }
  const flying=[...throws.values()]
  const last=Math.max(...plan.jobs.map(j=>j.at))
  return {
    pending:()=>frame.time<last||flying.some(t=>t.caster.fan),
    advance(){
      for(const {at,order,w,meteor} of plan.jobs){
        if(at!==frame.time)continue
        if(w){
          if(!fields.has(w))fields.set(w,new Set(Array.from(w.struck,m=>bodies.get(m))))
          const {u,power}=w.strike
          sweepWind(frame,u,w,w.radius,fields.get(w),m=>hit(u,m,power(),'Breeze',windLaunch,order))
        }else{
          const m=bodies.get(meteor.target)
          if(m&&!m.returning&&targetable(m,at,meteor.life))hit(meteor.owner,m,meteor.power,'Meteor',0,order)
        }
      }
      for(const {caster} of flying)if(caster.fan)advanceFan(frame,caster,1/tickRate)
    },
    walk(members){
      // The fan aims before movement. Monsters follow after the hero
      // walks, including the speed boost from a hit on this tick.
      for(const {caster,walk} of flying)if(walk)
        Object.assign(caster,walk(advanceTime(frame.time,1/tickRate)))
      for(const m of members)if(throws.has(m.aggro))m.aggro=throws.get(m.aggro).caster
    }
  }
}
