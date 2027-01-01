import {manaHint,skillCost} from './skill-mana.js'
import {recastMode,recastOpening} from './recast.js'
import {instantBuff,indicatorSlot,shape,targetedLeap,skillLockChange} from './aim.js'
import {strikeDash} from './strike-motion.js'
import {indicatorPoint,targetable,skillIndicator} from './targeting.js'
import {controlLock,drawInterrupted} from './control.js'
import {sweepContact} from './lu-bu.js'
import {contacts} from './lian-po.js'
import {spinDuration,hammerPoint} from './wuyan.js'
import {sweepOrigin} from './ying-timing.js'
import {excaliburContact} from './arthur-timing.js'
import {slamContact} from './mech-timing.js'
import {open} from './nav.js'
import {dashDuration} from './devara-motion.js'
import {echoLanding} from './millennium-echo.js'
import {advanceTime,impactTime,tenthsLeft,tickRate} from './match-clock.js'

// Deadlines shared by point-blank staff strikes and travelling ones.
// Queue the next skill through impact even after the staff dash has ended.
function monkeyLock(u){
  if(u.hero.id!==167)return
  if(u.action==='Spell3')return u.busy
  if(u.swingMotion?.action.startsWith('Atk4_'))return u.swingMotion.contact
}

// Shared with Match.cast. Wuyan and Lian Po can dash during their ultimates.
export function motionBlocksSkill(u,i,t){
  return !!(u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||u.sweepDash||u.tempestDash||
    u.staffDash||monkeyLock(u)>t+epsilon||u.strike||u.mechJump||u.quake||u.hammerDash||u.hurricane&&i!==0&&i!=='attack'||
    u.rising>t||u.fan&&i===0||u.halberd||u.halberdSlash||u.oak||u.vault||u.shotReady>t||
    u.tremor&&i!==0||u.hero.id===538&&u.star?.returnAt>t+epsilon&&(i!==2||u.star.returning))
}

const skillWindow=.5
const epsilon=1e-8

// A recovery lock can outlast the projectile draw (Divine Judgment)
// or start on landing (Millennium Echo). Only a live draw can be lost.
function pendingDraw(g,u){
  if(u.iceCast||u.grenadeCast||u.afterglow)return true
  for(const shots of [g.dajiShots,g.notes,g.timeShots,g.fireballs,g.rockets,g.sunArrows,g.daggers,g.judgments]){
    if(shots?.some(p=>p.drawing&&p.u===u&&p.sourceLife===u.life))return true
  }
  return false
}

// Stun, silence and a skill in progress can overlap. The last of their
// deadlines governs when the queued input can be used.
function releaseTime(g,i,lock){
  const {player:u,time:t}=g
  let end=lock?Math.max(u.stun||0,u.silence||0):t
  // Motion runs before advanceSkill. Only a stun still active on the
  // next simulation tick cancels travel. Silence also cancels Oak Bolt,
  // but leaves a dash and already committed impacts alone.
  const next=impactTime(t,0),stopped=u.stun>next
  if(!stopped){
    for(const at of [u.chargeDash?.end,u.sweepDash?.end,u.tempestDash?.end,u.hammerDash?.end,
      u.strike?.finish,u.excalibur&&u.excalibur.start+excaliburContact,
      u.lightningDash&&u.lightningDash.at+dashDuration])if(at>end)end=at
  }
  const interrupted=drawInterrupted(u,next)
  if(u.oak&&!interrupted)end=Math.max(end,u.oak.release)
  if(u.shotReady>end&&!(interrupted&&pendingDraw(g,u)))end=u.shotReady
  // Dian Wei can cleanse on release. A stopped cleave still has to
  // leave the motion slot first. Leap of Fury completes through control.
  if(u.dianMotion)end=Math.max(end,stopped&&u.dianMotion.cleaveTarget?next:u.dianMotion.until)
  for(const at of [monkeyLock(u),u.quake?.end,u.vault&&u.busy,
    u.rising>t?u.busy:u.rising,u.halberdSlash?.at,
    u.halberd&&u.halberd.start+sweepContact,i!==0&&u.hurricane&&u.hurricane.start+spinDuration,
    i!==0&&u.tremor&&u.tremor.start+contacts[2],i!==2&&u.star?.returnAt])if(at>end)end=at
  return end
}

