import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {progressAtMatch,teamComparison,graphPoint} from '../web/progress-report.js'
import {profit} from '../web/assets/profit.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {snapshot,restoreReport} from '../web/history.js'

test('post-match art and motion come from the reward panel and its linked atlas',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['profit/form'].key,'2f4295271d16eb14')
  assert.equal(sources['profit/atlas'].key,'0a741e71988b0a79')
  for(const name of ['frame','graph','stand','line','base','gain','track']){
    const item=sources['profit-'+name+'.png']
    assert.equal(item.form,'profit/form')
    assert.ok(item.match==='visual'||item.atlas==='Settlement_Atlas')
  }
  assert.equal(profit.rate,60)
  assert.equal(profit.in.length,21)
  assert.equal(profit.out.length,17)
  assert.deepEqual(profit.in[0],[0,-30,100])
  assert.deepEqual(profit.in.at(-1),[1,-50,0])
  assert.equal(profit.out.at(-1)[0],0)
  assert.equal(profit.out.at(-1)[2],-100)
  assert.deepEqual(profit.slider,[304,19])
})

test('a promotion resets only the displayed progress toward the next tier',()=>{
  for(const n of [100,400,1400,3400]){
    const win=progressAtMatch({winner:0,proficiency:n})
    assert.equal(win.before.total,n-20)
    assert.equal(win.current.tier,win.before.tier+1)
    assert.ok(win.promoted)
    assert.equal(win.fill,n===3400?1:0)
    const loss=progressAtMatch({winner:1,proficiency:n+10})
    assert.equal(loss.before.total,n)
    assert.ok(!loss.promoted)
    assert.equal(loss.gain,10)
  }
  const carry=progressAtMatch({winner:0,proficiency:110})
  assert.equal(carry.fill,10/300)
  assert.equal(carry.base,0)
  const max=progressAtMatch({winner:1,proficiency:3900})
  assert.equal(max.current.total,3900)
  assert.equal(max.fill,1)
  assert.equal(max.base,1)
})

test('the five axes use only the player’s team and agree after history restoration',()=>{
  const g=new Match(heroes[0])
  g.winner=0
  g.time=600
  g.score=[20,4]
  Object.assign(g.player,{kills:8,assists:2,deaths:2,damage:19873,gold:8700})
  Object.assign(g.heroes[1],{kills:12,assists:8,deaths:3,damage:26000,gold:10000})
  Object.assign(g.heroes[5],{kills:4,assists:0,damage:91000,gold:23000})
  const axes=teamComparison(g)
  assert.deepEqual(axes.map(a=>a.label),['Damage','Survival','Team fights','Farming','KDA'])
  assert.deepEqual(axes.map(a=>a.own),['19,873','2','50%','8,700','5'])
  assert.deepEqual(axes.map(a=>a.best),['26,000','0','100%','10,000','6.67'])
  assert.equal(axes[1].ratio,1/3)
  assert.equal(axes[2].ratio,.5)
  assert.deepEqual(teamComparison(restoreReport(snapshot(g))),axes)
})

test('a scoreless game has no contribution or KDA and all dots stay inside the chart',()=>{
  const g=new Match(heroes[0])
  const axes=teamComparison(g)
  assert.equal(axes[2].own,'0%')
  assert.equal(axes[4].own,'0')
  for(const [i,a] of axes.entries()){
    assert.ok(a.ratio>=0&&a.ratio<=1)
    assert.deepEqual(graphPoint(i,0),graphPoint(0,0))
    for(const [j,v] of graphPoint(i,a.ratio).entries())assert.ok(v>=0&&v<=profit.chart[j])
  }
})
