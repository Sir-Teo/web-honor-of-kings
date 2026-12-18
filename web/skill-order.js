export const maxLevel=15
export const xpNeeded=level=>120+level*20
export const maxRank=(level,i)=>i===2?Math.min(3,Math.floor(level/4)):Math.min(6,Math.ceil(level/2))

// Replay the planned prefix, counting manual choices against the earliest
// matching rank. Fill the first missing legal rank before following later picks.
export function nextSkill(ranks,level,order){
  const needed=[0,0,0]
  for(const i of order){
    if(++needed[i]>ranks[i]&&ranks[i]<maxRank(level,i))return i
  }
  return [2,0,1].find(i=>ranks[i]<maxRank(level,i))
}

export function completeOrder(prefix=[],preferred=0){
  const ranks=[0,0,0],order=[]
  for(let level=1;level<=maxLevel;level++){
    const i=[prefix[level-1],2,preferred,1-preferred].find(i=>
      Number.isInteger(i)&&i>=0&&i<=2&&ranks[i]<maxRank(level,i))
    ranks[i]++
    order.push(i)
  }
  return order
}

export const defaultOrder=Object.freeze(completeOrder())
export function skillOrder(hero,settings){
  const saved=settings?.orders?.[hero.id]
  if(Array.isArray(saved)&&saved.length===maxLevel){
    const order=completeOrder(saved)
    if(order.every((skill,i)=>skill===saved[i]))return order
  }
  return defaultOrder.slice()
}
