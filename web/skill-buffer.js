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
    u.tremor&&i!==0||u.hero.id===538&&u.star?.returnAt>t&&i!==2)
}

export const skillWindow=.5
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

function eligible(g,u,i,until){
  const t=g.time
  if(!u.hp||g.winner!==null||u.recall||u.teleport||g.portal.channel?.u===u||
     u.beam>t||!u.ranks[i]||!canFinish(u,i,t,until))return false
  const follow=g.canRecast(u,i)
  if(u.cd[i]>t&&!follow)return false
  return follow&&u.hero.id===538||u.mana>=u.hero.cost[i]
}

// Only a deliberate player release may queue. An unlearned, unaffordable
// or cooling skill must not fire just because it becomes ready later.
export function requestSkill(g,i,aim=null,portrait=null){
  const u=g.player,t=g.time,input=g.input
  input.bufferedSkill=input.bufferedAttack=null
  const blocked=motionBlocksSkill(u,i,t)||controlLock(u,t,'skill')
  if(!blocked||u.hero.id===142&&g.canRecast(u,i))return g.cast(u,i,aim,portrait)
  const until=t+skillWindow
  if(!eligible(g,u,i,until)||portrait&&!g.portraitVisible(portrait))return false
  input.bufferedSkill={i,until,life:u.life,aim:aim&&{...aim},portrait,portraitLife:portrait?.life,
    lock:input.lock,follow:!!g.canRecast(u,i)}
  return true
}

export function advanceSkill(g){
  const input=g.input,q=input.bufferedSkill
  if(!q)return
  const u=g.player,t=g.time,{i,portrait,until}=q
  if(t>until+epsilon||u.life!==q.life||input.lock!==q.lock||
    portrait&&(portrait.life!==q.portraitLife||!g.portraitVisible(portrait))||
    !eligible(g,u,i,until)||q.follow!==!!g.canRecast(u,i)){
    input.bufferedSkill=null
    return
  }
  if(motionBlocksSkill(u,i,t)||controlLock(u,t,'skill'))return
  // Consume before resolving. Match.cast rechecks range, visibility and
  // the original gesture from the landing position exactly once.
  input.bufferedSkill=null
  g.cast(u,i,q.aim,portrait)
}
