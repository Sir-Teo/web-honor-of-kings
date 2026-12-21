// Inject inside the controlled battle.js frame. Match DOM input timestamps
// to the virtual render clock, optionally placing events between draws.
module.exports=`
  for(const type of ['keydown','keyup','pointerdown','pointermove','pointerup','lostpointercapture','click']){
    window.addEventListener(type,e=>{
      Object.defineProperty(e,'timeStamp',{value:last+(window.at||0)*1000/tickRate})
    },true)
  }
`
