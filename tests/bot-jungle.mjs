// Verify every pick's opening route, Smite, first branch purchase and full
// clear. A ranged jungler can secure both buffs yet repeatedly reset a pack.
import assert from 'node:assert/strict'
import {heroes,swapBotLanes,replaceBot} from '../web/heroes.js'
import {tickRate} from '../web/match-clock.js'
import {Match} from '../web/game.js'
import {buildFor,items,indexOf} from '../web/equipment.js'

for(const team of [0,1]){
  const clears=[]
  for(const hero of heroes){
    const pick=heroes.find(h=>h.lane!=='Jungle'&&h.lane!==hero.lane)
    const draft=replaceBot(pick,heroes,team,hero.lane,hero.id)
    const pool=swapBotLanes(pick,draft,team,hero.lane,'Jungle')
    const game=new Match(pick,{arcana:{}},null,pool)
    const bot=game.heroes.find(u=>u.hero.id===hero.id)
    const label=hero.name+' team '+team
    assert.equal(bot.team,team,label)
    assert.equal(bot.hero.lane,'Jungle',label)
    assert.equal(bot.common,'smite',label)
    while(game.time<50&&!(bot.azure>game.time))game.tick(1/tickRate)
    assert.ok(bot.azure>game.time,label+' missed Azure')
    assert.ok(bot.commonReady>game.time,label+' did not cast Smite')
    clears.push(game.time)
    while(game.time<100&&bot.jungle?.tier!==2)game.tick(1/tickRate)
    assert.equal(bot.jungle?.tier,2,label)
    const [goal]=buildFor(bot.hero,null,bot.common)
    assert.equal(bot.jungle.stat,items[indexOf(goal)].jungle.stat,label)
    const untouched=()=>game.camps.filter(c=>c.side===team&&c.life===1)
    while(game.time<180&&game.winner===null&&untouched().length)game.tick(1/tickRate)
    assert.deepEqual(untouched().map(c=>c.buff),[],label+' missed a camp')
  }
  console.log('Team',team,clears.length,'full clears by 180s, Azure by',Math.max(...clears).toFixed(2)+'s')
}
