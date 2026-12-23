// Frame intervals include the browser's compositing and GPU wait. Use
// sustained misses, so a shader compile or a single late frame won't resize
// the drawing buffer. Only the battlefield varies, never the input or HUD.
export function mobileResolution(quality){
  const scales=quality==='high'?[1,.875,.75]:[1,.8,2/3]
  let level=0,last,elapsed=0,frames=0,late=0,slow=0,steady=0,severe=0
  function reset(){
    last=undefined
    elapsed=frames=late=slow=steady=severe=0
  }
  function sample(now){
    const dt=now-last
    last=now
    if(!(dt>0&&dt<250)){
      // Resuming, rotating or restoring a tab begins a fresh window.
      elapsed=frames=late=slow=steady=severe=0
      return
    }
    // Eight consecutive draws at 25 fps or worse justify shedding work
    // early. A single shader stall, a pause or an isolated missed refresh
    // cannot trigger this path. Reassess after each reduction.
    severe=dt>=40?severe+1:0
    if(severe>=8&&level<scales.length-1){
      reset()
      return scales[++level]
    }
    elapsed+=dt
    frames++
    if(dt>25)late++
    if(elapsed<750)return
    const mean=elapsed/frames
    slow=mean>21&&late*4>=frames?slow+1:0
    steady=mean<18.5&&late*20<=frames?steady+1:0
    elapsed=frames=late=0
    if(slow>=2&&level<scales.length-1)level++
    else if(steady>=6&&level>0)level--
    else return
    reset()
    return scales[level]
  }
  return {sample,reset}
}
