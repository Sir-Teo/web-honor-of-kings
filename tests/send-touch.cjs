// WebKit lacks Chrome's multitouch injection API. Use simulated pointer
// events there and honor capture by a control or one of its ancestors.
function simulateTouch({type,touchPoints}){
  const fingers=window.testFingers??=new Map()
  function dispatch(action,{id,x,y}){
    const active=action==='down'||action==='move'
    const finger=fingers.get(id)||{target:document.elementFromPoint(x,y),primary:!fingers.size,id}
    if(active)fingers.set(id,Object.assign(finger,{x,y}))
    else fingers.delete(id)
    const capture=Element.prototype.setPointerCapture
    Element.prototype.setPointerCapture=function(pointer){
      if(pointer===id)finger.target=this
      else capture.call(this,pointer)
    }
    try{
      finger.target.dispatchEvent(new PointerEvent('pointer'+action,{bubbles:true,cancelable:true,
        pointerType:'touch',pointerId:id,isPrimary:finger.primary,buttons:active?1:0,clientX:x,clientY:y}))
    }finally{Element.prototype.setPointerCapture=capture}
  }
  if(type==='touchStart'){
    for(const point of touchPoints)if(!fingers.has(point.id))dispatch('down',point)
  }else if(type==='touchMove'){
    for(const point of touchPoints)dispatch('move',point)
  }else for(const point of touchPoints.length?touchPoints:fingers.values())
    dispatch(type==='touchCancel'?'cancel':'up',point)
}

module.exports=async page=>{
  const context=page.context()
  if(context.browser().browserType().name()==='webkit')
    return (type,...touchPoints)=>page.evaluate(simulateTouch,{type,touchPoints})
  const session=await context.newCDPSession(page)
  return (type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
}

// Replay a browser delivering the rest of a gesture to a different
// element after layout changes. Keep the finger, position and buttons.
module.exports.redirect=(page,selector)=>page.addInitScript(selector=>{
  for(const type of ['pointermove','pointerup','pointercancel']){
    window.addEventListener(type,e=>{
      if(!e.target.closest(selector))return
      e.stopImmediatePropagation()
      document.querySelector('#overlay').dispatchEvent(new PointerEvent(type,e))
      window.forwarded=type
    },true)
  }
},selector)
