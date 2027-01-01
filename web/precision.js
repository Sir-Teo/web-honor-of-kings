import {attackBoundary} from './attack-limits.js'
import {attackScene} from './attack-landing.js'
import {sizeAimBuffer} from './skill-wheel.js'
import {earlierMoves,firstOutside} from './pointer-samples.js'
import {attackControls} from './assets/attack-controls.js'
import {attackButtons} from './assets/attack-buttons.js'
import {cancelAttack,lockedPress} from './attack-input.js'
import {advanceTime,impactTime,tenthsLeft,tickRate} from './match-clock.js'
import {basicReady,basicDeadline,attackTapWindow,swingBlocked} from './attack-speed.js'
import {afterPrecisionLift,tapRangeRisk} from './attack-reach.js'
import {dist} from './kits.js'
import {attacker} from './recap.js'
import {campName} from './jungle.js'
import {lockRange} from './targeting.js'

const {buffer}=attackControls
const travel=attackButtons.basic.active/attackButtons.basic.size

// Adaptive timing is local to this match. Leave two simulation steps of
// margin after the usual first swipe. Ignore canceled gestures and long holds.
function adapt(delay,swipe){
  if(swipe==null||swipe<0||swipe>300)return delay
  const next=Math.min(220,Math.max(70,swipe+2000/tickRate))
  return delay+(next-delay)*.25
}

// The crosshair can reach farther than the hero can attack. Describe
// the lift on the next input tick, leaving the live lock and queue alone.
export function precisionHint(g){
  g=attackScene(g)
  const {input,player:u,time:t}=g,aim=input.precision
  if(!aim||g.settings.attackTiming===false||!u.hp||u.recall||u.teleport||
    g.portal.channel?.u===u||input.aiming||input.preview||input.cancel)return
  if(aim.pending)return aim.returned?(input.lock?'Keep lock':'Smart targeting'):undefined
  const target=aim.target
  if(!target)return input.lock?'Release to clear lock':'No target'
  const name=target.kind==='golem'?campName(target):attacker(target)
  if(aim.opening)return name+'\nNext lock'
  if(dist(u,target)>attackBoundary(g.attackReach()))return name+'\nOut of range'
  const scene=afterPrecisionLift(g)
  const ready=at=>basicReady(u,at)&&!swingBlocked(u,at)
  if(!scene.canTapAttack(target)){
    // Recovery accepts an early tap. Control and channels can discard
    // the whole input tick, so they must end by the tick after release.
    const free=Math.max(u.stun||0,u.moonUntil||0,u.shotReady||0,u.beam||0,u.star?.returnAt||0)
    const opens=Math.max(basicDeadline(u)-attackTapWindow,free-1/tickRate)
    if(opens>t+1e-8&&Number.isFinite(opens)){
      scene.time=impactTime(t,opens-t)
      // A second finger or an untimed lock can still prevent the swing.
      if(scene.canTapAttack(target)){
        const action=ready(advanceTime(scene.time,1/tickRate))?'Attack':'Queue'
        return name+'\n'+action+' in '+tenthsLeft(scene.time,t)+'s'
      }
    }
    return name+'\nLock only'
  }
  const risk=tapRangeRisk(scene,target)
  return name+'\n'+(risk||(ready(advanceTime(t,1/tickRate))?'Release to attack':'Release to queue'))
}

