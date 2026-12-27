import {earlierMoves,trackTap} from './pointer-samples.js'
import {reach} from './aim.js'
import {battleCamera} from './assets/terrain/camera.js'

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const pan=(n,span)=>clamp(n,span/2,100-span/2)
const follow=(n,span,margin)=>clamp(pan(n,span),n-span*margin,n+span*margin)

// At spawn, keep the margin allowed by follow mode without extending it.
function bound(n,span,start){
  return start==null?pan(n,span):clamp(n,Math.min(start,span/2),Math.max(start,100-span/2))
}
function bounded({x,y,origin},width,height,out={}){
  out.x=bound(x,width,origin?.x)
  out.y=bound(y,height,origin?.y)
  return out
}

export function cameraRig(){
  let dx=0,dy=0
  function reset(){dx=dy=0}
  function frame(hero,input,{width,height,portrait,leftClearance=0},dt,assist,mouse,point=u=>u,skillFocus){
    const {camera,spectator}=input
    // Only manual camera positions use strict map bounds. A hero can be
    // standing on the very edge or even beyond it at the fountain.
    const target=camera||(hero.hp&&input.freeCamera)
    if(target&&!camera?.hero){
      reset()
      const center=bounded(target,width,height)
      // Store the bounded position so reversing at an edge responds immediately.
      if(target===input.freeCamera||target.manualPan)Object.assign(target,center)
      return center
    }
    // Follow the displayed model between ticks. Portrait peeks and the
    // spectator camera share edge clearance without the player's offsets.
    const ally=camera||(!hero.hp&&spectator?.hp?spectator:null)
    const player=point(ally||hero)
    const x=Math.min(follow(player.x,width,.19),player.x+Math.max(0,width/2-leftClearance))
    if(ally){
      reset()
      // Keep the watched hero between the peek and the utility row or
      // respawn panel, even under perspective near the home spring.
      return {x,y:follow(player.y,height,.06)}
    }
    const y=follow(player.y+(portrait?3:0),height,.13)
    // A touch offset follows the player. Respect the shop, map edges
    // and the existing spawn allowance. A long aim temporarily takes
    // priority and eases back to this offset when released.
    const offset=input.cameraOffset
    function shifted(n,base,span,amount,margin=.3){
      const lo=Math.min(base,Math.max(span/2,n-.3*span))
      const hi=Math.max(base,Math.min(100-span/2,n+margin*span))
      return clamp(base+amount*span*.28,lo,hi)-base
    }
    let targetX=offset?shifted(player.x,x,width,offset.x,Math.min(.3,.5-leftClearance/width)):0
    let targetY=offset?shifted(player.y,y,height,offset.y):0
    const spec=input.shape
    const indicator=input.skillIndicator
    if(assist&&!input.cancel&&(mouse||input.preview)&&(indicator||spec?.kind==='line'||spec?.kind==='area')){
      const origin=input.castOrigin??player
      let aim=indicator??input.preview
      // Measure pointer intent from the unshifted view. Feeding the previous
      // frame's offset back into this calculation would steer a stationary mouse.
      if(mouse){
        const rx=x+mouse.x-origin.x,ry=y+mouse.y-origin.y
        const distance=Math.hypot(rx,ry)
        aim={x:rx/(distance||1),y:ry/(distance||1),distance}
      }
      const length=indicator?(indicator.fan?indicator.range:Math.min(indicator.range,aim.distance)):reach(spec,aim)
      let distance=Math.min(length,Math.max(width,height))
      const weight=mouse?clamp(aim.distance/6,0,1):clamp((aim.fraction??1)*1.5,0,1)
      // A queued skill can launch several units ahead. Frame its endpoint
      // while keeping the same edge limits around the current player.
      if(skillFocus&&!mouse){
        // A targeted touch gesture picks an enemy. Frame the committed
        // strike even when the drag itself falls well short of it.
        const rx=skillFocus.x-player.x,ry=skillFocus.y-player.y
        distance=Math.hypot(rx,ry)
        aim={x:rx/(distance||1),y:ry/(distance||1)}
      }else if(origin!==player){
        const rx=origin.x-player.x+aim.x*distance,ry=origin.y-player.y+aim.y*distance
        distance=Math.hypot(rx,ry)
        aim={x:rx/(distance||1),y:ry/(distance||1)}
      }
      // Shift along the aim ray so diagonal mouse shots keep their heading.
      // Leave extra space for Cancel and the skill cluster in landscape.
      let needed=0,limit=Infinity
      function constrain(origin,base,dir,span,margin){
        if(!dir)return
        const edge=origin+dir*distance-base
        const overflow=edge-clamp(edge,-span*.34,span*.34)
        needed=Math.max(needed,overflow/dir)
        const boundary=dir>0?Math.min(100-span/2,origin+span*.3):Math.max(span/2,origin-span*.3)
        limit=Math.min(limit,span*margin/Math.abs(dir),Math.max(0,(boundary-base)/dir))
      }
      constrain(player.x,x,aim.x,width,!mouse&&!portrait&&aim.x<0?.13:.24)
      constrain(player.y,y,aim.y,height,!mouse&&!portrait&&aim.y<0?.15:.24)
      // A short placement that is already visible in the shifted view
      // should leave the player's chosen framing alone.
      if(!offset||Math.abs(player.x+aim.x*distance-x-targetX)>width*.34||
          Math.abs(player.y+aim.y*distance-y-targetY)>height*.34){
        const shift=Math.min(needed,limit)*weight
        targetX=aim.x*shift
        targetY=aim.y*shift
      }
    }
    const blend=1-Math.exp(-16*dt)
    dx+=(targetX-dx)*blend
    dy+=(targetY-dy)*blend
    if(Math.abs(dx)<.001)dx=0
    if(Math.abs(dy)<.001)dy=0
    return {x:x+dx,y:y+dy}
  }
  return {frame,reset}
}

