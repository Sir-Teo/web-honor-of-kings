// Pair the actual full-power HUD badge with the contacts of that frame.
// Aim and Flash each draw from their own origin.
module.exports=p=>p.evaluate(async()=>{
  const {piercingPreview}=await import('./piercing-aim.js')
  const {flashLine}=await import('./flash-combo.js')
  const c=CanvasRenderingContext2D.prototype,{fillText}=c
  window.ordered=[]
  c.fillText=function(text,...args){
    if(window.g&&/^100% · /.test(text)){
      const preview=piercingPreview(g,flashLine(g),e=>g.concealed(e,g.player.team))
      window.ordered=preview?.contacts.map(hit=>hit.target)??[]
    }
    return fillText.call(this,text,...args)
  }
})