export function precisionControl(g,view,button,wheel,beforeAction,cancelPortraitPresses){
  const {input,player}=g
  let press,opening,releaseLock=null,delay=140
  const alive=gesture=>player.hp&&player.life===gesture.life&&g.winner==null
  function end(){
    if(!press)return
    if(press.dragging){
      wheel.hidden=true
      wheel.classList.remove('tapAim')
    }
    button.classList.remove('selecting')
    press=null
    input.precision=null
  }
  function clear(){
    opening=releaseLock=null
    end()
  }
  function start(e,skillOwnsWheel=false){
    if(press||!beforeAction(e))return
    // A fresh Attack press replaces a swing reserved before this gesture.
    releaseLock=null
    input.bufferedAttack=null
    const width=button.clientWidth,{precisionCast,precisionBuffer,preciseAttack}=g.settings
    const tap=precisionCast==='tap'
    press={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,radius:width*travel,
      zone:width*(precisionBuffer??buffer.preset)/buffer.button,
      life:player.life,start:e.timeStamp,cast:precisionCast,held:tap,yielded:skillOwnsWheel,
      deadline:precisionCast==='lift'?Infinity:e.timeStamp+delay,
      aim:{fan:preciseAttack==='fan',pending:true,opening:tap}}
    if(tap){
      press.direct=lockedPress(input.lock)
      opening={life:player.life,owner:press,order:input.order,lock:input.lock}
    }
    // Keep the selected casting method even when a skill is already
    // being aimed. This contact never takes the wheel mid-gesture.
    if(!skillOwnsWheel){
      if(!tap)input.precision=press.aim
      button.classList.add('selecting')
    }
    try{button.setPointerCapture(e.pointerId)}catch{}
  }
  function checkTarget(){
    const {aim}=press
    if(!aim.target||aim.target.life===aim.life&&g.lockable(aim.target))return
    // Movement can change the best visible candidate. Losing the marked
    // enemy entirely requires the player to steer the wheel again.
    press.lost={dx:press.dx,dy:press.dy}
    aim.target=null
    aim.life=undefined
    wheel.classList.toggle('active',true)
  }
  function refresh(){
    if(!press)return
    if(!alive(press)){clear();return}
    const {aim}=press
    if(!press.dragging||aim.pending)return
    checkTarget()
    if(press.lost)return
    aim.target=g.preciseTarget(aim)
    aim.life=aim.target?.life
    wheel.classList.toggle('active',!aim.target)
  }
  function position(e,final){
    if(press.yielded)return
    const dx=e.clientX-press.x,dy=e.clientY-press.y,r=press.radius
    const d=Math.hypot(dx,dy),inside=d<=press.zone
    if(final&&Math.hypot(dx-press.dx,dy-press.dy)<.75){
      // Keep the last preview across a rounded lift. A return to the
      // center still wins unless the marked enemy was lost.
      if(!inside||press.aim.pending)return
      checkTarget()
      if(press.lost)return
    }
    const previous=press.lost??press
    const moved=press.dragging&&Math.hypot(dx-previous.dx,dy-previous.dy)>=.75
    press.dx=dx;press.dy=dy
    if(!press.dragging){
      // A move delivered after the adaptive hold deadline may contain
      // a much earlier swipe. Settle only the ticks before the first
      // crossing, then draw the wheel at the latest finger position.
      const crossing=firstOutside(e,press.x,press.y,press.zone)
      if(!crossing)return
      if(!final&&(!beforeAction(crossing)||!press)){clear();return}
      press.dragging=true
      press.swipe=crossing.timeStamp-press.start
      input.precision=press.aim
      if(!final){
        wheel.className=''
        wheel.style.left=press.x+'px'
        wheel.style.top=press.y+'px'
        wheel.style.width=2*r+'px'
        sizeAimBuffer(wheel,press.zone)
        wheel.hidden=false
      }
    }
    const aim=press.aim
    // A single dispatched move can contain a return to center and
    // a fresh swipe to exactly the old bearing after losing a target.
    let returned=false
    if(!inside&&!moved&&!final)earlierMoves(e,p=>{
      if(Math.hypot(p.clientX-press.x,p.clientY-press.y)<=press.zone)returned=true
    })
    if(inside||moved||returned){
      press.lost=null
      aim.target=null
    }
    aim.pending=inside
    aim.returned=inside
    if(!final){
      wheel.classList.toggle('tapAim',inside)
      const scale=r/Math.max(r,d)
      wheel.firstChild.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)'
    }
    if(inside){
      wheel.classList.remove('active')
      return
    }
    const v=view.groundDelta(dx,dy)
    const length=lockRange*(aim.fan?1:Math.min(1,d/r))/(Math.hypot(v.x,v.y)||1)
    aim.x=v.x*length;aim.y=v.y*length
    refresh()
  }
  function move(e){
    if(e.pointerId===press?.id)position(e,false)
  }
  function commit({target,life}){
    if(target&&target.life===life&&g.lockTarget(target))return true
    g.lockTarget(null)
    return false
  }
  function release(e){
    releaseLock=null
    if(e.pointerId!==press?.id)return false
    if(!beforeAction(e)||!press||!alive(press)){clear();return false}
    position(e,true)
    const {aim,held,swipe,cast}=press
    if(cast==='adaptive')delay=adapt(delay,swipe)
    end()
    if(aim.pending)return !held
    // A directed lift supersedes older portrait taps, including when
    // aiming at empty ground. A tap begun after this lift still wins.
    cancelPortraitPresses?.()
    // Even when the whole flick fits into a single tick, Tap to Cast
    // uses the old target first. Only the following swing gets the lock.
    if(opening){opening.aim=aim;return false}
    if(!commit(aim))return false
    // Only a directed release binds the next press to this exact life.
    // A tap inside the buffer still uses ordinary smart targeting.
    releaseLock=input.lock
    return true
  }
  // Evaluate the deadline per simulation step, never per rendered frame.
  // A stalled frame can straddle both sides of the hold threshold.
  function sample(deadline){
    if(press&&!alive(press)||opening&&!alive(opening)){clear();return}
    // A later walk or target selection supersedes an unsampled Tap and
    // its deferred flick together. A finger still down remains a hold.
    if(opening&&(input.order&&input.order!==opening.order||input.lock!==opening.lock))opening=null
    if(press)press.aim.opening=false
    if(opening)input.precision=null
    else if(press&&!press.dragging&&deadline>=press.deadline){
      press.held=true
      input.precision=null
    }
    if(!input.attack&&(opening||press?.held&&!press.dragging)){
      input.attack=true
      input.attackMode='basic'
      input.attackPressed=!!opening
      input.tapReleased=!!opening&&!press
      return opening?.owner
    }
  }
  function afterStep(){
    // Catch a brief loss of sight even when several steps precede the
    // next draw or release. Tap's opening swing temporarily hides the aim
    // from input, so check the gesture itself.
    if(press?.dragging)checkTarget()
    if(!opening)return
    if(alive(opening)){
      if(opening.aim)commit(opening.aim)
      if(press?.dragging)input.precision=press.aim
    }
    opening=null
  }
  function yieldToSkill(){
    // A Tap to Cast flick can finish before the first attack tick. It
    // already gave up the wheel, so keep its strike and follow-up lock.
    if(!press)return null
    if(press.dragging||press.cast==='lift'||!alive(press)){clear();return null}
    // Tap attacks on the next tick. Adaptive waits for release or its
    // hold deadline. Keep that timing while the skill owns the wheel.
    if(opening||!press.held){
      press.yielded=true
      input.precision=null
      button.classList.remove('selecting')
      return null
    }
    const id=press.id
    end()
    return id
  }
  function lost(e){
    if(!press||e.pointerId!==press.id)return
    cancelAttack(press,input)
    clear()
  }
  return {start,move,refresh,sample,afterStep,release,lost,clear,yieldToSkill,
    get pointerId(){return press?.id},get releaseLock(){return releaseLock},
    get targetLost(){return !!press?.lost},
    get active(){return !!(press||opening)},get held(){return press?.held&&!press.dragging}}
}