// The APK slider is continuous. Preserve the three previous calibration
// points, including one-to-one movement at the midpoint.
export const panScale=(value=.5)=>.65+value*(.4+.6*value)

// Convert Unity scene units to the same 100-unit map as the terrain.
// Dragging stays attached to the pointer. Continuous scroll uses map speed.
const scrollRate=battleCamera.movementRate/1.11
export function scrollCamera(input,held,pointer,view,dt,speed=.5){
  if(!input.freeCamera||input.camera||dt<=0)return
  let x=Number(held.has('arrowright'))-Number(held.has('arrowleft'))
  let y=Number(held.has('arrowdown'))-Number(held.has('arrowup'))
  if(!x&&!y&&pointer&&speed!=null){
    const zone=battleCamera.edgeHoverOffset
    const edge=(n,span)=>clamp((n-span+zone)/zone,0,1)-clamp((zone-n)/zone,0,1)
    x=edge(pointer[0],view.width)
    y=edge(pointer[1],view.height)
  }
  if(!x&&!y)return
  scroll(input.freeCamera,x,y,dt,speed??.5,view)
}

function scroll(point,x,y,dt,speed,view){
  // Preserve the screen heading through the tilt, then normalize on the
  // ground. Moving partway into the edge zone still gives a slower scan.
  const delta=view.groundDelta(x,y)
  const distance=dt*scrollRate*panScale(speed)*Math.min(1,Math.hypot(x,y))
  const scale=distance/Math.hypot(delta.x,delta.y)
  point.x+=delta.x*scale
  point.y+=delta.y*scale
}

