// Keep time in simulation ticks. A short GPU stall should not permanently
// slow the match, and a long suspension must not trigger unbounded work.
export const tickRate=30

// Pulses on the same tick resolve in registration order, including
// different spells cast before the next queue pass.
export function healingOrder(g){
  return g.healingOrder=(g.healingOrder||0)+1
}
export const normalBatch=8
// Repeated addition gives 59.999999999999154 after 1,800 ticks.
// Snap only values already on the simulation grid to within rounding
// error. Preserve partial steps and arbitrary starting times.
export function advanceTime(start,dt){
  const end=start+dt
  const tick=Math.round(end*tickRate)
  const aligned=tick/tickRate
  return Math.abs(end-aligned)<1e-10?aligned:end
}
// A released projectile can first land on the next simulation tick.
export const impactTime=(t,wait)=>advanceTime(t,Math.max(1,Math.ceil(wait*tickRate-1e-8))/tickRate)
// Calculated deadlines can still differ by a fraction of a nanosecond.
export const matchSecond=t=>Math.floor(t+1e-8)
// At equal tick phases a subtraction can yield 3.0000000000000004.
export const secondsLeft=(end=0,t=0)=>Math.max(0,-matchSecond(t-end))
// Round up so a skill with time left never reads 0.0 before it is ready.
const finalSeconds=Array.from({length:51},(_,i)=>(i/10).toFixed(1))
export function tenthsLeft(end,t){
  const n=Math.max(0,Math.ceil((end-t-1e-8)*10))
  return finalSeconds[n]??(n/10).toFixed(1)
}
// In the last quarter second, a valid control resist can otherwise
// appear to be 0.3s away. Keep field and skill countdowns identical.
export function impactCountdown(at,t){
  return (at-t<.25?Math.max(0,at-t).toFixed(2):tenthsLeft(at,t))+'s'
}
export function pulseLabel(left){
  return left===1?'1 pulse left':left+' pulses left'
}

// Movement bonuses share the five-second window since the last hit.
// Heroes with no combat history are already rested.
export const inCombat=(u,t)=>u.lastFight+5>t+1e-8
export function matchClock(){
  let credit=0,budget=normalBatch
  return {
    advance(seconds){
      const elapsed=Math.max(0,seconds)*tickRate
      // At 4 FPS each draw costs 7.5 ticks, leaving only half a tick
      // per frame for old input. Use the measured budget whenever a
      // draw consumes at least half a batch. Fast frames stay capped.
      const limit=elapsed>=normalBatch/2?budget:normalBatch
      budget=normalBatch
      // A suspension replaces stale input time. For active frames, retire
      // this batch BEFORE bounding the debt, otherwise consecutive stalls
      // discard ticks that the simulation could afford to run right now.
      credit=elapsed>tickRate?tickRate:credit+elapsed
      const whole=Math.floor(credit+1e-8)
      const steps=Math.min(limit,whole)
      const fraction=Math.max(0,credit-whole)
      credit=Math.min(tickRate-normalBatch,whole-steps)+fraction
      return {steps,remainder:fraction/tickRate}
    },
    // Commands check live resources and cooldowns. Commit only whole ticks up
    // to its event time. A delayed event may land inside an existing
    // backlog, in which case leave all the later ticks for the draw.
    beforeCommand(seconds){
      const ticks=seconds*tickRate
      // Only a new gap over one second counts as a suspension. An input
      // can be due up to 22 pending ticks plus 30 new ticks after the
      // last committed step. Dropping any of those skips movement and
      // checks resources and cooldowns against an earlier match time.
      if(ticks>tickRate+1e-8){
        credit=0
        return tickRate
      }
      const due=Math.max(0,Math.floor(credit+ticks+1e-8))
      credit=Math.max(0,credit+Math.max(0,ticks)-due)
      return due
    },
    // The credit includes both the subframe and any unprocessed whole steps.
    tickEnd(now,remaining){return now-(credit+remaining)*1000/tickRate},
    measured(steps,ms){
      // Budget one tick of CPU time, including replay capture. Never
      // advance more than one second in a single render frame.
      if(steps<normalBatch)return
      const affordable=ms>0?Math.floor(1000*steps/(ms*tickRate)):tickRate
      budget=Math.max(normalBatch,Math.min(tickRate,affordable))
    },
    pause(){credit%=1;budget=normalBatch},
    reset(){credit=0;budget=normalBatch}
  }
}
