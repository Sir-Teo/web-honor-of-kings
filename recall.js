export const recallDuration=7

export function recallProgress(u,t){
  if(!(u.recall>t))return 0
  return Math.max(0,1-(u.recall-t)/(u.nimbus?.duration||recallDuration))
}
