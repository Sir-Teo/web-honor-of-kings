import {fork} from './unit.js'
import {skillCost} from './skill-mana.js'
import {hammerDamage,hammerLanding,hammerPoint,hammerPulseAt,hurricaneHammer,initialSpinSpeed,spinPulses} from './wuyan.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {steerBefore,steeringInput} from './ground-steering.js'
import {skillDelay} from './skill-buffer.js'

function release(g,slot){
  const {player:u,input:i,time:t}=g,q=i.bufferedSkill
  if(!u.ranks[slot]||u.cd[slot]>t||u.mana<skillCost(u,slot)||u.teleport||u.recall)return
  const delay=skillDelay(g,slot)
  if(delay&&(!delay.queue||!delay.ticks))return
  const start=advanceTime(t,(delay?.ticks??0)/tickRate)
  if(!i.preview&&(q?.i!==slot||q.life!==u.life||start>q.until+1e-8))return
  return start
}

// A dash moves before the pulse on its contact tick. Walking happens
// afterwards, including the unused fraction of a dash's landing tick.
export function hammerPlan(g,flash){
  const {player:u,input:i,time:t}=g,spin=u.hurricane
  if(!spin&&(i.preview?i.shape!==hurricaneHammer:i.bufferedSkill?.i!==2))return
  const start=spin?spin.start:release(g,2)
  if(start==null)return
  const count=spin?.count??0,at=impactTime(t,hammerPulseAt({start},count)-t)
  let center=flash||u,resume=t,slot=flash?3:2
  if(u.hammerDash&&!(u.stun>advanceTime(t,1/tickRate))){
    center=hammerPoint(flash?{...flash,hammerDash:u.hammerDash}:u,t,at-t)
    resume=u.hammerDash.end
  }
  if(u.quake)resume=impactTime(t,u.quake.end-t)-1/tickRate
  const moving=steeringInput(g)
  const walk=(walker,end)=>moving&&end>resume?steerBefore(g,walker,end,resume,center):center
  if(spin){
    const aim=i.preview?i.dashPath&&i.preview:i.bufferedSkill?.i===0&&i.bufferedSkill.aim
    const dash=aim?release(g,0):undefined
    if(dash!=null&&dash<at){
      center=hammerLanding({...walk(u,dash),hurricane:spin},aim,at-dash)
      slot=0
    }else center=walk(u,at)
  }else if(moving){
    // A queued spin takes effect before walking on the release tick.
    center=walk(u,start)
    resume=Math.max(resume,start-1/tickRate)
    const walker=Object.assign(fork(u),{hurricane:{speed:initialSpinSpeed(u)}})
    center=walk(walker,at)
  }
  return {spec:hurricaneHammer,center,at,slot,left:spinPulses-count,base:spin?.power??hammerDamage(u,2)}
}
