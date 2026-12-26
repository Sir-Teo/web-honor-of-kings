// The latency check and the gesture handler share one browser sample list.
// A weak key lets the browser release it with the dispatched event.
const batches=new WeakMap()
function moves(e){
  if(e.type!=='pointermove'||!e.getCoalescedEvents)return
  let batch=batches.get(e)
  if(!batch){
    batch=e.getCoalescedEvents()
    batches.set(e,batch)
  }
  return batch
}

// The newest coordinate can be fresh even when steering has waited a
// whole frame. Ignore a stale batch after a suspension or clock change.
export function moveTime(e,now){
  const first=moves(e)?.[0]?.timeStamp
  return first<e.timeStamp&&e.timeStamp<=now&&now-first<250?first:e.timeStamp
}

// A delayed browser frame can deliver several turns in one event.
// Process the earlier positions in order. The dispatched event carries
// the final position and is the only one that needs visible feedback.
export function earlierMoves(e,visit){
  const samples=moves(e)
  if(!samples)return
  for(let i=0;i<samples.length-1;i++)visit(samples[i])
}

// Rounding each coordinate to a CSS pixel can move the reported lift
// by up to sqrt(.5) pixels. Keep genuine pointer moves at full precision.
export function roundedLift(e,x,y){
  return e.type==='pointerup'&&Math.hypot(e.clientX-x,e.clientY-y)<.75
}

// Keep the last in-bounds sample for a stationary lift. A real move to
// the threshold or a swipe delivered only on release still ends the tap.
export function trackTap(e,press,radius){
  if(Math.hypot(e.clientX-press.x,e.clientY-press.y)<radius){
    press.lastX=e.clientX
    press.lastY=e.clientY
    return true
  }
  return press.lastX!=null&&roundedLift(e,press.lastX,press.lastY)
}

// A swipe can leave a button and return between draws. For a tap that
// cancels the gesture. For Adaptive Cast it sets the time aiming began.
export function firstOutside(e,x,y,radius){
  const samples=moves(e)
  if(samples)for(let i=0;i<samples.length-1;i++){
    const point=samples[i]
    if(Math.hypot(point.clientX-x,point.clientY-y)>radius)return point
  }
  return Math.hypot(e.clientX-x,e.clientY-y)>radius?e:null
}

// Tap buttons allow motion up to and including the rim. Use one position
// for both the travel limit and the button hit test on a rounded lift.
// A null sample cancels the press, even if the finger later returns.
export function tapSample(e,press,radius=10){
  const previous=press.lastPoint??press
  if(roundedLift(e,previous.x,previous.y))return previous
  if(firstOutside(e,press.x,press.y,radius))return null
  return press.lastPoint={x:e.clientX,y:e.clientY}
}
