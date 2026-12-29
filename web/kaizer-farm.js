import {advanceBlade,bladeFrame,isolatedMultiplier,tempestPoint} from './kaizer.js'
import {pendingTempest} from './tempest-contacts.js'
import {advanceTime,tickRate} from './match-clock.js'
import {halberdPoint} from './lu-bu.js'
import {enemyDistance} from './targeting.js'
import {coversStrike} from './strike-shapes.js'
import {adjustedDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'

const flying=u=>u.blade?.x!=null&&u.blade.target!==u
const slash=job=>job.fn.field?.kind==='tempest'

export function pendingBlades(g,team){
  return g.heroes.some(u=>u.team===team&&flying(u))||
    g.queue.some(job=>slash(job)&&job.u.team===team)
}

// Copy a released blade, retaining the current leg, spent hits and
// original life lock. A hidden locked unit gives away no future bounces.
function copyBlade(u,frame){
  const shot=u.blade
  const body=e=>frame.units.find(b=>b.target===e)
  const target=shot.target&&body(shot.target)
  if(shot.target&&!target)return
  const caster=Object.assign(Object.create(u),{cd:u.cd.slice()})
  const seen=new Set([...shot.seen].map(e=>body(e)??e))
  caster.blade={...shot,u:caster,seen,target,restore:()=>{}}
  return caster
}

// Last-hit estimates hold lane units at their visible positions. Run the
// blade before queued sword scans, as in Match.tick. A dead soldier can no
// longer take a bounce or deny isolation to the next cut or basic attack.
export function bladeContacts(g,team,limit,record){
  const frame=bladeFrame(g,team,e=>g.concealed(e,team))
  frame.paths=g.paths
  const blades=[],cuts=[]
  for(const u of g.heroes){
    if(u.team!==team||u.retired||!u.hp||!flying(u))continue
    const caster=copyBlade(u,frame)
    if(caster)blades.push({u,caster})
  }
  for(const job of g.queue){
    if(!slash(job)||job.u.team!==team)continue
    const steps=pendingTempest(g,job)
    if(!steps?.length)continue
    const source=job.fn.field
    cuts.push({u:job.u,steps,power:source.power,seen:new Set(source.seen)})
  }
  function hit(u,b,power,n,cut,point){
    const e=b.target,t=frame.time
    if(b.immune>t||b.invulnerable>t||b.shroud>t)return false
    if(e.kind==='minion'&&!e.teleportGuards&&!g.practice?.guard.has(e)){
      const amount=adjustedDamage(frame,u,e,power,b.hp,undefined,point)*defenseMultiplier(u,e,t,false)
      b.hp=Math.max(0,b.hp-amount)
      record(u,e,n,cut,power,point,!b.hp)
    }
    return true
  }
  for(let n=1;n<=limit;n++){
    frame.time=advanceTime(g.time,n/tickRate)
    let more=false
    for(const {u,caster} of blades){
      if(!flying(caster))continue
      // The blade lands just before Kaizer's own movement on this tick.
      const point=u.tempestDash?tempestPoint(u.tempestDash,advanceTime(g.time,(n-1)/tickRate)):u
      advanceBlade(frame,caster,1/tickRate,(_,shot,b)=>hit(u,b,shot.damage,n,false,point))
      if(flying(caster))more=true
    }
    for(const {u,steps,power,seen} of cuts){
      if(n<steps.at(-1).n)more=true
      const f=steps[n-steps[0].n]
      if(!f)continue
      const radius=Math.hypot(f.hi,f.width)
      const foes=frame.units.filter(b=>{
        const p=halberdPoint(b,frame.time)
        return p&&enemyDistance(u,b,f.origin,radius,frame.time,p)>=0&&coversStrike(f,f.origin,f.v,p)
      })
      const strength=power*(foes.length===1?isolatedMultiplier:1)
      for(const b of foes){
        if(seen.has(b.target)||b.immune>frame.time)continue
        seen.add(b.target)
        hit(u,b,strength,n,true,f.point)
      }
    }
    if(!more)break
  }
}
