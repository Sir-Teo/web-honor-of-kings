// Staying visible, blocking damage and losing a target lock are distinct.
// A tracking effect can also outlive the particular life it was aimed at.
export const targetable=(u,t,life=u.life)=>u.hp>0&&u.life===life&&!(u.untargetableUntil>t)
