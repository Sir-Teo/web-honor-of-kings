// Repeat the same unassisted opening with the standard team AI on both sides.
import {tickRate} from '../web/match-clock.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {wealth} from '../web/equipment.js'

const game=new Match(heroes.find(h=>h.id===142),{arcana:{}})
game.playerActions=dt=>game.bot(game.player,dt)
const rows=game.heroes.map(h=>({hero:h.hero.name,lane:h.hero.lane,baseTravel:h.speed.toFixed(2)}))
const minute=tickRate*60
for(let i=1;i<=10*minute&&game.winner===null;i++){
  game.tick(1/tickRate)
  for(const [index,h] of game.heroes.entries()){
    const row=rows[index]
    if(h.level>=2)row.level2??=+game.time.toFixed(1)
    if(h.level>=4)row.level4??=+game.time.toFixed(1)
    if(game.winner!==null)row.finish=wealth(h)+' / L'+h.level
    if(i===minute||i===2*minute||i===4*minute||i===10*minute)row[i/minute+'m']=wealth(h)+' / L'+h.level
  }
}
console.table(rows)
console.log('Seconds',+game.time.toFixed(2),'kills',game.score,'towers lost',game.defenses.filter(d=>!d.hp&&d.kind==='tower').length)
