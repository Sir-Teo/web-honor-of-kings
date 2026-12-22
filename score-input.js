import {infoControls} from './assets/battle-info.js'
import {liveScore} from './live-score.js'

const {holdMs,doubleMs}=infoControls.scoreGesture

// Both controls use KDASettingOpenType. A press belongs to one button
// and one pointer. Secondary touches do not produce a browser click.
export function scoreInput(score,menu,g,signal,report,pause){
  const preview=liveScore(score,g)
  let press,holdTimer,first,expiry
  function forgetTap(){
    if(!first)return
    clearTimeout(expiry)
    first.button.classList.remove('tapAgain')
    first=null
  }
  function close(){
    forgetTap()
    if(!press)return
    clearTimeout(holdTimer)
    press.button.classList.remove('holdPanel')
    if(press.preview)preview.close()
    press=null
  }
  function configure(){
    close()
    const mode=g.settings.scoreGesture
    const action=mode==='double'?'Double-tap':mode==='hold'?'Hold':'Tap'
    score.title=action+' for the report'+(mode==='single'?' or hold for live scores':'')+' (Tab)'
    menu.title=action+' to pause and open settings (Esc)'
  }
  function open(button){
    close()
    if(button===score)report()
    else pause()
  }
  function startHold(){
    press.button.classList.add('holdPanel')
    holdTimer=setTimeout(()=>{
      if(press.mode==='hold')return open(press.button)
      press.preview=true
      preview.show(press.id==='Tab',press.stats)
    },holdMs)
  }
  function switchView(stats){
    if(press.stats===stats)return
    press.stats=stats
    if(press.preview)preview.show(press.id==='Tab',stats)
  }
  function down(e){
    if(e.button!==0||press)return
    const button=e.currentTarget,mode=g.settings.scoreGesture
    button.setPointerCapture(e.pointerId)
    press={button,mode,id:e.pointerId,time:e.timeStamp,y:e.clientY,bounds:button.getBoundingClientRect(),stats:false}
    if(mode==='hold'||mode==='single'&&button===score)startHold()
  }
  function inside(e){
    const {left,right,top,bottom}=press.bounds
    const pad=e.pointerType==='touch'?4:0
    return e.clientX>=left-pad&&e.clientX<=right+pad&&e.clientY>=top-pad&&e.clientY<=bottom+pad
  }
  function move(e){
    if(e.pointerId!==press?.id)return
    if(!press.preview){
      if(!inside(e))close()
      return
    }
    const drag=e.clientY-press.y
    if(drag>34)switchView(true)
    if(drag<15)switchView(false)
  }
  function up(e){
    if(e.pointerId!==press?.id)return
    if(press.preview||!inside(e))return close()
    const {button,mode}=press
    if(mode==='single')return open(button)
    // A busy frame can deliver the release before the timer callback.
    if(mode==='hold')return e.timeStamp-press.time>=holdMs?open(button):close()
    const second=first&&first.button===button&&first.type===e.pointerType&&e.timeStamp-first.time<=doubleMs
    close()
    if(second)return open(button)
    first={button,type:e.pointerType,time:e.timeStamp}
    button.classList.add('tapAgain')
    expiry=setTimeout(forgetTap,doubleMs)
  }
  for(const button of [score,menu]){
    button.style.setProperty('--hold-time',holdMs+'ms')
    button.style.setProperty('--tap-time',doubleMs+'ms')
    button.onpointerdown=down
    button.onpointermove=move
    button.onpointerup=up
    button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===press?.id)close()}
    // Native keyboard and assistive activations have no pointer sequence.
    button.onclick=e=>{if(!e.detail&&!press)open(button)}
  }
  window.addEventListener('pointerdown',e=>{
    if(first&&!first.button.contains(e.target))forgetTap()
  },{signal,capture:true})
  signal.addEventListener('abort',close,{once:true})
  configure()
  return {
    configure,close,update:preview.update,
    press(shift){
      if(press)return
      forgetTap()
      press={button:score,id:'Tab',stats:shift}
      startHold()
    },
    shift(down){if(press?.id==='Tab')switchView(down)},
    release(){
      if(press?.id!=='Tab')return
      if(press.preview)close()
      else open(score)
    }
  }
}
