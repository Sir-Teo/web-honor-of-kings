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
