import {recastMode} from './recast.js'
import {indicatorSlot,shape,targetedLeap} from './aim.js'
import {controlLock} from './control.js'
import {sweepContact} from './lu-bu.js'
import {contacts} from './lian-po.js'
import {spinDuration} from './wuyan.js'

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
    u.staffDash||monkeyLock(u)>t+epsilon||u.strike||u.mechJump||u.quake||u.hammerDash||u.hurricane&&i!==0||
    u.rising>t||u.fan&&i===0||u.halberd||u.halberdSlash||u.oak||u.vault||u.shotReady>t||
    u.tremor&&i!==0||u.hero.id===538&&u.star?.returnAt>t+epsilon&&(i!==2||u.star.returning))
}

const skillWindow=.5
const epsilon=1e-8

// Reject long actions immediately. For short lunges, check the actual
// motion object each tick, since collisions can end them early.
function canFinish(u,i,t,until){
  const lock=controlLock(u,t,'skill')
  if(lock==='Moonguard')return false
  if(lock&&Math.max(u.stun||0,u.silence||0)>until+epsilon)return false
  return ![monkeyLock(u),u.chargeDash?.end,u.sweepDash?.end,u.strike?.finish,u.dianMotion?.until,u.hammerDash?.end,u.tempestDash?.end,
    u.quake?.end,u.oak?.release,u.shotReady,u.vault&&u.busy,u.rising>t?u.busy:u.rising,u.halberdSlash?.at,
    u.halberd&&u.halberd.start+sweepContact,i!==0&&u.hurricane&&u.hurricane.start+spinDuration,
    i!==0&&u.tremor&&u.tremor.start+contacts[2],i!==2&&u.star?.returnAt]
    .some(end=>end>until+epsilon)
}

function eligible(g,u,i,until,follow){
  const t=g.time
  if(!u.hp||g.winner!==null||u.recall||u.teleport||g.portal.channel?.u===u||
     u.beam>t||!u.ranks[i]||!canFinish(u,i,t,until))return false
  return !!follow||u.cd[i]<=t&&u.mana>=u.hero.cost[i]
}

// Only a deliberate player release may queue. An unlearned, unaffordable
// or cooling skill must not fire just because it becomes ready later.
export function requestSkill(g,i,aim=null,portrait=null,selection=null,move=g.input.move){
  const u=g.player,t=g.time,input=g.input
  input.bufferedSkill=input.bufferedAttack=null
  if(input.order?.skill!=null)input.order=null
  const blocked=motionBlocksSkill(u,i,t)||controlLock(u,t,'skill')
  if(!blocked||u.hero.id===142&&g.canRecast(u,i))return g.cast(u,i,aim,portrait,selection,move)
  const until=t+skillWindow,follow=recastMode(u,i,t)
  if(!eligible(g,u,i,until,follow)||portrait&&!g.portraitVisible(portrait))return false
  // A canceled tap must not come back to life when a new target walks
  // into range during a brief stun.
  if(!aim&&!portrait&&g.settings.noTarget==='cancel'&&shape(u.hero,i).snap&&g.resolveCast(u,i).error)return false
  const leap=targetedLeap(u.hero.id,i)
  if(aim&&!portrait&&(indicatorSlot(u.hero.id)===i||leap)){
    // A fast swipe may arrive before the first preview. Resolve it now
    // so a different enemy cannot inherit the cast during a short stun.
    const result=g.resolveCast(u,i,aim,null,selection)
    if(result.error)return false
    if(result.indicator||leap)selection={skill:i,target:result.target,life:result.target.life}
  }
  // Preserve the released heading independently of explicit aim. A ground
  // jump still looks for targets before using its movement fallback.
  input.bufferedSkill={i,until,life:u.life,aim:aim&&{...aim},move:{...move},selection,portrait,portraitLife:portrait?.life,
    lock:input.lock,follow}
  return true
}

export function advanceSkill(g){
  const input=g.input,q=input.bufferedSkill
  if(!q)return
  const u=g.player,t=g.time,{i,portrait,until}=q
  if(t>until+epsilon||u.life!==q.life||input.lock!==q.lock||
    q.selection&&(q.selection.target.life!==q.selection.life||!g.lockable(q.selection.target))||
    portrait&&(portrait.life!==q.portraitLife||!g.portraitVisible(portrait))||
    q.follow!==recastMode(u,i,t)||!eligible(g,u,i,until,q.follow)){
    input.bufferedSkill=null
    return
  }
  if(motionBlocksSkill(u,i,t)||controlLock(u,t,'skill')){
    // Leaving the strip, fan or leap reach cancels the mark even if the
    // enemy returns before the stun ends. A precise approach is still valid.
    if(q.selection&&g.resolveCast(u,i,q.aim,portrait,q.selection,q.move).error)input.bufferedSkill=null
    return
  }
  // Consume before casting. Match.cast rechecks the original gesture
  // from the landing position before spending mana or approaching.
  input.bufferedSkill=null
  if(g.cast(u,i,q.aim,portrait,q.selection,q.move)&&input.order?.skill===i){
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
