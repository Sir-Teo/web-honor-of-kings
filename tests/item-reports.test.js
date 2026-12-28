import {existsSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {items,indexOf,purchase,sell} from '../web/equipment.js'
import {useActive,actives} from '../web/active-items.js'
import {skillReport,shareSkill} from '../web/skill-report.js'
import {itemTimer} from '../web/live-score.js'
import {focusBonus,itemEstimate,recentCast,reportCast,scoreSignal,signalBoard} from '../web/score-signals.js'

function setup(...ids){
  const g=new Match(heroes[0]),[p,a]=g.heroes,e=g.heroes[5]
  g.time=1210
  Object.assign(p,{x:50,y:50,gold:50000,roamClock:g.time})
  Object.assign(e,{x:54,y:50,gold:50000,exposed:g.time+20,roamClock:g.time})
  for(const id of ids)assert.ok(purchase(e,indexOf(id)))
  return {g,p,a,e}
}

test('a bot actually entering Moonguard offers a four-second report, and immunity defers the focus bonus',()=>{
  const {g,e,a}=setup(1239)
  e.hp=e.max*.2
  e.heroCombat=g.time
  g.tick(1/30)
  const c=recentCast(g)
  assert.equal(c.target,e)
  assert.ok(e.moonUntil>g.time)
  assert.equal(c.label,'Splendor')
  assert.equal(c.until,c.at+4)
  assert.ok(!g.moonReports&&!g.teamMessages&&!g.focusCall)
  assert.ok(reportCast(g,c))
  assert.equal(g.moonReports.get(e),c.at+75)
  assert.equal(g.teamMessages.at(-1).image,items[indexOf(1239)].icon)
  assert.equal(focusBonus(g,a,e),0)
  g.time=e.moonUntil
  assert.equal(focusBonus(g,a,e),4)
  assert.equal(itemTimer(g,e,items[indexOf(1239)]),'~74')
  g.time=c.at+75
  assert.equal(itemTimer(g,e,items[indexOf(1239)]),'')
})

test('a report keeps the visible item and original start time across upgrades, selling and re-equipping',()=>{
  const {g,e}=setup(1239)
  assert.ok(useActive(g,e))
  const c=recentCast(g)
  assert.ok(purchase(e,indexOf(1242)))
  assert.deepEqual(e.bag,[indexOf(1242)])
  g.time+=2.25
  e.hiddenUntil=g.time+5
  assert.ok(reportCast(g,c))
  assert.match(g.scoreMessage.text,/used Splendor$/)
  assert.equal(itemEstimate(g,e,1242),73)
  assert.match(signalBoard(g),/Clear .* Moon Goddess estimate/)
  assert.ok(sell(e,0))
  assert.doesNotMatch(signalBoard(g),/Moon Goddess/)
  assert.ok(!scoreSignal(g,e,'moon'))
  assert.ok(purchase(e,indexOf(1239)))
  assert.equal(itemEstimate(g,e,1239),73)
  assert.ok(scoreSignal(g,e,'moon'))
  assert.equal(itemEstimate(g,e,1239),0)
})

test('a lethal hit triggers a distinct Destiny report without changing existing item or spell estimates',()=>{
  const {g,p,e}=setup(1127,1242)
  assert.ok(useActive(g,e))
  assert.ok(reportCast(g,recentCast(g)))
  assert.ok(scoreSignal(g,e,'spell'))
  g.time+=2
  g.hurt(p,e,100,false,true)
  assert.equal(recentCast(g),undefined)
  g.hurt(p,e,1e6,false,true)
  assert.equal(e.hp,1)
  const c=recentCast(g)
  assert.equal(c.label,'Destiny')
  assert.ok(reportCast(g,c))
  assert.equal(g.teamMessages.at(-1).image,items[indexOf(1127)].icon)
  assert.equal(itemEstimate(g,e,1127),120)
  assert.equal(itemEstimate(g,e,1242),73)
  assert.ok(scoreSignal(g,e,'moon'))
  assert.equal(g.focusCall.source,'curtain')
  assert.equal(itemEstimate(g,e,1127),120)
  assert.equal(itemEstimate(g,e,1242),0)
  assert.ok(g.spellReports.has(e))
  assert.ok(!reportCast(g,c))
})

test('a visible Mana Shield offers a report only after the hit and times it from activation',()=>{
  const {g,p,e}=setup(1227)
  const item=items[indexOf(1227)]
  e.hp=.3*e.max+10
  g.hurt(p,e,10,false,true)
  assert.equal(recentCast(g),undefined)
  g.hurt(p,e,1,false,true)
  assert.ok(e.manaShield>0)
  const c=recentCast(g)
  assert.equal(c.label,'Ardent Dominion')
  assert.equal(c.icon,1227)
  assert.equal(itemTimer(g,e,item),'')
  assert.ok(!g.focusCall&&!g.teamMessages)
  g.time+=2.5
  e.hiddenUntil=g.time+5
  assert.ok(reportCast(g,c))
  assert.equal(g.teamMessages.at(-1).image,item.icon)
  assert.match(g.scoreMessage.text,/used Ardent Dominion$/)
  assert.equal(itemTimer(g,e,item),'~88')
  assert.match(signalBoard(g),/Clear .* Ardent Dominion estimate/)
  g.time=c.at+90
  assert.equal(itemTimer(g,e,item),'')
})

test('a hidden, distant or fatal hit never suggests Mana Shield',()=>{
  for(const mode of ['distant','hidden','fatal']){
    const {g,p,e}=setup(1227)
    e.hp=100
    if(mode==='distant')e.x=p.x+15
    if(mode==='hidden')e.hiddenUntil=g.time+2
    g.hurt(p,e,mode==='fatal'?100:1,false,true)
    assert.equal(!!e.manaShield,mode!=='fatal')
    assert.equal(g.seenCasts,undefined)
  }
})

test('when Destiny and Ardent Dominion trigger together, offer the life save first',()=>{
  const {g,p,e}=setup(1227,1127)
  g.hurt(p,e,1e6,false,true)
  assert.equal(e.hp,1)
  assert.ok(e.manaShield>0)
  assert.equal(recentCast(g).icon,1127)
  assert.ok(reportCast(g,recentCast(g)))
  g.time++
  assert.equal(recentCast(g).icon,1227)
  assert.ok(reportCast(g,recentCast(g)))
  assert.equal(itemEstimate(g,e,1227),89)
  assert.equal(itemEstimate(g,e,1127),119)
  assert.ok(scoreSignal(g,e,'manaShield'))
  assert.equal(itemEstimate(g,e,1227),0)
  assert.equal(itemEstimate(g,e,1127),119)
})

test('a failed, hidden or distant activation never offers a defensive report',()=>{
  for(const mode of ['stun','distant','hidden','practice','replay','observer']){
    const {g,p,e}=setup(1239,1127)
    if(mode==='stun')e.stun=g.time+1
    if(mode==='distant')e.x=p.x+14.1
    if(mode==='hidden')e.hiddenUntil=g.time+1
    if(mode==='practice')g.practice={}
    if(mode==='replay')g.replay=true
    if(mode==='observer')p.hp=0
    assert.equal(useActive(g,e),mode!=='stun')
    assert.equal(g.seenCasts,undefined,mode)
    if(mode==='hidden'||mode==='distant'){
      g.time+=2
      e.hiddenUntil=mode==='hidden'?g.time+5:0
      g.hurt(p,e,1e6,false,true)
      assert.equal(e.hp,1)
      assert.equal(g.seenCasts,undefined,mode)
    }
  }
})

test('manual gear reports and live scores rely only on the public build and the reported time',()=>{
  const {g,a,e}=setup(1127,1242,1227)
  for(const key of ['manaShieldReady','manaShield','manaShieldUntil','moonReady','curtainReady','moonUntil','invulnerable','magicItems','weapons'])
    Object.defineProperty(e,key,{get(){throw Error('read private field '+key)}})
  assert.equal(itemTimer(g,e,items[indexOf(1242)]),'')
  assert.ok(!scoreSignal(g,a,'moon'))
  assert.match(signalBoard(g),/Report .* used Moon Goddess/)
  assert.ok(scoreSignal(g,e,'moon'))
  assert.ok(scoreSignal(g,e,'curtain'))
  assert.ok(scoreSignal(g,e,'manaShield'))
  g.time+=4.5
  assert.equal(itemTimer(g,e,items[indexOf(1227)]),'~86')
  assert.match(signalBoard(g),/~116/)
  assert.equal(itemTimer(g,e,items[indexOf(1242)]),'~71')
  assert.equal(itemEstimate(g,e,1111),0)
  g.winner=1
  assert.equal(itemTimer(g,e,items[indexOf(1242)]),'')
  assert.ok(!scoreSignal(g,e,'moon'))
})

test('every equipped active reports the correct cooldown and artwork without spending it',()=>{
  for(const [id,skill] of Object.entries(actives)){
    const {g,p}=setup()
    assert.ok(!skillReport(g,'n'))
    const i=indexOf(+id)
    assert.ok(purchase(p,i))
    const report=skillReport(g,'n')
    assert.equal(report.state,'Ready')
    assert.equal(report.name,skill.name)
    assert.equal(report.image,items[i].icon)
    assert.ok(existsSync('web/'+report.image))
    p[skill.ready]=g.time+5.1
    assert.ok(shareSkill(g,'n'))
    assert.equal(g.scoreMessage.text,p.hero.name+' · '+skill.name+' · 6s')
    assert.equal(p[skill.ready],g.time+5.1)
  }
})

test('roaming reports respect team cooldowns, ownership and a depleted Starburst charge',()=>{
  const {g,p}=setup()
  assert.ok(!skillReport(g,'y'))
  assert.ok(purchase(p,indexOf(1747)))
  assert.equal(skillReport(g,'y').state,'Ready ×2')
  p.stars=1
  assert.equal(skillReport(g,'y').state,'Ready ×1')
  g.roaming[p.team].ready=g.time+3
  assert.equal(skillReport(g,'y').state,'3s')
  p.stars=0
  p.nextStar=g.time+22.2
  assert.ok(shareSkill(g,'y'))
  assert.match(g.scoreMessage.text,/Starburst · 23s/)
  assert.equal(p.stars,0)
  sell(p,0)
  assert.ok(!skillReport(g,'y'))
})

test('the upgraded Moonguard is the only report action when both editions occupy slots',()=>{
  const {g,e}=setup(1242,1239)
  assert.equal(signalBoard(g).match(/data-ping="moon"/g).length,1)
  assert.ok(useActive(g,e))
  const c=recentCast(g)
  assert.equal(c.icon,1242)
  assert.ok(reportCast(g,c))
  assert.equal(itemEstimate(g,e,1239),75)
  assert.equal(itemEstimate(g,e,1242),75)
})
