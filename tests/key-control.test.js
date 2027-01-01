import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {disable} from '../web/rewards.js'
import {combatReport} from '../web/announcements.js'
import {snapshot,restoreReport} from '../web/history.js'

function fight(id=114){
  const g=new Match(heroes.find(h=>h.id===id))
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  const [p,a,,,,x,y,z,w]=g.heroes
  Object.assign(p,{x:50,y:50,level:4,ranks:[1,1,1],common:'stun'})
  for(const h of [x,y,z])Object.assign(h,{x:52,y:50})
  const kill=(v,k=a)=>g.hurt(k,v,1e6,false,true)
  return {g,p,a,x,y,z,w,kill}
}

test('one Stun earns one shared-fight reward, counted inside gold in the log and saved report',()=>{
  const {g,p,x,y,kill}=fight()
  assert.ok(g.useCommon(p))
  assert.equal(p.gold,300)
  g.time=.4
  kill(x)
  assert.equal(p.gold,472)
  assert.match(g.controlHighlight.text,/Key crowd control.*60/)
  assert.deepEqual(g.combatLog[0].payouts[1],{id:p.hero.id,bonus:0,support:false,gold:172,xp:24,control:60})
  kill(y)
  assert.equal(p.gold,547)
  assert.equal(g.combatLog[1].payouts[1].control,undefined)
  g.winner=0
  const saved=JSON.parse(JSON.stringify(snapshot(g)))
  const report=restoreReport(saved)
  assert.match(combatReport(report,String),/172g.*60g key crowd control/)
  saved.combatLog[0].payouts[1].control=120
  assert.throws(()=>restoreReport(saved))
})

test('Robo Smash pays the same bonus whether its first or last contact defeats a hero',()=>{
  for(const order of [0,2]){
    const {g,p,x,y,z}=fight()
    const targets=[x,y,z]
    targets[order].hp=1
    assert.ok(g.cast(p,1,{x:1,y:0}))
    for(let i=0;i<14;i++)g.tick(1/30)
    assert.equal(g.combatLog.length,1)
    assert.equal(p.gold,585)
    assert.equal(g.combatLog[0].payouts[0].gold,285)
    assert.equal(g.combatLog[0].payouts[0].control,60)
  }
})

test('only effective, distinct enemy hero control in one cast can qualify',()=>{
  for(const reason of ['immune','resistance','overlap','separate','repeated','expired','unrelated']){
    const {g,p,x,y,z,w,kill}=fight()
    if(reason==='immune'){
      z.indomitable=1
      g.add(1,'minion',{x:51,y:50},1000,10,2)
    }
    if(reason==='resistance')x.boots=y.boots=z.boots=1422
    if(reason==='overlap')z.stun=.25 // exactly two new seconds, needs more
    if(reason==='separate'||reason==='repeated'){
      const cast={}
      disable(g,p,x,1,'stun',cast)
      disable(g,p,y,1,'stun',cast)
      if(reason==='separate')disable(g,p,z,1,'stun',{})
      else disable(g,p,x,2,'stun',cast)
    }else assert.ok(g.useCommon(p))
    g.time=reason==='expired'?8.01:.4
    kill(reason==='unrelated'?w:x)
    assert.ok(g.combatLog[0].payouts.every(row=>!row.control),reason)
  }
})

test('a fresh hit cannot restore expired control credit',()=>{
  const {g,p,x,kill}=fight()
  assert.ok(g.useCommon(p))
  g.time=8.1
  g.hurt(p,x,10,false,true)
  kill(x)
  assert.equal(p.assists,1)
  assert.equal(p.gold,412)
})

test('one cast controlling all five opponents upgrades the first payout without stacking both tiers',()=>{
  for(const first of [0,2,4]){
    const {g,p,kill}=fight()
    const cast={},foes=g.heroes.slice(5)
    for(const [i,v] of foes.entries()){
      disable(g,p,v,1,'stun',cast)
      if(i===first||i===4)kill(v,p)
    }
    const [event,second]=g.combatLog
    assert.equal(event.payouts[0].control,120)
    assert.equal(event.payouts[0].gold,345)
    assert.equal(second?.payouts[0].control,undefined)
    assert.equal(p.gold,300+345+(second?150:0))
    assert.match(g.controlHighlight.text,/Perfect crowd control.*120/)
    g.winner=0
    const data=JSON.parse(JSON.stringify(snapshot(g)))
    assert.match(combatReport(restoreReport(data),String),/120g perfect crowd control.*225g base/s)
    data.combatLog[0].payouts[0].controlTargets=4
    assert.throws(()=>restoreReport(data))
  }
})

test('a fifth stop from another cast or a later tick cannot upgrade a paid crowd control bonus',()=>{
  for(const later of [false,true]){
    const {g,p,kill}=fight()
    const cast={}
    for(const v of g.heroes.slice(5,9))disable(g,p,v,1,'stun',cast)
    kill(g.heroes[5])
    if(later)g.time=.1
    disable(g,p,g.heroes[9],1,'stun',later?cast:{})
    assert.equal(g.combatLog[0].payouts[1].control,60)
    assert.equal(p.gold,472)
  }
})
