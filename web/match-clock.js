// Keep time in simulation ticks. A short GPU stall should not permanently
// slow the match, and a long suspension must not trigger unbounded work.
export const tickRate=30
export const normalBatch=8
// Thirty 1/30-second steps can sum to 0.9999999999999999.
export const matchSecond=t=>Math.floor(t+1e-8)
export function matchClock(){
  let credit=0,headroom=false
  return {
    advance(seconds){
      credit=Math.min(tickRate,credit+Math.max(0,seconds)*tickRate)
      const whole=Math.floor(credit+1e-8)
      // A slow renderer can leave plenty of CPU time for simulation.
      // Extend a batch only on another slow frame, never on a fast frame
      // following a single stall. Keep the one-second suspension bound.
      const limit=headroom&&seconds*tickRate>=normalBatch?2*normalBatch:normalBatch
      const steps=Math.min(limit,whole)
      headroom=false
      credit=Math.max(0,credit-steps)
      // Interpolate only the fractional part, even with whole ticks owed.
      return {steps,remainder:Math.max(0,credit-(whole-steps))/tickRate}
    },
    // The credit includes both the subframe and any unprocessed whole steps.
    tickEnd(now,remaining){return now-(credit+remaining)*1000/tickRate},
    measured(steps,ms){
      // Even a doubled batch should cost less than one 30 Hz tick.
      headroom=steps>=normalBatch&&ms/steps<1000/(tickRate*2*normalBatch)
    },
    pause(){credit%=1;headroom=false}
  }
}
