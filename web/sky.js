// The equipped item may change during the three seconds after Dispel.
// Sky Dome kills extend the deadline without restarting the cast.
export const skyDuration=3
export const skyReduction=dome=>dome?35:30
export const skyWitnessed=(u,team)=>u.team===team||u.skySeenAt!=null

// Maim belongs to the item owner. Cleansing the victim's movement
// penalty does not change the owner's protection against that life.
export const maimReduction=20
export function maimUntil(owner,attacker){
  const mark=owner.maimed
  return mark&&mark.enemy===attacker&&mark.life===attacker.life?mark.until:0
}
