import test from 'node:test'
import assert from 'node:assert/strict'
import {utilityHud} from '../web/combat-hud.js'
import {smitePreview} from '../web/common.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {smiteWindow} from '../web/hunt-forecast.js'

function button(){
  const flags=new Set()
  return {firstChild:{},dataset:{},style:{setProperty(){},removeProperty(){}},setAttribute(){},
    classList:{toggle:(name,on)=>on?flags.add(name):flags.delete(name)},flags}
}

test('holding Smite shows damage only while the field has a visible target',()=>{
  const g=new Match(heroes.find(h=>h.id===167)),p=g.player,b=g.bosses[0]
  g.time=260
  Object.assign(p,b.spawn,{x:b.spawn.x+4,common:'smite',primalUntil:300})
  const commonButton=button()
  const update=utilityHud(g,{commonButton,moon:button(),roam:button(),recovery:button(),recall:button()},
    ()=>{},{start(){},stop(){}},()=>{})
  function draw(held=true){
    const hit=!held?undefined:g.input.cancel||g.input.castError?null:smitePreview(g,p)
    if(hit)hit.window=smiteWindow(g,hit)
    update(false,{},hit,0)
    return [String(commonButton.firstChild.textContent),commonButton.dataset.damage,
      commonButton.dataset.smiteHint,commonButton.flags.has('empowered')]
  }
  const missing=['—',undefined,'No target marked',false]
  const lethal=['600','600 damage · Lethal','Smite now',true]
  assert.deepEqual(draw(false),['1500','1500 damage',undefined,false])
  assert.deepEqual(draw(),missing)
  Object.assign(b,b.spawn,{hp:600,invulnerable:0})
  assert.deepEqual(draw(),lethal)
  for(const [key,value] of [['returning',true],['invulnerable',300],['x',p.x-8],['hp',0]]){
    const previous=b[key]
    b[key]=value
    assert.deepEqual(draw(),missing,key)
    b[key]=previous
    assert.deepEqual(draw(),lethal)
  }
  // A cancelled drag or invalid portrait must not fall back to the boss.
  g.input.cancel=true
  assert.deepEqual(draw(),['—',undefined,undefined,false])
  g.input.cancel=false
  g.input.castError='Out of range'
  assert.deepEqual(draw(),['—',undefined,'Out of range',false])
  g.input.castError=null
  assert.deepEqual(draw(),lethal)
  g.concealed=()=>true
  assert.deepEqual(draw(),missing)
  p.stun=265
  assert.deepEqual(draw(),['—',undefined,undefined,false])
  p.commonReady=270
  assert.deepEqual(draw(),['10',undefined,undefined,false])
})

test('the button describes a change of recipient even with identical damage, time and forecast',()=>{
  const g=new Match(heroes.find(h=>h.id===167)),p=g.player
  const [azure,crimson]=g.camps,b=g.bosses[0]
  Object.assign(p,{x:50,y:50,common:'smite'})
  g.time=260
  const commonButton=button(),descriptions=[]
  const update=utilityHud(g,{commonButton,moon:button(),roam:button(),recovery:button(),recall:button()},
    b=>{if(b===commonButton)descriptions.push({...b.dataset})},{start(){},stop(){}},()=>{})
  function mark(v){
    Object.assign(v,{x:52,y:50,hp:700,invulnerable:0})
    const preview=smitePreview(g,p,{smiteUnit:v})
    preview.window=smiteWindow(g,preview)
    update(false,{},preview,0)
    return commonButton.dataset.smiteTarget
  }
  assert.equal(mark(azure),'Azure Golem')
  const before=descriptions.length
  assert.equal(mark(crimson),'Crimson Golem')
  assert.equal(descriptions.length,before+1)
  assert.equal(descriptions.at(-1).smiteHint,'Smite now')
  mark(crimson)
  assert.equal(descriptions.length,before+1)
  assert.ok(g.lockTarget(crimson,'objective'))
  assert.equal(mark(crimson),'Locked · Crimson Golem')
  const lock=g.input.lock
  crimson.life++
  assert.equal(mark(crimson),'Crimson Golem')
  assert.equal(g.input.lock,lock)
  assert.equal(mark(b),'Overlord')
  b.dark=true
  assert.equal(mark(b),'Shadow Overlord')
  assert.equal(mark(g.falcon),'Fire Falcon')
  assert.equal(mark(g.sprite),'Teleportation Sprite')
  const minion=g.add(1,'minion',{x:52,y:50},800,0,1)
  minion.siege=true
  assert.equal(mark(minion),'Siege minion')
  assert.equal(commonButton.dataset.smiteHint,undefined)
  update(false,{},null,0)
  assert.equal(commonButton.dataset.smiteTarget,undefined)
  assert.equal(commonButton.dataset.smiteHint,'No target marked')
})
