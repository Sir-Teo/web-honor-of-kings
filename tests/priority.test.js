import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {restoreSettings} from '../web/settings.js'
import {attackControls} from '../web/assets/attack-controls.js'

function fight(id=152){
  const g=new Match(heroes.find(h=>h.id===id),restoreSettings())
  const p=g.player,[far,near]=g.heroes.slice(5)
  Object.assign(p,{x:50,y:50,ranks:[1,1,1],level:4})
  Object.assign(far,{x:55,y:50,hp:500,max:5000,revealed:100})
  Object.assign(near,{x:50,y:54,hp:300,max:1000,revealed:100})
  const minion=g.add(1,'minion',{x:49,y:50},1,25,1)
  return {g,p,far,near,minion}
}

test('the portrait toggle preserves browser defaults and explicit saved values',()=>{
  assert.deepEqual(attackControls.portraits,{title:'Target Lock Display',preset:false})
  assert.equal(restoreSettings().portraits,true)
  for(const portraits of [false,true])assert.equal(restoreSettings({portraits}).portraits,portraits)
})

test('the two APK settings panels agree on the three choices and the selected radio button',()=>{
  const {title,labels,preset}=attackControls.priority
  assert.equal(title,'Basic Attack Target Priority')
  assert.deepEqual(Object.entries(labels),[
    ['weak','Lowest Health Percentage'],['absolute','Lowest Absolute Health'],['near','Nearest Unit']
  ])
  assert.equal(preset,'weak')
  for(const target of [undefined,null,'default','obsolete'])assert.equal(restoreSettings({target}).target,preset)
  for(const target of Object.keys(labels))assert.equal(restoreSettings({target}).target,target)
})

test('basic attacks, attack-move and skill taps agree when the same enemies qualify',()=>{
  const {g,p,far,near,minion}=fight()
  for(const [mode,expected] of [['weak',far],['absolute',near],['near',minion]]){
    g.settings.target=mode
    assert.ok(g.attackTarget()===expected,mode)
    assert.ok(g.attackTarget(g.attackReach(),true)===expected,mode)
    assert.ok(g.attackMoveScan().target===expected,mode)
    assert.ok(g.resolveCast(p,0).target===expected,mode)
  }
  g.input.attackMode='hero'
  assert.ok(g.attackTarget()===near)
  g.settings.target='weak'
  g.input.attackMode='minion'
  assert.ok(g.attackTarget()===minion)
})

test('health ties prefer the closer hero even at full HP and change with movement or vision',()=>{
  const {g,p,far,near,minion}=fight()
  Object.assign(minion,{x:p.x,y:p.y})
  for(const mode of ['weak','absolute']){
    g.settings.target=mode
    for(const hp of [200,1000]){
      Object.assign(far,{hp,max:1000,x:55})
      Object.assign(near,{hp,max:1000})
      const check=v=>{
        assert.ok(g.attackTarget()===v)
        assert.ok(g.resolveCast(p,0).target===v)
      }
      check(near)
      far.x=53
      check(far)
      far.untargetableUntil=1
      check(near)
      near.untargetableUntil=1
      check(minion)
      near.untargetableUntil=far.untargetableUntil=0
    }
  }
  g.settings.target='weak'
  Object.assign(far,{x:55,max:5000,hp:500})
  near.hp=100
  assert.ok(g.attackTarget()===near)
})

test('a precise lock redirects an area cast even with portraits off, but leaves manual placement alone',()=>{
  const {g,p,near,far}=fight()
  g.settings.portraits=false
  assert.ok(g.lockTarget(near))
  const held=g.resolveCast(p,0)
  assert.ok(held.target===near)
  assert.deepEqual([held.v.x,held.v.y,held.range],[0,1,4])
  assert.equal(g.resolveCast(p,0,null,near).error,'Target unavailable')
  const manual=g.resolveCast(p,0,{x:-1,y:0,distance:2})
  assert.deepEqual([manual.v.x,manual.v.y,manual.range],[-1,0,2])
  assert.ok(!manual.target)
  assert.ok(g.cast(p,0))
  g.bot=g.defend=()=>{}
  for(let i=0;i<10;i++)g.tick(1/30)
  assert.deepEqual([g.scouts[0].x,g.scouts[0].y],[50,54])
  assert.ok(near.hp<300)
  assert.equal(far.hp,500)
  near.life++
  assert.ok(g.resolveCast(p,0).target===far)
})

test('manual shots do not scan for an unrelated victim behind the caster',()=>{
  for(const [id,slot] of [[152,0],[169,2],[112,1],[537,1]]){
    const {g,p}=fight(id)
    g.target=g.enemies=()=>assert.fail('unexpected target scan')
    const shot=g.resolveCast(p,slot,{x:0,y:-1,fraction:1})
    assert.ok(!shot.target)
    assert.equal(shot.v.y,-1)
  }
})

test('a hidden lower-health hero cannot win, and a crowd of minions needs no sight checks once a hero wins',()=>{
  const {g,p,far,near,minion}=fight()
  Object.assign(far,{hiddenUntil:3,revealed:0})
  for(let i=0;i<16;i++)g.add(1,'minion',minion,500,30,1)
  const checked=[],visible=g.concealed.bind(g)
  g.concealed=(v,team)=>{checked.push(v);return visible(v,team)}
  assert.ok(g.attackTarget()===near)
  assert.ok(g.resolveCast(p,0).target===near)
  assert.ok(checked.includes(far)&&checked.includes(near))
  assert.equal(checked.filter(v=>v.kind==='minion').length,0)
  g.settings.target='near'
  assert.ok(g.attackTarget()===minion)
})
