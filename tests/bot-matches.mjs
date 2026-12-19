// Exercise the full simulation without browser input or rendering.
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

for(const offset of [0,5,11,17]){
  const pool=heroes.slice(offset).concat(heroes.slice(0,offset))
  const g=new Match(pool[0],{},null,pool)
  g.playerActions=dt=>g.bot(g.player,dt)
  for(let i=0;i<20*60*20&&g.winner===null;i++){
    g.tick(1/20)
    if(i%20===0)for(const u of g.heroes){
      assert.ok(Number.isFinite(u.x+u.y+u.hp),u.hero.name+' at '+g.time)
    }
  }
  assert.ok([0,1].includes(g.winner),'Unfinished draft '+offset)
  assert.ok(g.defenses.some(d=>d.kind==='base'&&d.team!==g.winner&&!d.hp))
  console.log(pool[0].name,Math.floor(g.time)+'s',g.score.join('–'),'winner',g.winner)
}
