// Supply the next finger's earlier samples, in milliseconds before the
// dispatched move. Keep Chrome's actual hit testing, capture and release.
module.exports=(page,age,history=[])=>page.evaluate(({age,history})=>{
  window.addEventListener('pointerdown',e=>{
    const {pointerId}=e
    Object.defineProperty(e,'timeStamp',{value:e.timeStamp-age})
    if(!history.length)return
    const move=event=>{
      if(event.pointerId!==pointerId)return
      window.removeEventListener('pointermove',move,true)
      const samples=history.map(([ago,{x,y}])=>({
        type:'pointermove',pointerId,pointerType:'touch',
        clientX:x,clientY:y,timeStamp:event.timeStamp-ago
      }))
      Object.defineProperty(event,'getCoalescedEvents',{value:()=>[...samples,event]})
    }
    window.addEventListener('pointermove',move,true)
  },{capture:true,once:true})
},{age,history})
