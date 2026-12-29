import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {allyAssignment} from '../web/allies.js'
import {defenseReply,sendSignal,trackCall} from '../web/signals.js'
import {beginPortal,cancelPortal,cancelTeleport,portalTick} from '../web/portal.js'

function scene(lane=1){
  const g=new Match(heroes[0]),u=g.heroes[1]
  g.time=90
  for(const h of g.heroes.slice(1,5))Object.assign(h,{x:80,y:15,common:'flash'})
  const tower=g.defenses.find(d=>d.team===u.team&&d.tier===3&&d.lane===lane)
  Object.assign(u,{x:50,y:50})
  return {g,u,tower}
}

test('a direct defender keeps the named post and walk estimate after the reply fades',()=>{
  const {g,u,tower}=scene()
  assert.ok(sendSignal(g,'objective',tower))
  const trip=allyAssignment(g,u)
  assert.equal(trip.call,g.call)
  assert.equal(trip.status,'Walking ~2s')
  assert.equal(trip.peek,'Mid outer ~2s')
  assert.match(defenseReply(g).text,/~2s/)
  g.time+=3
  trackCall(g)
  assert.equal(defenseReply(g),undefined)
  assert.equal(allyAssignment(g,u).peek,'Mid outer ~2s')
  Object.assign(u,{x:tower.x+2,y:tower.y})
  assert.equal(allyAssignment(g,u).status,'nearby')
  assert.equal(allyAssignment(g,u).peek,'At Mid outer')
  const base=g.bases[u.team]
  Object.assign(u,{x:base.x,y:base.y})
  assert.ok(sendSignal(g,'objective',base))
  assert.equal(allyAssignment(g,u).peek,'At Crystal')
})

test('a lost target, recalled or defeated defender and expired calls retire the peek',()=>{
  for(const cause of ['tower','targetLife','recall','retreat','death','life','expiry','winner']){
    const {g,u,tower}=scene()
    assert.ok(sendSignal(g,'auto',tower))
    assert.ok(allyAssignment(g,u).peek)
    if(cause==='tower')tower.hp=0
    if(cause==='targetLife')tower.life++
    if(cause==='recall')u.recall=g.time+7
    if(cause==='retreat')u.retreat=true
    if(cause==='death')u.hp=0
    if(cause==='life')u.life++
    if(cause==='expiry')g.time=g.call.until
    if(cause==='winner')g.winner=1
    assert.equal(allyAssignment(g,u),undefined,cause)
  }
})

test('automatic defense and ordinary Assemble keep their normal portraits',()=>{
  const {g,u,tower}=scene()
  const order={type:'gather',objective:tower,label:'Defend Mid Lane outer tower'}
  g.defenders=new Map([[u,{life:u.life,order}]])
  assert.deepEqual(allyAssignment(g,u),{call:order})
  assert.ok(sendSignal(g,'gather',u))
  assert.deepEqual(allyAssignment(g,u),{call:g.call})
})

for(const mode of ['Portal','Teleport'])test(mode+' changes to nearby on landing and clears on interruption',()=>{
  for(const interrupt of [true,false]){
    const {g,u,tower}=scene(2)
    if(mode==='Portal'){
      Object.assign(u,g.sprite.spawn)
      g.sprite.deadUntil=150
      Object.assign(g.portal,{open:true,owner:u})
    }else{
      Object.assign(u,{common:'teleport',x:8,y:89})
      Object.assign(g.heroes[5],{x:tower.x+1,y:tower.y})
    }
    assert.ok(sendSignal(g,'objective',tower))
    assert.ok(mode==='Portal'?beginPortal(g,u,tower):g.useCommon(u,{destination:tower}))
    trackCall(g)
    const seconds=mode==='Portal'?3:2
    assert.equal(allyAssignment(g,u).status,mode+' ~'+seconds+'s')
    assert.equal(allyAssignment(g,u).peek,mode==='Portal'?'Farm Portal ~3s':'Farm TP ~2s')
    if(interrupt){
      if(mode==='Portal')cancelPortal(g,u)
      else cancelTeleport(u)
      trackCall(g)
      assert.equal(allyAssignment(g,u),undefined)
    }else{
      g.time+=seconds
      portalTick(g)
      trackCall(g)
      assert.equal(allyAssignment(g,u).peek,'At Farm outer')
    }
  }
})
