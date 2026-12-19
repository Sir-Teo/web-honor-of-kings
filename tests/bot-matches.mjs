// Exercise the full simulation without browser input or rendering.
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'

const stats=[0,1].map(()=>({flash:0,smite:0,heal:0,allyHeals:0}))
class BotMatch extends Match{
  useCommon(u,aim){
    const {x,y,healing}=u
    if(!super.useCommon(u,aim))return false
    const team=stats[u.team]
    team[u.common]++
    assert.ok(u.commonReady>this.time)
    if(u.common==='flash'){
      assert.ok(open(u.x,u.y))
      assert.ok(Math.hypot(u.x-x,u.y-y)>=2.5)
    }
    // Healing credit only counts HP actually restored to another hero.
    if(u.common==='heal'&&u.healing>healing)team.allyHeals++
    return true
  }
}

for(const offset of [0,5,11,17]){
  const pool=heroes.slice(offset).concat(heroes.slice(0,offset))
  const g=new BotMatch(pool[0],{},null,pool)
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

for(const [team,counts] of stats.entries()){
  console.log('Team',team,counts)
  for(const [key,n] of Object.entries(counts))assert.ok(n>0,'No '+key+' for team '+team)
}
