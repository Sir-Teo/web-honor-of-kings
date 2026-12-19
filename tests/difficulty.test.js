import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {reactionTime} from '../web/difficulty.js'
import {leadAim} from '../web/bot-combat.js'
import {snapshot,restoreReport,draftFromReport} from '../web/history.js'

test('difficulty only changes opponent decisions and stays fixed until the next match',()=>{
  for(const [difficulty,delay] of [['Easy',.33],['Standard',.15],['Hard',.08]]){
    const settings={difficulty}
    const g=new Match(heroes[0],settings)
    settings.difficulty='Standard'
    const ally=g.heroes[1],bot=g.heroes[5],v=g.player
    assert.equal(reactionTime(g,ally),.15)
    assert.equal(reactionTime(g,bot),delay)
    Object.assign(v,{x:50,y:50,observed:{speed:5,life:v.life,at:0,x:50,y:50,dx:0,dy:1}})
    for(const u of [bot,ally]){
      Object.assign(u,{x:44,y:50,hero:heroes.find(h=>h.id===112)})
      const aim=leadAim(g,u,v,1,6)
      if(u===bot&&difficulty==='Easy')assert.equal(aim,undefined)
      else assert.ok(aim.y>0)
    }
  }
})

test('reused teams carry difficulty and old or malformed reports default to Standard',()=>{
  const g=new Match(heroes[0],{difficulty:'Hard'})
  g.winner=0
  const record=snapshot(g)
  assert.equal(draftFromReport(restoreReport(record)).difficulty,'Hard')
  for(const value of [undefined,'unknown',{}]){
    record.difficulty=value
    assert.equal(restoreReport(record).difficulty,'Standard')
    assert.equal(new Match(heroes[0],{difficulty:value}).difficulty,'Standard')
  }
})
