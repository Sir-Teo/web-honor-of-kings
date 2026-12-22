import {attackControls} from './assets/attack-controls.js'
import {attackButtons} from './assets/attack-buttons.js'
import {tickRate} from './match-clock.js'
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

export function precisionControl(g,view,button,wheel,beforeAction){
  const {input,player}=g
  let press,opening,delay=140
  const alive=gesture=>player.hp&&player.life===gesture.life&&g.winner==null
  function end(){
    if(!press)return
    if(press.dragging)wheel.hidden=true
    button.classList.remove('selecting')
    press=null
    input.precision=null
  }
  function clear(){
    opening=null
    end()
  }
  function start(e){
    if(press||!beforeAction(e))return
    const width=button.clientWidth,{precisionCast,precisionBuffer,preciseAttack}=g.settings
    const tap=precisionCast==='tap'
    press={id:e.pointerId,x:e.clientX,y:e.clientY,radius:width*travel,
      zone:width*(precisionBuffer??buffer.preset)/buffer.button,
      life:player.life,start:e.timeStamp,cast:precisionCast,held:tap,
      deadline:precisionCast==='lift'?Infinity:e.timeStamp+delay,
      aim:{fan:preciseAttack==='fan',pending:true}}
    if(tap)opening={life:player.life}
    else input.precision=press.aim
    button.classList.add('selecting')
    button.setPointerCapture(e.pointerId)
  }
  function refresh(){
    if(!press)return
    if(!alive(press)){clear();return}
    const {aim}=press
    if(!press.dragging||aim.pending)return
    aim.target=g.preciseTarget(aim)
    aim.life=aim.target?.life
    wheel.classList.toggle('active',!aim.target)
  }
  function position(e,final){
    const dx=e.clientX-press.x,dy=e.clientY-press.y,r=press.radius
    const d=Math.hypot(dx,dy),inside=d<=press.zone
    if(!press.dragging){
      if(inside)return
      if(!final&&(!beforeAction(e)||!press)){clear();return}
      press.dragging=true
      press.swipe=e.timeStamp-press.start
      input.precision=press.aim
      if(!final){
        wheel.className=''
        wheel.style.left=press.x+'px'
        wheel.style.top=press.y+'px'
        wheel.style.width=2*r+'px'
        wheel.hidden=false
      }
    }else if(final&&inside===press.aim.pending&&Math.hypot(dx-press.dx,dy-press.dy)<.75){
      // A rounded-up touch coordinate must not replace the highlighted
      // enemy with a different unit that moved underneath it this tick.
      return
    }
    press.dx=dx;press.dy=dy
    const aim=press.aim
    aim.pending=inside
    if(!final){
      const scale=r/Math.max(r,d)
      wheel.firstChild.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)'
    }
    if(inside){
      aim.target=null
      wheel.classList.remove('active')
      return
    }
    const v=view.groundDelta(dx,dy)
    const length=lockRange*(aim.fan?1:Math.min(1,d/r))/(Math.hypot(v.x,v.y)||1)
    aim.x=v.x*length;aim.y=v.y*length
    refresh()
  }
  button.onpointermove=e=>{
    if(e.pointerId===press?.id)position(e,false)
  }
  function commit({target,life}){
    if(target&&target.life===life&&g.lockTarget(target))return true
    g.lockTarget(null)
    return false
  }
  function release(e){
    if(e.pointerId!==press?.id)return false
    if(!beforeAction(e)||!press||!alive(press)){clear();return false}
    position(e,true)
    const {aim,held,swipe,cast}=press
    if(cast==='adaptive')delay=adapt(delay,swipe)
    end()
    if(aim.pending)return !held
    // Even when the whole flick fits into a single tick, Tap to Cast
    // uses the old target first. Only the following swing gets the lock.
    if(opening){opening.aim=aim;return false}
    return commit(aim)
  }
  // Evaluate the deadline per simulation step, never per rendered frame.
  // A stalled frame can straddle both sides of the hold threshold.
  function sample(deadline){
    if(press&&!alive(press)||opening&&!alive(opening)){clear();return}
    if(opening)input.precision=null
    else if(press&&!press.dragging&&deadline>=press.deadline){
      press.held=true
      input.precision=null
    }
    if(!input.attack&&(opening||press?.held&&!press.dragging)){
      input.attack=true
      input.attackMode='basic'
      input.attackPressed=!!opening
    }
  }
  function afterStep(){
    if(!opening)return
    if(alive(opening)){
      if(opening.aim)commit(opening.aim)
      if(press?.dragging)input.precision=press.aim
    }
    opening=null
  }
  // Never convert a lifted-only command or an unfinished aim to a hold.
  function yieldToSkill(){
    const id=press&&!press.dragging&&press.cast!=='lift'&&alive(press)?press.id:null
    clear()
    return id
  }
  function lost(e){if(e.pointerId===press?.id)clear()}
  return {start,refresh,sample,afterStep,release,lost,clear,yieldToSkill,
    get active(){return !!(press||opening)},get held(){return press?.held&&!press.dragging}}
}
