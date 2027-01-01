// Combat effect growth uses the number of ranks gained since rank one.
// Slow rates and bonus attack and health coefficients use basis points.
export const effectValue=(row,rank)=>row.base+row.growth*rank
export const healthValue=(row,rank,u)=>effectValue(row,rank)+row.health/10000*(u.bonus?.health||0)
export const effectRate=(row,rank)=>effectValue(row,rank)/10000
export const magicDamage=(row,rank,magic)=>effectValue(row,rank)+row.magic/10000*magic
export const effectDamage=(row,rank,bonus)=>effectValue(row,rank)+row.bonus/10000*bonus
