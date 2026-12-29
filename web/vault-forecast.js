import {vaultBolt,vaultPosition,vaultDamage,yuTier} from './consort-yu.js'
import {strikeDashPoint} from './strike-motion.js'
import {vaultContact,vaultFlights} from './yu-timing.js'
import {advanceTime,tickRate} from './match-clock.js'
import {projectSequence} from './team-aid.js'
import {controlDuration} from './boots.js'
import {shieldTotal} from './kits.js'
import {advanceNimbus,copyNimbus,endRecall} from './wukong.js'
import {travel} from './nav.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// Project the first contact and the separately homing bolts in tick
// order. Only the initial contact can trigger Shroud or grant Ice Armor.
function volley(g,plan,bolts){
  const u=g.player
  const {target:v,start,impact,track}=plan
  const cast={...plan,bolts,damage:vaultDamage(u.ranks[2]-1,u.bonus?.attack||0)}
  const flights=vaultFlights[bolts-1],active=[],p={...impact}
  const hits=[{u,at:plan.at,power:0,spell:true,stun:true,slot:2}]
  const resist=v.indomitable>plan.at,scale=controlDuration(v,plan.at)
  const stun=advanceTime(plan.at,.5*scale),slow=plan.at+2*scale
  if(plan.rider){
    p.recall=plan.rider.recall
    copyNimbus(p,plan.rider)
    if(!resist)endRecall(p)
  }
  let fired=0
  for(let n=Math.ceil(vaultContact*tickRate-1e-8);fired<bolts||active.length;n++){
    const age=n/tickRate,at=advanceTime(start,age)
    // Contact normally stops the dash. With control immunity the
    // remaining movement changes the target and homing flight times.
    if(plan.dash&&resist){
      const {x,y}=strikeDashPoint(g,v,at)
      p.x=x
      p.y=y
    }
    while(fired<bolts&&age+1e-9>=flights[fired].release)active.push(vaultBolt(cast,fired++,p))
    for(let i=0;i<active.length;){
      const shot=active[i]
      if(at>shot.expires+1e-8){active.splice(i,1);continue}
      const dx=p.x-shot.x,dy=p.y-shot.y,d=Math.hypot(dx,dy)
      const move=shot.speed*Math.min(1/tickRate,Math.max(0,at-shot.release))
      if(d<=move+shot.hitRadius+1e-8){
        hits.push({u,at,power:shot.damage,secondary:true,attackPoint:vaultPosition(cast,age)})
        // A control-immune rider keeps flying until a damaging bolt
        // interrupts the channel, including a fully shielded hit.
        if(p.nimbus&&!(v.immune>at||v.invulnerable>at||v.teleportGuards||g.practice?.guard.has(v)))endRecall(p)
        active.splice(i,1)
      }else{
        shot.x+=move*dx/d
        shot.y+=move*dy/d
        i++
      }
    }
    if(p.nimbus){
      // Stop the pre-return damage estimate before fountain healing.
      if(at>=p.recall)break
      advanceNimbus(p,at)
    }
    if(track&&(resist||at>=stun))
      travel(p,{x:track.dx,y:track.dy},track.speed*(resist||at>=slow?1:.1)/tickRate)
  }
  return hits
}

export function vaultForecast(g,plan){
  if(!plan)return
  if(plan.unmarked)return {hint:'Aim lock breaks'}
  if(plan.out)return {hint:plan.lost?'Lock breaks before contact':'Out of range at release'}
  const {target:v,at}=plan,u=g.player
  const bolts=1+yuTier(u,plan.start),hits=volley(g,plan,bolts)
  const [contact,...events]=projectSequence(g,v,hits)
  const time=(at-g.time).toFixed(1)+'s'
  if(contact.blocked)return {hint:contact.blocked+' · No bolts',label:'Contact in '+time,blocked:true}
  const label=contact.controlImmune?'No stun · '+time:'Stun in '+time
  if(plan.rider&&hits.length===1)return {label,hint:'No bolts before landing',hits,bolts}
  let remaining=v.hp,absorbed=0,outcome
  if(g.practice?.guard.has(v)||v.teleportGuards)outcome='Immune'
  else{
    for(const e of events){
      if(e.blocked)continue
      remaining=e.hp
      absorbed+=Math.max(0,e.damage-e.hpLoss)
      if(!remaining){
        if(curtainReady(v,e.hit.at)){remaining=1;outcome='Destiny'}
        else outcome=sanctuaryReady(v,e.hit.at)?'Revive':'KO'
        break
      }
    }
    if(remaining>=v.hp)outcome=absorbed?'Shielded':'Immune'
  }
  const hint=bolts+(bolts===1?' bolt':' bolts')+' · '+(outcome||Math.ceil(remaining)+' HP')
  return {hint,label,bolts,remaining,absorbed:Math.min(shieldTotal(v,g.time),absorbed),hits}
}
