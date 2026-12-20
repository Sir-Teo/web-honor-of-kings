import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {commonSkills} from '../web/common.js'
import {skillReport,shareSkill} from '../web/skill-report.js'

const match=id=>new Match(heroes.find(h=>h.id===id))
test('all heroes, common skills, Recovery and Shadow share the real ability icons',()=>{
  for(const h of heroes){
    const g=match(h.id)
    const check=(k,name)=>{
      const report=skillReport(g,k)
      assert.equal(report.name,name)
      assert.ok(existsSync('web/'+report.image),report.image)
    }
    for(const [i,key] of [...'qer'].entries())check(key,h.skills[i][0])
    check('h','Recovery')
    if(h.id===153)check('t','Shadow')
    else assert.equal(skillReport(g,'t'),undefined)
    for(const [key,spell] of Object.entries(commonSkills)){
      g.player.common=key
      check('g',spell.name)
    }
  }
})

test('live skill state handles rank, mana, fractional cooldowns, recasts and channels',()=>{
  const g=match(142),u=g.player
  g.time=10
  u.ranks=[1,1,0]
  u.mana=0
  assert.equal(skillReport(g,'r').state,'Locked')
  assert.equal(skillReport(g,'e').state,'Low MP')
  u.cd[1]=10.01
  assert.equal(skillReport(g,'e').state,'1s')
  u.ranks[2]=1
  u.cd[2]=22.1
  u.beam=11
  assert.equal(skillReport(g,'r').state,'Active')
  g.time=11
  assert.equal(skillReport(g,'r').state,'12s')
  Object.assign(u,{common:'teleport',teleport:{},commonReady:86,recoveryReady:22})
  assert.equal(skillReport(g,'g').state,'Channeling')
  u.teleport=null
  assert.equal(skillReport(g,'g').state,'75s')
  assert.equal(skillReport(g,'h').state,'11s')
  Object.assign(u,{common:'smite',jungle:true})
  assert.equal(skillReport(g,'g').name,'Smite Aura')
})

test('reporting leaves attacks and orders unchanged and shares only once per second',()=>{
  const g=match(153)
  const call=g.call={ready:20},goal=g.input.order={goal:{x:55,y:50}}
  g.time=15
  g.player.shadowReady=26.1
  assert.ok(shareSkill(g,'t'))
  assert.equal(g.scoreMessage.text,'Gao Changgong · Shadow · 12s')
  assert.equal(g.scoreMessage.until,18)
  assert.equal(g.player.shadowReady,26.1)
  const previous=g.scoreMessage
  g.time=15.99
  assert.equal(shareSkill(g,'g'),false)
  assert.equal(g.scoreMessage,previous)
  g.time=16
  assert.ok(shareSkill(g,'g'))
  assert.equal(g.call,call)
  assert.equal(g.input.order,goal)
  assert.equal(g.player.busy,0)
})

test('ignore invalid controls and reports outside a live 5v5 match',()=>{
  const g=match(166)
  for(const key of ['',null,undefined,'t','enter','qe','f'])assert.equal(shareSkill(g,key),false)
  g.practice=true
  assert.equal(shareSkill(g,'h'),false)
  g.practice=false
  g.player.hp=0
  assert.equal(shareSkill(g,'h'),false)
  g.player.hp=10
  g.winner=0
  assert.equal(shareSkill(g,'h'),false)
})

test('the score report uses live team wealth including purchased equipment',()=>{
  const g=match(166)
  assert.equal(skillReport(g,'tab').state,'Even')
  const enemy=g.heroes[5]
  g.player.gold+=3456
  assert.equal(skillReport(g,'tab').state,'Ahead by 3,456')
  enemy.gold+=3456
  enemy.bag.push(0)
  assert.match(skillReport(g,'tab').state,/Behind by [1-9]/)
  g.player=enemy
  assert.match(skillReport(g,'tab').state,/Ahead by [1-9]/)
})
