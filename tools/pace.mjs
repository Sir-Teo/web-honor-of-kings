// Repeat the same unassisted opening with the standard team AI on both sides.
import {tickRate} from '../web/match-clock.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {wealth} from '../web/equipment.js'

const args=process.argv.slice(2)
const equipped=!args.includes('--no-arcana')
const id=Number(args.find(a=>a!=='--no-arcana')??142)
const hero=heroes.find(h=>h.id===id)
if(!hero)throw Error('Use a playable hero ID: '+heroes.map(h=>h.id).join(', '))
const game=new Match(hero,equipped?{arcana:{}}:{})
game.playerActions=dt=>game.bot(game.player,dt)
const rows=game.heroes.map(h=>({hero:h.hero.name,lane:h.hero.lane,baseTravel:h.speed.toFixed(2)}))
const minute=tickRate*60
const opening=game.heroes.filter(h=>h.hero.lane==='Jungle').map(h=>({h,row:{hero:h.hero.name,team:h.team}}))
for(let i=1;i<=10*minute&&game.winner===null;i++){
  game.tick(1/tickRate)
  if(i<=3*minute)for(const {h,row} of opening){
    // Sample the hero's actual buffs, not the time a camp dies. An
    // opponent might steal the golem or transfer its buff on defeat.
    for(const key of ['azure','crimson'])if(h[key]>game.time)row[key]??=+game.time.toFixed(2)
    if(h.ranks[2]&&row.ultimate==null){
      row.ultimate=+game.time.toFixed(2)
      row.wealthAtUltimate=wealth(h)
    }
    if(i%minute===0)row[i/minute+'m']=wealth(h)
  }
  for(const [index,h] of game.heroes.entries()){
    const row=rows[index]
    if(h.level>=2)row.level2??=+game.time.toFixed(1)
    if(h.level>=4)row.level4??=+game.time.toFixed(1)
    if(game.winner!==null)row.finish=wealth(h)+' / L'+h.level
    if(i===minute||i===2*minute||i===4*minute||i===10*minute)row[i/minute+'m']=wealth(h)+' / L'+h.level
  }
}
console.log(hero.name, equipped?'default Arcana':'without Arcana')
console.log('Opening jungle timings in seconds and total wealth including purchases')
console.table(opening.map(o=>o.row),['hero','team','azure','crimson','ultimate','wealthAtUltimate','1m','2m','3m'])
console.table(rows)
console.log('Seconds',+game.time.toFixed(2),'kills',game.score,'towers lost',game.defenses.filter(d=>!d.hp&&d.kind==='tower').length)
