import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {assigned} from '../web/lanes.js'
import {firstCamp} from '../web/jungle.js'
import {nearbyCampHint} from '../web/camp-timing.js'
import {restoreSettings} from '../web/settings.js'

function setup(time=18){
  const g=new Match(assigned(heroes[0],'Jungle'),restoreSettings({})),p=g.player
  const c=firstCamp(g,p),hidden=new Set(),sight={sees:()=>true}
  Object.assign(p,c.spawn)
  g.time=time
  if(time>=30)g.golem(c,0)
  const hint=(desktop=false)=>nearbyCampHint(g,sight,hidden,desktop)
  return {g,p,c,hidden,sight,hint}
}

test('nearby camp clock shows one visible spawn and rounds the last tick up',()=>{
  const {g,p,c,sight,hint}=setup(9)
  assert.equal(hint(),undefined)
  g.time=10
  assert.deepEqual(hint(),{point:c.spawn,text:'Azure Golem · 20s',fraction:1,color:'#9effed'})
  g.time=26.99
  assert.equal(hint().text,'Azure Golem · 4s')
  g.time=27
  assert.equal(hint().text,'Azure Golem · 3.0s')
  g.time=899/30
  assert.equal(hint().text,'Azure Golem · 0.1s')
  sight.sees=()=>false
  assert.equal(hint(),undefined)
  const lizard=g.camps.find(m=>m.buff==='lizard')
  sight.sees=()=>true
  p.x=(c.spawn.x+lizard.spawn.x)/2
  p.y=(c.spawn.y+lizard.spawn.y)/2
  p.x+=Math.sign(lizard.spawn.x-c.spawn.x)*.05
  assert.equal(hint().text,'Lizard · 0.1s')
  sight.sees=point=>point!==lizard.spawn
  assert.equal(hint().point,c.spawn)
  Object.assign(p,p.spawn)
  assert.equal(hint(),undefined)
})

test('only a witnessed final clear unlocks the nearby pack or golem timer',()=>{
  const {g,p,c,hint}=setup(100)
  const [head,cub]=g.camps.find(m=>m.buff==='cheetah').wild.pack
  Object.assign(p,head.spawn)
  Object.assign(head,{deadUntil:Infinity,defeat:{visible:true}})
  cub.deadUntil=110
  assert.equal(hint(),undefined)
  head.deadUntil=110
  assert.equal(hint(),undefined)
  head.wild.observedClear=true
  assert.equal(hint().text,'Cheetah · 10s')
  Object.assign(p,c.spawn)
  Object.assign(c,{hp:0,deadUntil:108,defeat:{visible:false}})
  assert.equal(hint(),undefined)
  c.defeat.visible=true
  assert.equal(hint().text,'Azure Golem · 8s')
  g.time=108
  g.golem(c,0)
  assert.equal(hint(),undefined)
})

test('hints clear when fighting, aiming, looking away, recalling, or watching',()=>{
  for(const time of [18,30]){
    const {g,p,hint}=setup(time)
    for(const [obj,values] of [[g,{botPlayer:true,practice:true,replay:true,winner:0}],
      [p,{hp:0,recall:31,lastFight:time-1,teleport:{},moonUntil:32}],
      [g.settings,{lastHitHints:false}],
      [g.input,{attack:true,aiming:true,precision:{},preview:{},bufferedSkill:{},movePreview:{},camera:{}}]]){
      for(const [key,value] of Object.entries(values)){
        const old=obj[key]
        obj[key]=value
        assert.equal(hint(),undefined,key)
        obj[key]=old
        assert.ok(hint(),key)
      }
    }
  }
})

test('the short opening prompt requires an idle jungler and a valid first attack',()=>{
  const {p,g,c,hidden,hint}=setup(30)
  assert.equal(hint(true).text,'Hold Space')
  assert.equal(hint().text,'Hold Attack')
  g.settings.preciseAttack='fan'
  assert.equal(hint().text,'Tap Attack')
  assert.ok(!g.input.order&&!g.input.attack&&!g.input.lock&&!c.aggro)
  hidden.add(c)
  assert.equal(hint(),undefined)
  hidden.clear()
  for(const [obj,values] of [[p,{stun:31,next:31,busy:31,moving:true}],
    [g.input,{order:{},bufferedAttack:{},lock:{target:c,life:0},autoTarget:{}}],
    [c,{aggro:p,returning:true,life:2,hp:c.max-1,side:1}]]){
    for(const [key,value] of Object.entries(values)){
      const old=obj[key]
      obj[key]=value
      assert.equal(hint(),undefined,key)
      assert.equal(obj[key],value,key)
      obj[key]=old
    }
  }
  const hero=p.hero
  p.hero=assigned(hero,'Mid Lane')
  assert.equal(hint(),undefined)
  p.hero=hero
  const enemy=g.heroes.find(h=>h.team!==p.team)
  Object.assign(enemy,c.spawn)
  g.input.hover=enemy
  assert.equal(hint(),undefined)
  g.input.hover=null
  Object.assign(enemy,enemy.spawn)
  p.x=c.spawn.x+p.range+.1
  assert.equal(hint(),undefined)
  Object.assign(p,c.spawn)
  assert.equal(hint().point,c)
  g.time=36
  assert.equal(hint(),undefined)
})
