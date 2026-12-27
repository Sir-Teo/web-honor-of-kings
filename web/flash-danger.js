import {vaultRisk} from './vault-danger.js'
import {excaliburImpact} from './excalibur-danger.js'
import {flashDash} from './dash-danger.js'
import {meleeLanding} from './melee-threats.js'
import {flashShot} from './shot-danger.js'
import {flashBomb} from './bomb-safety.js'
import {flashPiercing} from './piercing-danger.js'
import {judgmentImpact} from './judgment.js'
import {blastProtected,flashTooLate} from './blast-danger.js'
import {spellLanding} from './ground-danger.js'
import {inSight} from './vision.js'
import {impactCountdown} from './match-clock.js'
import {fanPath,fanArrival} from './fan-contacts.js'
import {beamHits,beamGap,pulsesLeft,pulseAt} from './beam.js'
import {whirlContacts} from './whirl-contacts.js'
import {spinFrames,spinPower,visibleSpin,exposedToSpin,physicalSpinFrames,spinExposure} from './spin-contacts.js'
import {fireLaneHit,barrageHits} from './barrage-contacts.js'
import {cinderContact,cinderFrames,cinderHits} from './cinder-contacts.js'

// Compare the current position with the reachable landing. Flash cancels
// Recall. Only an actual hit before the return warrants a "Clears" cue.
function movingSpells(g,h,point,consider){
  const t=g.time
  function compare(name,label,before,after){
    if(after!=null)consider({label,at:after,clear:false})
    else if(before!=null&&(!h.recall||h.recall>=before-1e-8))
      consider({label:'Clears '+name,at:before,clear:true})
  }
  // A locked orb already has a ground warning. Until then Flash can
  // change which body slows it, including a change of blast time.
  for(const p of g.judgments){
    if(p.warning||p.drawing||p.u.team===h.team||p.u.retired||!inSight(g,p,h.team,h)||g.concealed(p.u,h.team))continue
    const zone={kind:'judgment'}
    const blast=target=>{
      const at=judgmentImpact(g,p,h,()=>target)
      if(at!=null&&!(h.invulnerable>at||h.untargetableUntil>at)&&!blastProtected(g,h,zone,at,target))return at
    }
    const before=blast(h),after=blast(point)
    if(before!=null&&after==null&&flashTooLate(h,{zone,at:before}))
      consider({label:'Flash locked · Judgment',locked:true,at:before,clear:false})
    else compare('Judgment','In Judgment',before,after)
  }
  for(const u of g.heroes){
    if(u.team===h.team||!u.hp||u.retired)continue
    if(u.excalibur){
      const before=excaliburImpact(g,u,h),after=excaliburImpact(g,u,h,point)
      const exposed=impact=>impact&&!(h.shroud>impact.at)?impact.at:undefined
      if(after?.locked&&exposed(after))consider({label:'Still targeted',locked:true,at:after.at,clear:false})
      else compare('Excalibur','In Excalibur',exposed(before),exposed(after))
    }
    const fan=u.fan
    if(fan?.x!=null&&inSight(g,fan,h.team,h)){
      // A hidden thrower gives away no return direction. Both positions
      // keep the real hero's visit history on the current pass.
      const legs=fanPath(t,u,fan,g.concealed(u,h.team)?null:u)
      const first=p=>barrageHits(h,legs.map(l=>fanArrival(t,l,h,p)?.at).filter(at=>at!=null)).first
      compare('fan','In fan path',first(h),first(point))
    }
    if(u.beam>t&&!g.concealed(u,h.team)&&inSight(g,u,h.team,h)){
      const times=[]
      for(let i=beamHits-pulsesLeft(u,t);i<beamHits;i++)times.push(pulseAt(u,t,i))
      const {first}=barrageHits(h,times)
      compare('beam','In beam',beamGap(u,h)<=0?first:null,beamGap(u,point)<=0?first:null)
    }
    if((u.whirls||u.warrior)&&visibleSpin(g,u,h)){
      if(u.whirls){
        const first=p=>whirlContacts(g,u,h,p).find(f=>!f.blocked)
        const after=first(point)
        compare('Whirl',after?.marked&&h.immune>after.at?'Whirl mark':'In Whirl',first(h)?.at,after?.at)
        continue
      }
      const frames=spinFrames(g,u)??[]
      const first=p=>frames.find(f=>exposedToSpin(h,f)&&spinPower(f,p))
      const before=first(h),after=first(point)
      compare(before?.blast?'blast':'burn',after?.blast?'In blast':'In burn',before?.at,after?.at)
    }
  }
  const physical=physicalSpinFrames(g,h)
  if(physical){
    const before=spinExposure(h,physical).contact,after=spinExposure(h,physical,point).contact
    const name=f=>f.smash?(f.claw?'Robo Smash':'slam'):'spin'
    const edge=after?.hammer&&spinPower(after,point)>after.spin.power
    compare(before&&name(before),edge?'Hammer edge':after&&'In '+name(after),before?.at,after?.at)
  }

  if(!g.fireballs.length&&!g.cinders.length)return
  // Replace only the player in the collision list, preserving the
  // order of all other blockers. Visibility always uses the real scene.
  const dest=Object.assign(Object.create(h),{x:point.x,y:point.y,recall:0})
  const scene=Object.create(g)
  scene.units=g.units.map(e=>e===h?dest:e)
  const hidden=e=>e!==dest&&e!==h&&g.concealed(e,h.team)
  const visible=p=>p.u.team!==h.team&&!p.u.retired&&inSight(g,p,h.team,h)
  const now=[],then=[]
  function vortex(before,after){
    const a=cinderHits(cinderFrames(g,before),h)
    const b=cinderHits(cinderFrames(g,after),dest)
    compare('vortex',b?.stun?'Cinders stun':'In vortex',a?.first.at,b?.first.at)
  }
  for(const p of g.fireballs){
    if(!p.launched||!visible(p)||p.seen?.has(h))continue
    if(p.slot){
      vortex(cinderContact(g,p,hidden),cinderContact(scene,p,hidden))
      continue
    }
    const a=fireLaneHit(g,p,hidden),b=fireLaneHit(scene,p,hidden)
    if(a?.target===h)now.push(a.at)
    if(b?.target===dest)then.push(b.at)
  }
  for(const p of g.cinders)if(visible(p))vortex(p,p)
  const hits=times=>barrageHits(h,times.sort((a,b)=>a-b))
  const after=hits(then)
  compare('fireballs',after.count>1?'Fireballs ×'+after.count:'In fireball path',hits(now).first,after.first)
}

