import {reach} from './aim.js'
import {battleCamera} from './assets/terrain/camera.js'

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const pan=(n,span)=>clamp(n,span/2,100-span/2)
const follow=(n,span,margin)=>clamp(pan(n,span),n-span*margin,n+span*margin)

export function cameraRig(){
  let dx=0,dy=0
  function reset(){dx=dy=0}
  function frame(hero,input,{width,height,portrait,leftClearance=0},dt,assist,mouse,point=u=>u){
    const spectator=input.spectator
    const target=input.camera||(hero.hp?input.freeCamera:spectator?.hp?point(spectator):null)
    if(target){
      reset()
      // At spawn, follow mode permits a narrow margin beyond the map.
      // Preserve that margin when a drag begins without extending it.
      const {x,y,origin}=target
      const bound=(n,span,start)=>start==null?pan(n,span):
        clamp(n,Math.min(start,span/2),Math.max(start,100-span/2))
      const center={x:bound(x,width,origin?.x),y:bound(y,height,origin?.y)}
      // Store the bounded position so reversing at an edge responds immediately.
      if(target===input.freeCamera)Object.assign(target,center)
      return center
    }
    // At the west edge, stop panning before the player's level badge
    // runs behind the shop. Leave the opposite edge and manual pans alone.
    const player=point(hero)
    const x=Math.min(follow(player.x,width,.19),player.x+Math.max(0,width/2-leftClearance))
    const y=follow(player.y+(portrait?3:0),height,.13)
    let targetX=0,targetY=0
    const spec=input.shape
    if(assist&&!input.cancel&&input.preview&&(spec?.kind==='line'||spec?.kind==='area')){
      let aim=input.preview
      // Measure pointer intent from the unshifted view. Feeding the previous
      // frame's offset back into this calculation would steer a stationary mouse.
      if(mouse){
        const rx=x+mouse.x-player.x,ry=y+mouse.y-player.y
        const distance=Math.hypot(rx,ry)
        aim={x:rx/(distance||1),y:ry/(distance||1),distance}
      }
      const distance=Math.min(reach(spec,aim),Math.max(width,height))
      const weight=mouse?clamp(aim.distance/6,0,1):clamp((aim.fraction??1)*1.5,0,1)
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
      const shift=Math.min(needed,limit)*weight
      targetX=aim.x*shift
      targetY=aim.y*shift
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

const panScale=speed=>speed==='fast'?1.65:speed==='slow'?.65:1

// Convert Unity scene units to the same 100-unit map as the terrain.
// Dragging stays attached to the pointer. Continuous scroll uses map speed.
const scrollRate=battleCamera.movementRate/1.11
export function scrollCamera(input,held,pointer,view,width,height,dt,speed){
  if(!input.freeCamera||input.camera||dt<=0)return
  let x=Number(held.has('arrowright'))-Number(held.has('arrowleft'))
  let y=Number(held.has('arrowdown'))-Number(held.has('arrowup'))
  if(!x&&!y&&pointer&&speed!=='off'){
    const zone=battleCamera.edgeHoverOffset
    const edge=(n,span)=>clamp((n-span+zone)/zone,0,1)-clamp((zone-n)/zone,0,1)
    x=edge(pointer[0],width)
    y=edge(pointer[1],height)
  }
  if(!x&&!y)return
  // Preserve the screen heading through the tilt, then normalize on the
  // ground. Moving partway into the edge zone still gives a slower scan.
  const delta=view.groundDelta(x,y)
  const distance=dt*scrollRate*panScale(speed)*Math.min(1,Math.hypot(x,y))
  const scale=distance/Math.hypot(delta.x,delta.y)
  input.freeCamera.x+=delta.x*scale
  input.freeCamera.y+=delta.y*scale
}

export function cameraDrag(el,game,view){
  let drag
  function start(e){
    const mouse=e.pointerType==='mouse'
    if(mouse?e.button!==1&&!(e.button===0&&e.altKey):e.button!==0)return false
    if(drag||game.input.camera||game.settings.panSpeed==='off')return true
    e.preventDefault()
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:view.cameraCenter(),mouse}
    el.setPointerCapture(e.pointerId)
    return true
  }
  function move(e){
    if(drag?.id!==e.pointerId)return false
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY
    if(!drag.point&&Math.hypot(dx,dy)<(drag.mouse?3:8))return true
    if(game.input.camera&&game.input.camera!==drag.point){release();return true}
    const scale=panScale(game.settings.panSpeed)
    // The same finger travel covers more ground near the top of the view.
    const start=view.groundOffset?.(drag.x,drag.y)
    const end=view.groundOffset?.(e.clientX,e.clientY)
    const delta=start?{x:start.x-end.x,y:start.y-end.y}:view.groundDelta(dx,dy)
    drag.point={origin:drag.origin,x:drag.origin.x+delta.x*scale,y:drag.origin.y+delta.y*scale}
    game.input.camera=drag.point
    if(game.input.freeCamera)game.input.freeCamera=drag.point
    el.classList.add('panning')
    return true
  }
  function release(e){
    if(!drag||e&&drag.id!==e.pointerId)return
    if(drag.point&&game.input.camera===drag.point)game.input.camera=null
    el.classList.remove('panning')
    drag=null
  }
  return {start,move,release}
}
