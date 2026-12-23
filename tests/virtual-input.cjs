// Inject inside the controlled battle.js frame. Match DOM input timestamps
// to the virtual render clock, optionally placing events between draws.
module.exports=`
  for(const type of ['keydown','keyup','pointerdown','pointermove','pointerleave','pointerup','pointercancel','lostpointercapture','click']){
    window.addEventListener(type,e=>{
      Object.defineProperty(e,'timeStamp',{value:last+(window.at||0)*1000/tickRate})
      // Supply an optional recorded path for a single move per thumb.
      // The final sample matches the move dispatched by the browser.
      if(type!=='pointermove'||!window.moveHistory)return
      const target=e.target.closest('button')||e.target
      const key=target.classList.contains('spell')?'skill':target.classList.contains('upgrade')?'upgrade':target.id
      const batch=window.moveHistory[key]
      if(!batch)return
      delete window.moveHistory[key]
      const samples=batch.map(([at,point])=>({
        type,pointerId:e.pointerId,pointerType:e.pointerType,
        clientX:point.x,clientY:point.y,timeStamp:last+at*1000/tickRate
      }))
      Object.defineProperty(e,'getCoalescedEvents',{value:()=>samples})
    },true)
  }
`
