import {passiveIncome} from './assets/match-progression.js'
import {matchSecond} from './match-clock.js'

export const startingGold=passiveIncome.startGold
// Match group 1 pays once per second. Use the same snapped clock as
// the HUD and include the payment at the start of each new band.
const bands=passiveIncome.bands.map(({at,xp,gold})=>({first:at/passiveIncome.interval,xp,gold}))
export const firstIncome=bands[0].first

export function nextIncome(time){
  const at=Math.max(firstIncome,matchSecond(time)+1)
  const band=bands.findLast(b=>b.first<=at)
  return {at,xp:band.xp,gold:band.gold}
}

// Sum integer boundaries in (start, end]. A replay seek can cross
// several changes, and the final band keeps paying past the last row.
function payment(start,end,key){
  const first=Math.max(firstIncome,matchSecond(start)+1)
  let last=matchSecond(end),total=0
  if(last<first)return 0
  for(let i=bands.length-1;i>=0;i--){
    const band=bands[i]
    if(last<band.first)continue
    total+=(last-Math.max(first,band.first)+1)*band[key]
    if(first>=band.first)break
    last=band.first-1
  }
  return total
}

export const passiveXP=(start,end)=>payment(start,end,'xp')
export const passiveGold=(start,end)=>payment(start,end,'gold')
