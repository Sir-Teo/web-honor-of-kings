export const recallDuration=7

export function recallAction(u,t){
  if(!(u.recall>t))return 'Recall'
  if(u.nimbus)return 'Cancel flight'
  if(u.hero.id===167&&Math.hypot(u.x-u.spawn.x,u.y-u.spawn.y)>=1)return 'Ride Nimbus Cloud'
  return 'Cancel recall'
}

export function recallProgress(u,t){
  if(!(u.recall>t))return 0
  return Math.max(0,1-(u.recall-t)/(u.nimbus?.duration||recallDuration))
}
