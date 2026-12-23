// Frame intervals include the browser's compositing and GPU wait. Use
// sustained misses, so a shader compile or a single late frame won't resize
// the drawing buffer. Only the battlefield varies, never the input or HUD.
export function mobileResolution(quality,canvas=false){
  const scales=quality==='high'?[1,.875,.75]:[1,.8,2/3]
  let level=0,last,elapsed=0,frames=0,late=0,slow=0,steady=0,severe=0
  // Keep the recent intervals independent of the 750 ms windows.
  // A fight can start near the end of one and spill into the next.
  const recent=new Float64Array(canvas?16:8),limit=canvas?25:32
  let cursor=0,span=0,misses=0,overrun=0,delayed=-Infinity,blocked=-Infinity
  let drag=-Infinity,finished=-Infinity,busy=false,crawl=0
  function painted(now=performance.now()){
    finished=now
  }
  // Read before sample() advances the clock or clears the history on
  // a scale change. Idle time until the next refresh doesn't count.
  function busyDraw(now){
    return canvas&&finished-last>21&&finished<=now&&now-last<250
  }
  function touch(stamp,now=performance.now(),combatDrag=false){
    // Ignore timestamps from another clock or a suspended tab.
    const wait=now-stamp
    if(canvas&&combatDrag&&wait>=limit&&wait<250)drag=now
    if(wait>=40&&wait<250){
      delayed=now
      if(canvas&&wait>=2*1000/30)blocked=now
    }
  }
  function reset(now){
    recent.fill(0)
    cursor=span=misses=overrun=0
    delayed=blocked=drag=finished=-Infinity
    busy=false
    crawl=0
    last=now
    elapsed=frames=late=slow=steady=severe=0
  }
  function sample(now){
    const dt=now-last
    if(!(dt>0&&dt<250)){
      // Resuming, rotating or restoring a tab begins a fresh window. Three
      // such gaps in a row are a device that cannot reach 4 fps, not a pause.
      const gaps=dt>=250&&dt<1000?crawl+1:0
      reset(now)
      if(gaps>=3&&level<scales.length-1){
        level=scales.length-1
        return scales[level]
      }
      crawl=gaps
      return
    }
    crawl=0
    const expensive=busyDraw(now)
    last=now
    elapsed+=dt
    frames++
    if(dt>25)late++
    const lagging=now>=delayed&&now-delayed<200
    if(canvas){
      const previous=recent.at(cursor-1)
      // Two expensive draws can queue a turn before either interval
      // reaches 35 ms. Idle time waiting for refresh doesn't count.
      let dragging=false
      if(now>=drag&&now-drag<200&&dt>limit&&previous>limit){
        // Coming from smooth play, two missed draws can already cost
        // two simulation ticks. Require a full history for the baseline.
        const prior=recent.at(cursor-2)
        const smooth=recent[cursor]>0&&span/recent.length<21
        const sudden=smooth&&prior<=limit&&dt>35&&previous+dt>=2*1000/30
        // Otherwise require two heavy intervals, allowing one lighter
        // draw between them. One hitch at a steady 30 Hz stays sharp.
        const heavy=Math.max(previous,prior)
        dragging=smooth&&busy&&expensive||sudden||dt>35&&heavy>35&&dt+heavy>=80
      }
      busy=expensive
      severe=dt>=45?severe+1:0
      const stalled=now>=blocked&&now-blocked<200&&dt>35&&previous>35
      if(level<scales.length-1&&(severe>=3&&lagging||stalled||dragging)){
        reset()
        level=scales.length-1
        return scales[level]
      }
      // Canvas can scale the next poses in place. Allow a little jitter
      // around 30 Hz and let faster frames pay back the excess time.
      // Cap each contribution at 10 ms so even a long stall takes at
      // least three more slow draws to trigger a reduction.
      overrun=Math.max(0,overrun+Math.min(dt,45)-35)
    }else{
      // Resizing the WebGL drawing buffer costs more. Without input lag,
      // wait for eight consecutive frames at 25 fps or worse.
      severe=dt>=40?severe+1:0
    }
    // A mix of heavy and lighter draws can keep breaking the streak.
    // WebGL needs both recent touch lag and six slow draws in eight.
    // Bound each contribution so one stall among 30 fps frames can't
    // trigger the more expensive drawing buffer resize.
    const interval=canvas?dt:Math.min(dt,60)
    const oldest=recent[cursor]
    span+=interval-oldest
    misses+=Number(interval>limit)-Number(oldest>limit)
    recent[cursor]=interval
    cursor=(cursor+1)%recent.length
    const overloaded=recent[cursor]>0&&(canvas?misses>=12&&span>=400:lagging&&misses>=6&&span>=320)
    if((!canvas&&severe>=8||overrun>=40||overloaded)&&level<scales.length-1){
      reset()
      return scales[++level]
    }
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
  return {sample,reset,touch,painted,busyDraw}
}
