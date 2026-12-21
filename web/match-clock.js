// Keep time in simulation ticks. A short GPU stall should not permanently
// slow the match, and a long suspension must not trigger unbounded work.
export const tickRate=30
export const normalBatch=8
// Thirty 1/30-second steps can sum to 0.9999999999999999.
export const matchSecond=t=>Math.floor(t+1e-8)
// Movement bonuses share the five-second window since the last hit.
// Heroes with no combat history are already rested.
export const inCombat=(u,t)=>u.lastFight+5>t+1e-8
export function matchClock(){
  let credit=0,budget=normalBatch
  return {
    advance(seconds){
      const elapsed=Math.max(0,seconds)*tickRate
      // A fast frame following one stall uses the ordinary batch. On
      // consecutive slow frames we can use the measured simulation budget.
      const limit=elapsed>=normalBatch?budget:normalBatch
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
    // The credit includes both the subframe and any unprocessed whole steps.
    tickEnd(now,remaining){return now-(credit+remaining)*1000/tickRate},
    measured(steps,ms){
      // Budget one tick of CPU time, including replay capture. Never
      // advance more than one second in a single render frame.
      if(steps<normalBatch)return
      const affordable=ms>0?Math.floor(1000*steps/(ms*tickRate)):tickRate
      budget=Math.max(normalBatch,Math.min(tickRate,affordable))
    },
    pause(){credit%=1;budget=normalBatch}
  }
}