// Reject long actions immediately. For short lunges, check the actual
// motion object each tick, since collisions can end them early.
function canFinish(g,i,until){
  const lock=controlLock(g.player,g.time,'skill')
  return lock!=='Moonguard'&&releaseTime(g,i,lock)<=until+epsilon
}

// Use the same first playable tick for a held input and a reservation.
// A moving fan has no fixed arrival. Never promise a time beyond expiry.
function waitTicks(g,i,lock,until){
  const {player:u,time:t}=g
  if(lock==='Moonguard'||u.fan&&i===0)return
  let end=releaseTime(g,i,lock)
  if(u.mechJump)end=Math.max(end,u.mechJump.start+slamContact)
  if(u.star?.returning)end=Math.max(end,u.star.returnAt)
  const ticks=Math.ceil((end-t-epsilon)*tickRate)
  if(ticks>0&&t+ticks/tickRate<=until+epsilon)return ticks
}

const waitLabel=ticks=>tenthsLeft(ticks/tickRate,0)+'s'

export function skillWait(g){
  const {input,player:u,time:t}=g,q=input.bufferedSkill
  if(!q||!u.hp||q.life!==u.life||g.winner!=null)return
  const lock=controlLock(u,t,'skill')
  const ticks=waitTicks(g,q.i,lock,q.until)
  if(!ticks)return
  const elapsed=Math.max(0,Math.round((t-(q.until-skillWindow))*tickRate))
  const clock={wait:waitLabel(ticks),reason:lock||'Recovering',
    fraction:elapsed/(elapsed+ticks)}
  if(q.follow&&recastMode(u,q.i,advanceTime(t,ticks/tickRate))!==q.follow)clock.expires=true
  return clock
}

function eligible(g,u,i,until,follow){
  const t=g.time
  if(!u.hp||g.winner!==null||u.recall||u.teleport||g.portal.channel?.u===u||
     u.beam>t||!u.ranks[i]||!canFinish(g,i,until))return false
  return !!follow||u.cd[i]<=t&&u.mana>=skillCost(u,i)&&recastOpening(u,i,t)==null
}

// A held skill can be aimed through a lock. Check the same resource and
// motion rules as release, without reserving a target or changing orders.
export function skillDelay(g,i){
  const {player:u,time:t}=g
  const follow=recastMode(u,i,t)
  if(follow==='stop')return
  const lock=controlLock(u,t,'skill')
  if(!lock&&u.beam>t)return {reason:'Channeling',queue:false}
  if(!lock&&!motionBlocksSkill(u,i,t))return
  const until=t+skillWindow
  const queue=eligible(g,u,i,until,follow)
  const ticks=waitTicks(g,i,lock,queue?until:Infinity)
  const delay={reason:lock||'Recovering',queue,ticks,wait:ticks&&waitLabel(ticks)}
  // A cleanse can still save a short reservation. Warn when waiting
  // out the full lock would cross into another form or lose the cast.
  if(follow&&ticks&&recastMode(u,i,advanceTime(t,ticks/tickRate))!==follow)delay.expires=true
  return delay
}

// Aim from the landing while a dash is in progress. The hammer slides
// along terrain, unless a stun will end the dash on the next combat tick.
export function castOrigin(u,i,t){
  const next=impactTime(t,0)
  if(i<3&&u.hero.id===105&&u.sweepDash&&u.sweepDash.life===u.life&&
    u.sweepDash.action===u.action&&!(u.stun>next))return u.sweepDash.to
  if(u.hero.id===538&&(i<2||i===2&&!u.star)){
    if(u.star?.returnAt>t)return u.star.origin
    const d=u.sweepDash
    if(d&&d.life===u.life&&d.action===u.action&&!(u.stun>next))return d.to
  }
  if(i===1&&u.staffDash&&!(u.stun>next)&&
    targetable(u.staffDash.target,next,u.staffDash.targetLife))return u.staffDash.to
  if(i<2&&u.strike&&u.strike.life===u.life){
    const dash=u.strike
    if(u.stun>next)return open(u.x,u.y)?u:dash.safe??dash.start
    return dash.end
  }
  if(i<3&&u.lightningDash){
    const dash=u.lightningDash
    if(u.stun>next)return open(u.x,u.y)?u:dash.safe??dash.start
    return dash.end
  }
  if(i<2&&u.tempestDash&&!(u.stun>next))return u.tempestDash.to
  if(i<2&&u.rising>t)return echoLanding(u)
  if(i===1&&u.hammerDash&&!(u.stun>next))return hammerPoint(u,t,Infinity)
  return sweepOrigin(u,i)
}

