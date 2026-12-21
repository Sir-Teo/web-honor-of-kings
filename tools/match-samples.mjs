import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'

// Keep lane and progression measurements on the same six lineups. The
// player slot retains its normal loadout and the bot supplies the inputs.
export function* matchSamples(all=false){
  for(const offset of all?heroes.keys():[0,5,11,17,3,1]){
    const pool=heroes.slice(offset).concat(heroes.slice(0,offset))
    const game=new Match(pool[0],{arcana:{}},null,pool)
    game.playerActions=dt=>game.bot(game.player,dt)
    yield {offset,game}
  }
}
