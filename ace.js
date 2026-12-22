// Sanctuary revives in place without a recorded defeat. It never counts
// toward the five deaths required for an Ace.
export function firstRespawn(g,team){
  let count=0,at=Infinity
  for(const u of g.heroes){
    if(u.team!==team)continue
    if(u.hp||u.sanctuary||!(u.deadUntil>g.time))return 0
    count++
    at=Math.min(at,u.deadUntil)
  }
  return count===5?at:0
}