// Delay before the hypothetical cast, in seconds. Existing projectiles
// and warnings already have absolute deadlines and must not be retimed.
export function previewWait(g,i){
  const delay=skillDelay(g,i)
  return delay?.queue&&delay.ticks?delay.ticks/tickRate:0
}

// Keep a released skill visible only while its original reservation
// can still reach the unlock tick, without changing the player's lock.
export function queuedSkill(g,i){
  const {player:u,input,time:t}=g,q=input.bufferedSkill
  if(input.preview||!q||q.i!==i||q.life!==u.life)return
  const wait=previewWait(g,i)
  if(!wait||t+wait>q.until+epsilon)return
  const change=skillLockChange(g,q)
  if(change==='changed'||change==='lost')return
  if(q.portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
  return q
}

export function queuedThrow(g,i){
  const q=queuedSkill(g,i)
  if(!q)return
  const u=g.player
  // This is still a pre-release frame. The live queued walk offset
  // belongs only to the tick on which advanceSkill consumes the input.
  return q.aim&&!q.portrait?q.aim:g.resolveCast(u,i,q.aim,q.portrait,q.selection,q.move).v
}

// Only a deliberate player release may queue. An unlearned, unaffordable
// or cooling skill must not fire just because it becomes ready later.
export function requestSkill(g,i,aim=null,portrait=null,selection=null,move=g.input.move){
  const u=g.player,t=g.time,input=g.input
  g.pursuitHint=null
  input.bufferedSkill=null
  const instant=instantBuff(u.hero,i)
  if(!instant)input.bufferedAttack=null
  if(input.order?.skill!=null)input.order=null
  const blocked=motionBlocksSkill(u,i,t)||controlLock(u,t,'skill')
  if(!blocked||u.hero.id===142&&g.canRecast(u,i))return g.cast(u,i,aim,portrait,selection,move)
  const until=t+skillWindow,follow=recastMode(u,i,t)
  if(!eligible(g,u,i,until,follow)||portrait&&!g.portraitVisible(portrait))return false
  // Validate required targets at release. An empty tap cannot come back
  // to life when a new enemy enters range before the disable ends.
  const id=u.hero.id,leap=targetedLeap(id,i),direct=indicatorSlot(id)===i||leap
  const placement=!aim&&!portrait&&g.settings.noTarget==='cancel'&&shape(u.hero,i).snap
  if(direct||placement||id===109&&i===2){
    const result=g.resolveCast(u,i,aim,portrait,selection,move)
    if(result.error){g.notice(result.error);return false}
    // A fast swipe may arrive before the first preview. Keep its mark,
    // while a valid smart tap still ranks targets again on the firing tick.
    if(aim&&!portrait&&(result.indicator||leap))selection={skill:i,target:result.target,life:result.target.life}
  }
  // Preserve the released heading independently of explicit aim. A ground
  // jump still looks for targets before using its movement fallback.
  input.bufferedSkill={i,until,instant,life:u.life,aim:aim&&{...aim},move:{...move},selection,portrait,portraitLife:portrait?.life,
    lock:input.lock,follow}
  return true
}

function rejectSkill(g,reason){
  g.input.bufferedSkill=null
  if(reason)g.targetLost('Cast canceled',reason)
}

// Never explain an unseen target's current location, state or new life.
function lostMark(g,target,life,reach=Infinity){
  if(target.life!==life||!g.canFocus(target))return 'Target lost'
  if(!g.lockable(target)||Math.hypot(target.x-g.player.x,target.y-g.player.y)>reach)return 'Out of range'
  return target.invulnerable>g.time?'Target immune':'Target lost'
}

// A held Charm or Vault can lose its mark even if it returns by
// release. Check before each walk. A committed dash has already moved
// at that point, so also check the caster's walk against that same pose.
export function previewMark(g,target,wait,walk,point){
  const {player:u,time:t,input}=g,q=input.bufferedSkill
  const aim=input.skillIndicator??(q?.selection?.target===target&&q.aim&&
    skillIndicator(g.settings.skillIndicator,q.aim,shape(u.hero,q.i).reach))
  if(!aim||!wait)return
  const retains=(from,p)=>p&&indicatorPoint(aim,from,p)?.distance2<=aim.range*aim.range
  for(let n=1;n<=wait;n++){
    const at=advanceTime(t,n/tickRate),p=point(n)
    if(!retains(walk?walk(at):u,p)||n<wait&&strikeDash(target)&&walk&&!retains(walk(advanceTime(at,1/tickRate)),p))
      return {point:p,tick:n}
  }
}

// Also run after movement. A single frame outside the strip or fan
// invalidates the mark, even if the target returns before recovery.
export function checkSkillRequest(g){
  const input=g.input,q=input.bufferedSkill
  if(!q)return
  const u=g.player,t=g.time,{i,portrait,until,lock,selection}=q
  if(t>until+epsilon||u.life!==q.life||!u.hp||g.winner!==null)return rejectSkill(g)
  if(q.follow!==recastMode(u,i,t))return rejectSkill(g,q.follow?'Recast ended':undefined)
  if(!eligible(g,u,i,until,q.follow))return rejectSkill(g,manaHint(u,i,q.follow))
  // A hit or callback may have invalidated the lock earlier in this step.
  // Letting resolveCast drop it would let smart aim pick another enemy.
  const change=skillLockChange(g,q)
  if(change==='changed')return rejectSkill(g)
  if(change==='lost')return rejectSkill(g,lostMark(g,lock.target,lock.life))
  if(change==='unrelated'){
    if(input.lock)g.lockedTarget()
    q.lock=null
  }
  if(portrait&&(portrait.life!==q.portraitLife||!g.portraitVisible(portrait)))
    return rejectSkill(g,lostMark(g,portrait,q.portraitLife))
  const direct=indicatorSlot(u.hero.id)===i||targetedLeap(u.hero.id,i)
  const target=selection?.target||portrait||(lock?.target.hero&&lock.target)
  if(selection||direct&&target){
    const life=selection?selection.life:portrait?q.portraitLife:lock.life
    if(target.life!==life||!g.lockable(target)||g.resolveCast(u,i,q.aim,portrait,selection,q.move).error)
      return rejectSkill(g,lostMark(g,target,life,shape(u.hero,i).reach))
  }
  return q
}

export function advanceSkill(g){
  const q=checkSkillRequest(g)
  if(!q)return
  const {input,player:u,time:t}=g,{i,portrait}=q
  // A short steering or attack gesture can end before recovery. Keep the
  // skill if it can fire in place, but never reclaim movement from the user.
  if(input.move.x||input.move.y||input.attack)q.noApproach=true
  if(motionBlocksSkill(u,i,t)||controlLock(u,t,'skill'))return
  // Consume before casting. Match.cast rechecks the original gesture
  // from the landing position before spending mana or approaching.
  input.bufferedSkill=null
  if(g.cast(u,i,q.aim,portrait,q.selection,q.move,q)&&input.order?.skill===i){
    // A finger can still be down on Cancel when a queued cast starts
    // approaching its target. Only this specific order inherits the tap.
    q.pursuit=input.order
  }
}

export function pendingCast(input){
  return input.bufferedSkill??(input.order?.skill!=null?input.order:null)
}

export function cancelCastRequest(g,request){
  if(!request)return false
  const {input}=g
  if(input.bufferedSkill===request)input.bufferedSkill=null
  else if(input.order?.skill!=null&&(input.order===request||input.order===request.pursuit))g.endPursuit()
  else return false
  return true
}
