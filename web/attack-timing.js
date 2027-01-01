import {spearForms} from './ying.js'
import {attackScene} from './attack-landing.js'
import {isolationHint,laneForecast,minionReach,leavingRange} from './lane-impact.js'
import {dist} from './kits.js'
import {advanceTime,tickRate} from './match-clock.js'
import {tapRangeRisk,stopToStay} from './attack-reach.js'
import {swingWalkStart} from './attack-motion.js'
import {actionBlocked,attackTapWindow,basicDeadline,nextBasicAt,skillRecoveryStart,swingBlocked} from './attack-speed.js'
import {aimingSkill,auxiliaryMode,queuedAttack,queuedCastBlocksAttack} from './targeting.js'
import {attacker} from './recap.js'

const descriptions={
  windup:'Attack windup',
  move:'Move between attacks',
  tap:'Tap to queue the next attack'
}
const queuedLabels={minion:'Last Hit queued',tower:'Tower attack queued',hero:'Hero attack queued'}

// One timer for all basic attack buttons. Its position tracks the existing
// cooldown ring. A tap reaches the combat loop on the next simulation step.
export function attackTiming(g,hidden){
  g=attackScene(g)
  const {player:u,input:i,time:t}=g
  const press=advanceTime(t,1/tickRate)
  // Both the empowered staff and the second Blade Tempest dash are
  // committed swings. Keep the windup visible through their travel.
  const follow=u.attackAt!=null&&(u.staffDash?.start===u.attackAt||
    u.tempestDash&&!u.tempestDash.cast&&u.tempestDash.start===u.attackAt)
  if(g.settings.attackTiming===false||g.replay||g.botPlayer||g.winner!=null||
     !u.hp||u.recall||u.stun>press||u.moonUntil>press||
     u.fearUntil>press||u.hiddenUntil>press||u.chargingAt!=null||u.windup||u.leap||
     aimingSkill(i)||queuedCastBlocksAttack(i)||i.order?.skill!=null||
     !follow&&(actionBlocked(g,u,press)||swingBlocked(u,press)))return
  const queued=queuedAttack(g,hidden)
  let confirmation
  if(queued){
    const {mode,target}=queued
    const owner=auxiliaryMode(mode)&&g.settings.advanced?mode:'basic'
    const name=target&&(target.hero||target.buff||target.boss||target.vanguard||target.siege||target.kind==='base')
    const label=queued.spear?spearForms[queued.spear].name+' queued':
      target?queuedLabels[mode]??'Attack queued':'Dash queued'
    const description=name?label+' · '+attacker(target):label
    let tracked,risk
    if(mode==='minion'&&target?.kind==='minion'&&g.settings.lastHitHints!==false){
      const start=Math.max(1,Math.ceil((basicDeadline(u)-t)*tickRate-1e-8))
      // Another attack can begin after the tap. Keep the original lock
      // until the player chooses to replace it or the target is lost.
      const hit=laneForecast(g,u,target,dist(u,target),start,undefined,1)
      if(hit.hp<=0)risk='Target falls first'
      else if(hit.reach?.needsIsolation)risk=hit.reach.stop?'Stand still to finish':isolationHint
      else tracked=hit.reach??minionReach(g,target,1,start)
    }
    if(!risk)risk=tracked?.escape?(tracked.stop?stopToStay:leavingRange):!tracked&&tapRangeRisk(g,target)
    confirmation={phase:'queued',owner,description}
    if(risk){
      confirmation.risk=risk
      confirmation.description+=' · '+risk
    }
  }
  // After a skill the button can accept an early tap before the first
  // basic attack. The health strip still belongs to an actual swing.
  if(skillRecoveryStart(u,t)!=null&&basicDeadline(u)<=t+attackTapWindow+1e-8)
    return confirmation??{phase:'tap',owner:'basic',description:descriptions.tap}
  const due=nextBasicAt(u),duration=due-u.attackAt
  if(u.attackAt==null||u.attackAt>t||!(due>t+1e-8)||!Number.isFinite(duration)||basicDeadline(u)>due+1e-8)return confirmation
  const m=u.swingMotion
  // Walking early can cancel the rest of a volley, even on a hero who
  // can normally start moving before the attack animation ends.
  const release=m?.strafe!=null&&m.pulse<2?m.contact:swingWalkStart(u)
  const wait=Math.max(release??0,u.walkFrom||0)
  const opens=due-attackTapWindow
  const phase=follow||t+1e-8<wait?'windup':t+1e-8>=opens?'tap':'move'
  const cue=confirmation??{phase,owner:'basic',description:descriptions[phase]}
  if(m?.strafe!=null&&m.pulse<2){
    cue.fired=m.pulse+1
    const left=3-cue.fired
    if(!confirmation)cue.description='Suppressive Fire · '+left+(left===1?' round':' rounds')+' remaining · Stand still to finish'
  }
  cue.fraction=(t-u.attackAt)/duration
  cue.notch=Math.max(0,(opens-u.attackAt)/duration)
  return cue
}

// Keep the shared cooldown on Attack. Only the button owning the next
// swing gets the check mark, even if another tap replaces it mid-window.
export function bindAttackTiming(buttons,describe){
  const {basic}=buttons
  let previous
  return timing=>{
    const button=timing&&buttons[timing.owner]
    if(basic.dataset.attackTiming!==timing?.phase){
      if(timing)basic.dataset.attackTiming=timing.phase
      else delete basic.dataset.attackTiming
    }
    if(previous&&previous!==button){
      previous.removeAttribute('data-swing-queued')
      previous.removeAttribute('data-swing-risk')
      delete previous.dataset.timingHint
      describe(previous)
    }
    if(button&&button.dataset.timingHint!==timing.description){
      button.toggleAttribute('data-swing-queued',timing.phase==='queued')
      button.toggleAttribute('data-swing-risk',!!timing.risk)
      button.dataset.timingHint=timing.description
      describe(button)
    }
    previous=button
  }
}

// Fit the track in the existing strip under the resource bar. A white
// outline marks the input window, and a solid gold cap confirms a tap.
export function drawAttackTiming(ctx,timing,k){
  const {phase,fraction,notch}=timing
  if(fraction==null)return
  const w=Math.round(186*k),y=Math.round(32*k),h=Math.max(4,Math.round(10*k))
  const key=Math.max(2,Math.min(w-5,Math.round(w*notch)))
  const queued=phase==='queued',open=phase==='tap'
  ctx.fillStyle='#061426'
  ctx.fillRect(-1,y,w+2,h+1)
  ctx.fillStyle=phase==='windup'?'#86441b':'#29465e'
  ctx.fillRect(0,y+1,w,h-1)
  ctx.fillStyle=timing.risk?'#ff865c':queued?'#ffcf58':phase==='windup'?'#ff9f58':'#66ecff'
  ctx.fillRect(0,y+1,Math.max(2,Math.round(w*fraction)),h-1)
  if(queued||open){
    ctx.fillStyle=timing.risk?'#ff9060':queued?'#ffdd77':'#f1ffff'
    ctx.fillRect(key,y,w-key,1)
    ctx.fillRect(key,y+h,w-key,1)
    ctx.fillRect(w-1,y,1,h)
    if(queued)ctx.fillRect(key,y+1,w-key,h-1)
  }
  ctx.fillStyle='#071226'
  ctx.fillRect(key-1,y,1,h+1)
  ctx.fillStyle='#fff'
  ctx.fillRect(key,y,1,h+1)
}
