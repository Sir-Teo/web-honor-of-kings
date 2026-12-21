// Repeat the same unassisted opening with the standard team AI on both sides.
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {wealth} from '../web/equipment.js'

const game=new Match(heroes.find(h=>h.id===142),{arcana:{}})
game.playerActions=dt=>game.bot(game.player,dt)
const rows=game.heroes.map(h=>({hero:h.hero.name,lane:h.hero.lane,baseTravel:h.speed.toFixed(2)}))
for(let i=1;i<=18000&&game.winner===null;i++){
  game.tick(1/30)
  for(const [index,h] of game.heroes.entries()){
    const row=rows[index]
    if(h.level>=2)row.level2??=+game.time.toFixed(1)
    if(h.level>=4)row.level4??=+game.time.toFixed(1)
    if(game.winner!==null)row.finish=wealth(h)+' / L'+h.level
    if(i===1800||i===3600||i===7200||i===18000)row[i/1800+'m']=wealth(h)+' / L'+h.level
  }
}
console.table(rows)
console.log('Seconds',+game.time.toFixed(2),'kills',game.score,'towers lost',game.defenses.filter(d=>!d.hp&&d.kind==='tower').length)
