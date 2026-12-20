import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {indexOf,items,purchase,preorder,quickStatus} from '../web/equipment.js'
import {gearReport,nextGearReport} from '../web/gear-report.js'
import {shareSkill} from '../web/skill-report.js'
import {shareStatus} from '../web/team-messages.js'

function match(){
  const g=new Match(heroes[0])
  g.settings.builds={[g.player.hero.id]:[1121,1111,1212,1212,1212,1212]}
  g.player.gold=5000
  return g
}

test('report the current build target after component credit, including fractional gold',()=>{
  const g=match(),p=g.player,i=indexOf(1111)
  assert.ok(purchase(p,i))
  p.gold=200.9
  assert.equal(gearReport(g,i,true).state,'Equipped')
  assert.equal(gearReport(g,i).state,'Need 50 gold')
  assert.equal(gearReport(g,indexOf(1121),true),undefined)
  assert.equal(nextGearReport(g).text,'Storm Sword · Need 400 gold')
  assert.ok(preorder(p,1124))
  assert.ok(shareSkill(g,'b'))
  assert.deepEqual(g.teamMessages,[{at:0,sender:'You',image:items[indexOf(1124)].icon,text:'Meteor · Need 310 gold'}])
  p.gold=510
  assert.equal(nextGearReport(g).state,'Can buy now')
  assert.equal(shareSkill(g,'b'),false)
  assert.equal(shareSkill(g,'h'),false)
  g.time++
  assert.ok(purchase(p,indexOf(1124)))
  assert.equal(nextGearReport(g).text,'Storm Sword · Need 850 gold')
  assert.equal(g.teamMessages.length,1)
  assert.equal(g.teamMessages[0].text,'Meteor · Need 310 gold')
  assert.ok(shareStatus(g,gearReport(g,indexOf(1124),true)))
  assert.equal(g.scoreMessage.text,'Meteor · Equipped')
})

test('respect blocked slots, completed builds, exchange timers, practice and unavailable items',()=>{
  const g=match(),p=g.player
  p.common='flash'
  assert.equal(gearReport(g,indexOf(1511)),undefined)
  assert.equal(gearReport(g,indexOf(1349)),undefined)
  assert.ok(purchase(p,indexOf(1422)))
  assert.equal(gearReport(g,indexOf(1421)).state,'Switch in 300s')
  p.roamClock=p.bootReady
  assert.equal(gearReport(g,indexOf(1421)).state,'Free switch ready')
  for(let n=0;n<5;n++)assert.ok(purchase(p,indexOf(1212)))
  assert.equal(nextGearReport(g).text,'Storm Sword · Inventory full')
  const done=p.bag.map(i=>items[i].id)
  g.settings.builds[p.hero.id]=done
  assert.equal(quickStatus(p,done).target,null)
  assert.equal(nextGearReport(g),undefined)
  const report=gearReport(g,p.bag[0],true)
  g.practice=true
  assert.equal(shareStatus(g,report),false)
  assert.equal(gearReport(g,p.bag[0],true),undefined)
  g.practice=false
  g.winner=0
  assert.equal(shareStatus(g,report),false)
  assert.equal(gearReport(g,p.bag[0],true),undefined)
})