export const fieldTapRadius=8
export function cameraDrag(el,game,view,touch){
  let drag
  const {input,settings}=game
  const threshold=fieldTapRadius
  function start(e,tap){
    const mouse=e.pointerType==='mouse'
    if(mouse?e.button!==1&&!(e.button===0&&e.altKey):e.button!==0)return false
    if(drag||input.camera)return true
    const wheel=!mouse&&settings.cameraMovement==='wheel'&&touch?.start(e.clientX,e.clientY)
    const tapOnly=settings.cameraMovement==='off'||!mouse&&settings.cameraMovement==='wheel'&&!wheel
    if(tapOnly&&!tap)return true
    e.preventDefault()
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,mouse,wheel,time:e.timeStamp,tap,tapOnly}
    try{el.setPointerCapture(e.pointerId)}catch{}
    return true
  }
  function acquire(){
    // The hero may have moved while the second finger rested inside
    // the dead zone. Take ownership of the view currently on screen.
    const origin=view.cameraCenter()
    drag.point=input.camera={origin,x:origin.x,y:origin.y,manualPan:true}
    if(input.freeCamera)input.freeCamera=drag.point
    el.classList.add('panning')
  }
  function ownsCamera(){
    return (input.camera??null)===(drag.point??null)
  }
  function lostCamera(){
    // An ally portrait or the minimap can take over even before the
    // first motion crosses the threshold. Never erase their target.
    if(ownsCamera())return false
    release()
    return true
  }
  // A touchscreen can send several moves between draws. Clamp every
  // sample so reversing at the map boundary takes effect immediately.
  function boundDrag(){
    const {width,height}=view.cameraSpan
    bounded(drag.point,width,height,drag.point)
  }
  function advanceWheel(now){
    if(now<=drag.time)return
    const elapsed=Math.min(.16,(now-drag.time)/1000)
    drag.time=now
    const direction=drag.heading
    if(direction){
      scroll(drag.point,direction.x,direction.y,elapsed,settings.panSpeed,view)
      boundDrag()
    }
  }
  function move(e){
    if(drag?.id!==e.pointerId)return false
    if(lostCamera())return true
    earlierMoves(e,moveSample)
    moveSample(e)
    return true
  }
  function moveSample(e){
    if(drag.tap&&!trackTap(e,drag,threshold))drag.tap=null
    if(drag.tapOnly)return
    if(drag.wheel){
      // Settle the previous heading up to the input event. A reversal
      // between draws must not claim the entire interval since the draw.
      advanceWheel(e.timeStamp)
      drag.heading=touch.turn(e.clientX-drag.x,e.clientY-drag.y)
      if(drag.heading&&!drag.point)acquire()
    }else panTo(e)
  }
  function panTo(e){
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY
    const distance=Math.hypot(dx,dy)
    if(!distance||!drag.point&&distance<(drag.mouse?3:threshold))return
    let scale=panScale(settings.panSpeed)
    // The acceleration curve is a browser estimate. Use screen widths
    // per second so a higher touch sampling rate does not speed up a pan.
    if(!drag.mouse&&settings.dynamicSensitivity){
      const dt=Math.max(1,e.timeStamp-drag.time)
      scale*=clamp(.6+distance*1000/(dt*view.width),.6,2.4)
    }
    const start=view.groundOffset(drag.x,drag.y)
    const end=view.groundOffset(e.clientX,e.clientY)
    if(!drag.point)acquire()
    drag.point.x+=(start.x-end.x)*scale
    drag.point.y+=(start.y-end.y)*scale
    boundDrag()
    drag.x=e.clientX
    drag.y=e.clientY
    drag.time=e.timeStamp
  }
  function update(now){
    if(!drag||lostCamera())return
    if(drag.tap&&!drag.tap.valid())drag.tap=null
    if(drag.wheel)advanceWheel(now)
  }
  function release(e){
    if(!e)touch?.endShift()
    if(!drag||e&&drag.id!==e.pointerId)return
    // Only free mode retains the released position. A browser may
    // coalesce the last move into pointerup or cancel at bogus (0,0).
    if(e?.type==='pointerup'&&drag.mouse&&input.freeCamera&&ownsCamera())panTo(e)
    // A pan that returns to its origin is still a pan. Check the last
    // sample too, since a fast swipe may only deliver down and up.
    const tap=drag.tap&&!drag.point&&e?.type==='pointerup'&&ownsCamera()&&
      trackTap(e,drag,threshold)?drag.tap:null
    if(drag.point&&input.camera===drag.point)input.camera=null
    if(drag.wheel)touch.hide()
    el.classList.remove('panning')
    drag=null
    if(tap?.valid())tap.activate(e)
  }
  return {start,move,update,release,get pendingTap(){return drag?.tap},cancelTap(){if(drag)drag.tap=null}}
}