// Keep the first danger at the new position even if Flash would clear
// an earlier attack. Never present a clear cue beside a different risk.
export function flashThreat(g,point,actor){
  const h=actor??g.player
  if(!point||g.replay||g.winner!=null||!h.hp||h.teleportGuards||g.practice?.guard.has(h)||
     !actor&&(g.botPlayer||g.settings.shotWarnings===false))return
  let best
  function consider(hit){
    if(!hit)return
    if(!best||best.clear&&!hit.clear||best.clear===hit.clear&&hit.at<best.at)best=hit
  }
  const vault=vaultRisk(g,h,point)
  if(vault)consider({label:'Still targeted',locked:true,at:vault.at,clear:false})
  else{
    const before=vaultRisk(g,h)
    if(before)consider({label:before.count?'Clears vault bolts':'Clears Vaulting Shot',at:before.at,clear:true})
  }
  consider(flashShot(g,point,actor))
  consider(flashPiercing(g,point,actor))
  flashBomb(g,h,point,!!actor,consider)
  consider(flashDash(g,h,point))
  consider(meleeLanding(g,h,point))
  movingSpells(g,h,point,consider)
  return best
}

export function landingGuide(g,point,tower,pit){
  const range=tower?.move||tower?.flash
  if(!point&&!range)return
  const moving=flashThreat(g,point)
  const spell=spellLanding(g,point)
  const entries=[]
  if(moving)entries.push({clear:moving.clear,label:moving.label+(moving.clear||moving.locked?'':' · '+impactCountdown(moving.at,g.time))})
  if(range)entries.push(range)
  if(pit?.flash)entries.push({clear:pit.flash==='Clear',label:(pit.flash==='Clear'?'Clears ':'In ')+pit.flashName.toLowerCase()})
  if(spell)entries.push(spell)
  if(!entries.length)return
  const risks=entries.filter(e=>!e.clear)
  const state=!risks.length?'clear':risks.every(e=>e.partial||e.crossing)?'partial':'danger'
  return {point:tower?.move?.point||point,state,labels:(risks.length?risks:entries).map(e=>e.label)}
}
