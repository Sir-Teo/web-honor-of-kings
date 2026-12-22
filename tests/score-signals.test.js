import {existsSync} from 'node:fs'
import {commonSkills} from '../web/common.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {scoreSignal,signalBoard,ultimateEstimate,spellStatus} from '../web/score-signals.js'

function setup(){
  const g=new Match(heroes[0]),a=g.heroes[1],e=g.heroes[5],other=g.heroes[6]
  g.time=10
  Object.assign(a,{x:50,y:50,common:'smite',commonReady:17.5})
  Object.assign(e,{x:55,y:50,common:'flash',exposed:50})
  Object.assign(other,{x:53,y:50,exposed:50})
  return {g,a,e,other}
}

test('enemy cooldowns use manual reports and cannot read hidden timers',()=>{
  const {g,e}=setup()
  for(const key of ['commonReady','cd','mana','ranks']){
    Object.defineProperty(e,key,{get(){throw Error('hidden '+key)}})
  }
  assert.match(signalBoard(g),/Report .* used Flash/)
  assert.equal(spellStatus(g,e),'Used?')
  assert.ok(scoreSignal(g,e,'spell'))
  assert.equal(spellStatus(g,e),'~120s')
  g.time+=5.3
  assert.equal(spellStatus(g,e),'~115s')
  assert.ok(scoreSignal(g,e,'spell'))
  assert.equal(spellStatus(g,e),'Used?')
  assert.equal(g.focusCall,null)
  scoreSignal(g,e,'spell')
  g.time+=120
  assert.equal(spellStatus(g,e),'Used?')
})

test('team messages use live ally cooldowns, ultimate states, health, respawns and gear',()=>{
  const {g,a}=setup()
  const check=(key,expected)=>{
    assert.ok(scoreSignal(g,a,key))
    assert.match(g.scoreMessage.text,expected)
    assert.equal(g.scoreMessage.until,g.time+3)
  }
  check('spell',/Smite · 8s/)
  g.time=18
  check('spell',/Smite · Ready/)
  check('ult',/Locked/)
  a.ranks[2]=1;a.cd[2]=23
  check('ult',/5s/)
  a.cd[2]=0
  check('ult',/Ready/)
  a.hp=a.max*.4
  check('hero',/40% HP/)
  a.hp=0;a.deadUntil=23.8
  check('hero',/Reviving in 6s/)
  check('ult',/Ultimate · Revive 6s/)
  a.sanctuary={x:a.x,y:a.y}
  a.deadUntil=g.time+2
  assert.match(signalBoard(g),/Ultimate · Revives here in 2s/)
  assert.doesNotMatch(signalBoard(g),/undefined/)
  check('ult',/Ultimate · Revives here in 2s/)
  g.time+=1
  check('ult',/Ultimate · Revives here in 1s/)
  a.bag=[1];a.gold=1000
  check('item0',/Iron Sword/)
  check('gold',/1,275 gold/)
  assert.ok(!scoreSignal(g,a,'item1'))
})

test('focus only biases in-range allied bots and expires on timeout, loss of sight or death',()=>{
  const {g,a,e,other}=setup()
  const order=g.call={type:'gather',until:13}
  assert.equal(g.target(a,8),other)
  assert.ok(scoreSignal(g,e,'hero'))
  assert.equal(g.call,order)
  assert.equal(g.target(a,8),e)
  assert.equal(g.target(a,4),other)
  Object.assign(g.player,{x:50,y:50})
  assert.equal(g.target(g.player,8),other)
  e.hiddenUntil=15
  assert.equal(g.target(a,8),other)
  e.hiddenUntil=0
  g.time=17
  assert.equal(g.target(a,8),other)
  scoreSignal(g,e,'spell')
  assert.equal(g.target(a,8),e)
  e.life++
  assert.equal(g.target(a,8),other)
})

test('invalid messages and finished games cannot create a call',()=>{
  const {g,e}=setup()
  assert.ok(!scoreSignal(g,e,'ult'))
  assert.ok(!scoreSignal(g,e,'item9'))
  assert.ok(!scoreSignal(g,{...e},'hero'))
  g.winner=0
  assert.ok(!scoreSignal(g,e,'spell'))
  assert.equal(g.scoreMessage,undefined)
})

test('Smite signals show the equipped upgrade while keeping the existing cooldown estimate',async()=>{
  const {g,a,e}=setup()
  const {purchase,indexOf,sell}=await import('../web/equipment.js')
  e.common='smite'
  for(const u of [a,e]){
    u.gold=500
    assert.ok(purchase(u,indexOf(1511)))
  }
  assert.match(signalBoard(g),/Report .* used Smite Aura/)
  assert.ok(scoreSignal(g,a,'spell'))
  assert.match(g.scoreMessage.text,/Smite Aura · 8s/)
  assert.ok(scoreSignal(g,e,'spell'))
  assert.match(g.scoreMessage.text,/used Smite Aura/)
  assert.ok(sell(e,0))
  assert.equal(spellStatus(g,e),'~30s')
  assert.match(signalBoard(g),/Clear .* Smite estimate/)
})

test('ultimate reports snapshot the level-based cooldown independently of spell reports',()=>{
  const {g,e}=setup()
  for(const key of ['cd','ranks','haste','mana','commonReady']){
    Object.defineProperty(e,key,{get(){throw Error('hidden '+key)}})
  }
  e.level=3
  assert.equal(scoreSignal(g,e,'ult'),false)
  e.level=8
  assert.match(signalBoard(g),/Report .* used ultimate/)
  const duration=e.hero.skills[2][1]-e.hero.cdStep[2]
  assert.ok(scoreSignal(g,e,'ult'))
  e.level=12
  g.time+=1
  assert.equal(ultimateEstimate(g,e),Math.ceil(duration-1))
  assert.match(signalBoard(g),/Clear .* ultimate estimate/)
  scoreSignal(g,e,'spell')
  scoreSignal(g,e,'ult')
  assert.equal(ultimateEstimate(g,e),0)
  assert.equal(g.focusCall.source,'spell')
  assert.equal(spellStatus(g,e),'~120s')
  e.hp=0
  g.focusCall=null
  scoreSignal(g,e,'ult')
  assert.equal(g.focusCall,null)
  g.time+=duration
  assert.equal(ultimateEstimate(g,e),0)
})

test('every enemy spell report uses an APK badge until cleared',()=>{
  const {g,e}=setup()
  for(const key of Object.keys(commonSkills)){
    e.common=key
    assert.ok(scoreSignal(g,e,'spell'))
    assert.equal(g.scoreMessage.icon,key)
    const path=key==='teleport'?'assets/map-portal.png':'assets/report-'+key+'.png'
    assert.ok(existsSync(new URL('../web/'+path,import.meta.url)))
    assert.ok(signalBoard(g).includes(path))
    scoreSignal(g,e,'spell')
    assert.equal(g.scoreMessage.icon,undefined)
    assert.ok(!signalBoard(g).includes(path))
  }
})
