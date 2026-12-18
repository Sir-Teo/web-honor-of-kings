import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {wealth,mvp} from '../web/match-ui.js'
import {snapshot,restoreReport,recordMatch,recent,limit,sessionOnly} from '../web/history.js'
import {items} from '../web/equipment.js'

function match(){
  const g=new Match(heroes[0])
  const p=g.player
  g.buy(p,1)
  g.time=290
  g.hurt(p,g.heroes[5],1e6)
  for(const d of g.defenses.filter(d=>d.team===1&&d.lane===1).reverse())g.hurt(p,d,1e6)
  g.hurt(p,g.bases[1],1e6)
  return g
}

test('saved reports survive serialization without keeping live battle state or relying on current prices',()=>{
  const g=match(),original=wealth(g.player)
  const data=JSON.parse(JSON.stringify(snapshot(g,100)))
  assert.deepEqual(data.heroes[0].bag,[items[1].id])
  const saved=restoreReport(data)
  g.player.bag.length=0
  assert.deepEqual(saved.player.bag,[1])
  assert.equal(saved.heroes.length,10)
  assert.equal(saved.finished,100)
  assert.equal(saved.winner,0)
  assert.equal(saved.player,mvp(saved.heroes.slice(0,5)))
  assert.equal(saved.combatLog[0].killer,g.player.hero)
  assert.deepEqual(saved.objectives.map(o=>o.name),g.objectives.map(o=>o.name))
  assert.deepEqual(saved.towers,[3,0])
  assert.equal(saved.player.structureDamage,g.player.structureDamage)
  saved.player.bag=[]
  assert.equal(wealth(saved.player),original)
})
test('stored labels cannot inject markup and missing heroes invalidate only their own report',()=>{
  const data=snapshot(match())
  data.combatLog[0].title='<img src=x>'
  assert.equal(restoreReport(data).combatLog[0].title,'&lt;img src=x&gt;')
  data.heroes[0].hero=-1
  assert.throws(()=>restoreReport(data))
})
test('only completed games count once, newest first with a bounded history',()=>{
  let store='[null]'
  globalThis.localStorage={getItem:()=>store,setItem:(k,value)=>{store=value}}
  recordMatch(new Match(heroes[1]))
  assert.deepEqual(recent(),[])
  for(let i=1;i<=limit+2;i++){
    const g=match()
    g.time=i
    recordMatch(g);recordMatch(g)
  }
  assert.deepEqual(recent().map(r=>r.time),Array.from({length:limit},(_,i)=>limit+2-i))
  globalThis.localStorage.setItem=()=>{throw Error('quota')}
  const g=match()
  recordMatch(g)
  assert.equal(recent()[0].time,g.time)
  assert.ok(sessionOnly())
  delete globalThis.localStorage
})
