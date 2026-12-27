import {inSight} from './vision.js'
import {targetable} from './targeting.js'
import {vaultBolt} from './consort-yu.js'
import {vaultContact,vaultTracks} from './yu-timing.js'
import {impactTime} from './match-clock.js'
import {homingWait} from './projectiles.js'

// Flash changes the tracked position, not what the defender can see.
// Shroud must still see this spell in the ordered list of incoming hits.
export function vaultImpact(g,u,h,point=h){
  const a=u.vault,t=g.time
  if(!a||a.impact||a.target!==h||!u.hp||u.retired||u.team===h.team||
     !targetable(h,impactTime(t,0),a.life)||!vaultTracks(a.origin,point)||
     g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const at=impactTime(t,a.start+vaultContact-t)
  if(!(h.invulnerable>at))return {u,source:a,at,slot:2,spell:true,stun:true,power:0}
}

// After contact the volley no longer needs a spell hit. Show the remaining
// count and first arrival at a stationary destination. Only released shots
// enter damage forecasts, since the archer can still die before firing.
export function vaultRisk(g,h,point=h){
  const t=g.time,next=impactTime(t,0)
  let first=Infinity,count=0,contact=Infinity
  function bolt(s){
    const wait=Math.max(0,s.release-t)+homingWait(s,t,point)
    const at=impactTime(t,wait)
    if(at>s.expires+1e-8||h.immune>at||h.invulnerable>at)return
    count++
    first=Math.min(first,at)
  }
  for(const u of g.heroes){
    const a=u.vault
    if(!a||a.target!==h||a.blocked)continue
    if(!a.impact){
      const hit=vaultImpact(g,u,h,point)
      if(hit&&!(h.shroud>hit.at)&&(point!==h||!h.recall||h.recall>=hit.at-1e-8))
        contact=Math.min(contact,hit.at)
      continue
    }
    if(!u.hp||u.retired||u.team===h.team||h.life!==a.life||g.concealed(u,h.team)||!inSight(g,u,h.team,h))continue
    for(let i=a.fired;i<a.bolts;i++){
      const s=vaultBolt(a,i,point)
      if(targetable(h,impactTime(t,s.release-t),a.life))bolt(s)
    }
  }
  for(const s of g.shots){
    if(!s.yuBolt||s.done||s.v!==h||s.u.retired||s.u.team===h.team||
       !targetable(h,next,s.life)||g.concealed(s.u,h.team)||!inSight(g,s,h.team,h))continue
    bolt(s)
  }
  if(contact<Infinity&&contact<=first)return {at:contact,name:'Vaulting Shot'}
  if(count)return {at:first,name:count===1?'Vault bolt':'Vault bolts ×'+count,count}
}

export function vaultWarning(g,h=g.player){
  if(g.replay||g.botPlayer||g.winner!=null||g.settings.shotWarnings===false||!h.hp||
     h.teleportGuards||g.practice?.guard.has(h))return
  return vaultRisk(g,h)
}
