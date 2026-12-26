import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {waveReward} from '../web/farming.js'
import {teamGold,sampleEconomy} from '../web/economy.js'
import {wealth} from '../web/equipment.js'
import {snapshot,restoreReport} from '../web/history.js'
import {skillReport} from '../web/skill-report.js'

test('remote Vanguard shares decide a close lead on either side, including after a saved match',()=>{
  for(const side of [0,1]){
    const g=new Match(heroes[0])
    g.time=472
    const spawn=(team,type)=>Object.assign(g.add(team,'minion',{x:50,y:50},100,100,3),
      {lane:0,reward:waveReward(type,0,g.time)})
    // All five heroes are at home. The Vanguard splits 84 gold five
    // ways, while a solo last hit on the other side pays 81 gold.
    const vanguard=Object.assign(spawn(side,'vanguard'),{vanguard:true})
    const ally=g.heroes.find(h=>h.team===side)
    g.hurt(vanguard,spawn(1-side,'ballista'),1e6)
    g.hurt(g.heroes.find(h=>h.team!==side),spawn(side,'warrior'),1e6)
    assert.equal(ally.gold,316.8)
    assert.ok(g.buy(ally,0))
    assert.equal(wealth(ally),316)
    const expected=side?[1581,1584]:[1584,1581]
    assert.deepEqual(teamGold(g),expected)
    assert.equal(skillReport(g,'tab').state,side?'Behind by 3':'Ahead by 3')
    g.winner=side
    sampleEconomy(g)
    const record=JSON.parse(JSON.stringify(snapshot(g)))
    const report=restoreReport(record)
    assert.deepEqual(report.trend.at(-1).slice(1,3),expected)
    assert.deepEqual(teamGold(report),expected)
    assert.equal(wealth(report.heroes.find(h=>h.team===side)),316)
    // Old saves have only whole values. Keep those original totals.
    for(const hero of record.heroes)hero.value=Math.floor(hero.value)
    assert.deepEqual(teamGold(restoreReport(record)),side?[1581,1580]:[1580,1581])
  }
})

test('team gold floors each side independently after correcting floating-point drift',()=>{
  const g=new Match(heroes[0])
  for(const u of g.heroes)u.gold=316.2
  g.heroes[0].gold-=1e-10
  g.heroes[5].gold-=.001
  assert.deepEqual(teamGold(g),[1581,1580])
})
