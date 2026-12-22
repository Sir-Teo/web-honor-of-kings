export const levels=['Easy','Standard','Hard']
export const difficulty=value=>levels.includes(value)?value:'Standard'

export function opponentLevel(g,u){
  return u.team===g.player.team?'Standard':g.difficulty
}

export function reactionTime(g,u){
  switch(opponentLevel(g,u)){
    case 'Easy':return .33
    case 'Hard':return .08
    default:return .15
  }
}

// Restart the reaction delay after losing sight of a hostile effect.
const sightings=new WeakMap()
export function reacted(g,u,p,dt){
  let seen=sightings.get(p)
  if(!seen)sightings.set(p,seen=new Map())
  let track=seen.get(u)
  if(!track||track.life!==u.life||g.time-track.last>dt+1e-6){
    track={life:u.life,start:g.time}
    seen.set(u,track)
  }
  track.last=g.time
  return g.time-track.start>=reactionTime(g,u)
}
