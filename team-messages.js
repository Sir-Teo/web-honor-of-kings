// Only retain what was announced. A historical ping must not follow the
// actor, reveal its later position, or keep a unit alive after despawn.
export function rememberMessage(g,text,image,speaker){
  if(g.practice||speaker&&speaker.team!==g.player.team)return
  const log=g.teamMessages??=[]
  log.push({at:g.time,text,image,sender:speaker?.hero.name||'You'})
  if(log.length>60)log.shift()
}

export function shareStatus(g,report){
  if(!report||g.practice||g.winner!==null||g.shareReady>g.time)return false
  const {text,image}=report
  g.scoreMessage={text,image,until:g.time+3}
  rememberMessage(g,text,image)
  g.shareReady=g.time+1
  return true
}
