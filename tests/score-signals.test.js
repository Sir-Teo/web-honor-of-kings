import {existsSync} from 'node:fs'
import {commonSkills} from '../web/common.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {recentCast,reportCast,scoreOffer,scoreSignal,signalBoard,ultimateEstimate,spellStatus} from '../web/score-signals.js'
import {indexOf} from '../web/equipment.js'
import {heroReply} from '../web/signals.js'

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

test('a new Protect reply replaces an earlier report on the field and keeps it in chat',()=>{
  const {g,a,e}=setup()
  assert.ok(scoreSignal(g,a,'hero'))
  const report=g.scoreMessage
  g.time+=.4
  assert.equal(scoreSignal(g,e,'protect'),false)
  assert.equal(g.scoreMessage,report)
  assert.ok(scoreSignal(g,a,'protect'))
  assert.ok(!g.scoreMessage&&heroReply(g))
  assert.deepEqual(g.teamMessages.map(m=>m.text),[report.text,'Protect '+a.hero.name])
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

test('quick reports observe a local cast before Flash moves and never send automatically',()=>{
  const {g,e}=setup()
  Object.assign(g.player,{x:44,y:50})
  g.heroes[1].x=35
  assert.ok(g.useCommon(e,{x:1,y:0}))
  assert.ok(g.concealed(e,g.player.team))
  const c=recentCast(g)
  assert.equal(c.target,e)
  assert.equal(c.icon,'flash')
  assert.equal(g.spellReports,undefined)
  assert.equal(g.teamMessages,undefined)
  assert.equal(g.focusCall,undefined)
  g.time+=2.25
  for(const key of ['commonReady','cd','mana','ranks'])
    Object.defineProperty(e,key,{get(){throw Error('hidden '+key)}})
  const order=g.call={type:'gather',until:16}
  assert.ok(reportCast(g,c))
  assert.equal(g.spellReports.get(e),130)
  assert.equal(spellStatus(g,e),'~118s')
  assert.equal(g.call,order)
  assert.equal(g.focusCall.target,e)
  assert.equal(g.teamMessages[0].text,'Enemy '+e.hero.name+' used Flash')
  g.time+=1
  assert.ok(!reportCast(g,c))
  assert.equal(g.teamMessages.length,1)
})

test('fog, hidden approaches, remote allies, practice and rejected casts provide no shortcut',()=>{
  for(const mode of ['fog','stealth','remote','practice','replay','failed','dead']){
    const {g,e,a}=setup()
    Object.assign(g.player,{x:50,y:50})
    if(mode==='fog'){a.x=35;e.x=63}
    if(mode==='stealth')e.hiddenUntil=15
    if(mode==='remote')g.player.x=35
    if(mode==='practice')g.practice={}
    if(mode==='replay')g.replay=true
    if(mode==='dead')g.player.hp=0
    if(mode==='failed')e.common='smite'
    assert.equal(g.useCommon(e,{x:-1,y:0}),mode!=='failed',mode)
    if(mode==='fog')assert.equal(g.concealed(e,g.player.team),false)
    assert.equal(g.seenCasts,undefined,mode)
  }
})

test('an ultimate report captures the level at the cast and preserves the other spell',()=>{
  const {g,e}=setup()
  Object.assign(g.player,{x:51,y:50})
  Object.assign(e,{level:7,ranks:[3,3,1],mana:0})
  assert.ok(!g.cast(e,2,{x:-1,y:0}))
  assert.equal(recentCast(g),undefined)
  e.mana=600
  assert.ok(g.useCommon(e,{x:0,y:1}))
  const spell=recentCast(g)
  assert.ok(g.cast(e,2,{x:-1,y:0}))
  const ult=recentCast(g)
  assert.equal(ult.icon,'ultimate')
  e.level=8
  g.time+=1
  assert.ok(reportCast(g,spell))
  assert.ok(!reportCast(g,ult))
  g.time+=1
  assert.equal(recentCast(g),ult)
  assert.ok(reportCast(g,ult))
  assert.equal(g.ultimateReports.get(e),10+e.hero.skills[2][1])
  assert.equal(g.spellReports.get(e),130)
})

test('expired, superseded and manually handled reports cannot clear or restart an estimate',()=>{
  for(const mode of ['timeout','newLife','observer','manual','newCast','finish']){
    const {g,e}=setup()
    Object.assign(g.player,{x:50,y:50})
    assert.ok(g.useCommon(e,{x:-1,y:0}))
    const c=recentCast(g)
    if(mode==='timeout')g.time+=4
    if(mode==='newLife')e.life++
    if(mode==='observer')g.player.life++
    if(mode==='manual')scoreSignal(g,e,'spell')
    if(mode==='newCast'){
      g.time++
      e.commonReady=0
      assert.ok(g.useCommon(e,{x:1,y:0}))
    }
    if(mode==='finish')g.winner=1
    assert.ok(!reportCast(g,c),mode)
    assert.equal(spellStatus(g,e),mode==='manual'?'~120s':'Used?',mode)
  }
})

test('reporting another witnessed cast refreshes an earlier estimate and snapshots the spell equipment',()=>{
  const {g,e}=setup()
  Object.assign(g.player,{x:50,y:50})
  assert.ok(scoreSignal(g,e,'spell'))
  g.time+=10
  assert.ok(g.useCommon(e,{x:-1,y:0}))
  e.boots=1423
  g.time+=1.5
  assert.ok(reportCast(g,recentCast(g)))
  assert.equal(g.spellReports.get(e),140)
  assert.equal(g.scoreMessage.icon,'flash')
  assert.ok(scoreSignal(g,e,'spell'))
  assert.equal(spellStatus(g,e),'Used?')
})

test('ending a beam does not offer another ultimate report',()=>{
  const {g,e}=setup()
  Object.assign(g.player,{x:50,y:50})
  Object.assign(e,{hero:heroes.find(h=>h.id===142),mana:600,ranks:[2,1,1],level:4})
  assert.ok(g.cast(e,2,{x:-1,y:0}))
  assert.ok(reportCast(g,recentCast(g)))
  g.time+=1.5
  assert.ok(g.canRecast(e,2))
  assert.ok(g.cast(e,2))
  assert.equal(recentCast(g),undefined)
})

test('a held enemy timer stays valid while counting down but not after expiry or replacement',()=>{
  for(const [key,field] of [['spell','spellReports'],['ult','ultimateReports'],['moon','moonReports'],['curtain','curtainReports'],['manaShield','manaShieldReports']]){
    const {g,e}=setup()
    Object.assign(e,{level:8,hiddenUntil:999,bag:[indexOf(1239),indexOf(1127),indexOf(1227)]})
    for(const prop of ['commonReady','cd','ranks','moonReady','curtainReady','manaShieldReady','mana'])
      Object.defineProperty(e,prop,{get(){throw Error('private '+prop)}})
    const report=scoreOffer(g,e,key)
    assert.ok(scoreSignal(g,e,key))
    const clear=scoreOffer(g,e,key),end=g[field].get(e)
    assert.notEqual(clear,report)
    g.time=end-1
    assert.equal(scoreOffer(g,e,key),clear)
    g.time=end
    assert.equal(scoreOffer(g,e,key),report)
    assert.ok(scoreSignal(g,e,key))
    assert.notEqual(scoreOffer(g,e,key),clear)
  }
})

test('scoreboard presses follow a hero life and equipped item, while live status values can change',()=>{
  const {g,a,e}=setup()
  const health=scoreOffer(g,a,'hero'),spell=scoreOffer(g,a,'spell')
  a.hp/=2
  g.time+=2
  assert.equal(scoreOffer(g,a,'hero'),health)
  assert.equal(scoreOffer(g,a,'spell'),spell)
  const focus=scoreOffer(g,e,'hero')
  e.hp=0
  assert.notEqual(scoreOffer(g,e,'hero'),focus)
  e.hp=e.max
  e.life++
  assert.notEqual(scoreOffer(g,e,'hero'),focus)
  e.bag=[1,indexOf(1239)]
  const slot=scoreOffer(g,e,'item0'),moon=scoreOffer(g,e,'moon')
  e.bag=[2,indexOf(1242)]
  assert.notEqual(scoreOffer(g,e,'item0'),slot)
  assert.notEqual(scoreOffer(g,e,'moon'),moon)
})
