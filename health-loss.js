// Browser timings. Each hit drains independently so a rapid volley can't keep
// the first hit on screen indefinitely. Store actual HP, independent of zoom.
const history=new WeakMap()
export const recentLosses=u=>history.get(u)
const hold=.12,drain=.4
export function recordLoss(u,t,damage){
  if(!(damage>0&&u.hp>0))return
  let losses=history.get(u)
  if(!losses)history.set(u,losses=[])
  while(losses.length&&(losses[0].life!==u.life||t-losses[0].at>=hold+drain))losses.shift()
  losses.push({life:u.life,at:t,before:u.hp+damage,damage})
}

export function visibleLoss(u,t){
  const losses=u.replayLosses??history.get(u)
  if(!u.hp||!losses)return 0
  let amount=0
  for(let i=losses.length-1;i>=0;i--){
    const hit=losses[i],age=t-hit.at
    if(hit.life!==u.life||age>=hold+drain)break
    // Healing fills the gap from the left, including heals between hits.
    const left=Math.max(0,hit.before-u.hp-amount)
    amount+=Math.min(left,hit.damage*Math.min(1,(hold+drain-age)/drain))
  }
  return Math.min(amount,Math.max(0,u.max-u.hp))
}
