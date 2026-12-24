// The equipped item may change during the three seconds after Dispel.
// Sky Dome kills extend the deadline without restarting the cast.
export const skyDuration=3
export const skyReduction=dome=>dome?35:30
export const skyWitnessed=(u,team)=>u.team===team||u.skySeenAt!=null
