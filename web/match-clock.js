// Keep time in simulation ticks. A short GPU stall should not permanently
// slow the match, and a long suspension must not trigger unbounded work.
export const tickRate=30
// Thirty 1/30-second steps can sum to 0.9999999999999999.
export const matchSecond=t=>Math.floor(t+1e-8)
export function matchClock(){
  let credit=0
  return {
    advance(seconds){
      credit=Math.min(tickRate,credit+Math.max(0,seconds)*tickRate)
      const whole=Math.floor(credit+1e-8)
      const steps=Math.min(8,whole)
      credit=Math.max(0,credit-steps)
      // Interpolate only the fractional part, even with whole ticks owed.
      return {steps,remainder:Math.max(0,credit-(whole-steps))/tickRate}
    },
    pause(){credit%=1}
  }
}
