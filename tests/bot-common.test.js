import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'

function fight(common){
  const g=new Match(heroes[0])
  g.time=90
  const [ally,u,other,,,enemy]=g.heroes
  Object.assign(u,{common,x:50,y:50,gold:0,lastFight:90})
  Object.assign(enemy,{x:52,y:50,range:4,revealed:100})
  Object.assign(ally,{x:49,y:50,lastFight:90})
  return {g,u,ally,other,enemy,act:()=>g.bot(u,1/30)}
}

test('a healthy bot uses Heal for an endangered nearby ally and earns healing credit',()=>{
  const {u,ally,act}=fight('heal')
  ally.hp=ally.max*.25
  act()
  assert.ok(Math.abs(ally.hp-ally.max*.4)<1e-6)
  assert.ok(Math.abs(u.healing-ally.max*.15)<1e-6)
  assert.equal(ally.healSpeed,92)
  assert.equal(u.commonReady,210)
})

test('a roamer can heal several moderately wounded allies together',()=>{
  const {u,ally,other,act}=fight('heal')
  ally.hp=ally.max*.55
  act()
  assert.equal(u.commonReady,0)
  Object.assign(other,{x:50,y:51,hp:other.max*.6,lastFight:90})
  act()
  assert.equal(other.healSpeed,92)
  assert.equal(ally.healSpeed,92)
})

test('bots save Heal for reachable teammates under pressure',()=>{
  for(const reason of ['range','safe','hidden','recalling','fountain']){
    const {u,ally,enemy,act}=fight('heal')
    ally.hp=ally.max*.25
    if(reason==='range')ally.x=60
    if(reason==='safe')ally.lastFight=80
    if(reason==='hidden')Object.assign(enemy,{revealed:0,hiddenUntil:100})
    if(reason==='recalling')u.recall=94
    if(reason==='fountain')Object.assign(u,{x:10,y:90,hp:u.max*.1})
    act()
    assert.equal(u.commonReady,0,reason)
  }
})

test('a low health bot uses Flash to open distance, then retreats',()=>{
  const {g,u,enemy,act}=fight('flash')
  u.hp=u.max*.2
  const before=dist(u,enemy)
  act()
  assert.ok(dist(u,enemy)>=before+2&&open(u.x,u.y))
  assert.ok(u.retreat)
  assert.equal(u.commonReady,210)
  assert.equal(g.fx.filter(f=>f.kind==='flash').length,2)
  act()
  assert.equal(g.fx.filter(f=>f.kind==='flash').length,2)
})

test('Flash avoids hostile warnings and tower range even while fleeing',()=>{
  const {g,u,enemy,act}=fight('flash')
  u.hp=u.max*.2
  g.warn(enemy,{x:45,y:52},2.5,.7)
  act()
  assert.equal(u.commonReady,210)
  assert.ok(dist(u,g.warnings[0])>2.5)
  assert.ok(g.defenses.every(d=>d.team===u.team||dist(u,d)>d.range))
})

test('a tower target can escape without an enemy hero nearby',()=>{
  const {g,u,enemy,act}=fight('flash')
  const tower=g.defenses.find(d=>d.x===59&&d.y===41)
  Object.assign(u,{x:55,y:46,hp:u.max*.2})
  Object.assign(enemy,{x:90,y:10})
  tower.focus=u
  act()
  assert.equal(u.commonReady,210)
  assert.ok(dist(u,tower)>tower.range)
})

test('bots never blink on a hidden threat, through control or into an unsafe area',()=>{
  for(const reason of ['hidden','silenced','safe','blocked','shielded','recalling']){
    const {g,u,enemy,act}=fight('flash')
    u.hp=u.max*.2
    if(reason==='hidden')Object.assign(enemy,{revealed:0,hiddenUntil:100})
    if(reason==='silenced')u.silence=93
    if(reason==='safe')u.lastFight=80
    if(reason==='blocked')g.warn(enemy,u,6,.7)
    if(reason==='shielded')u.shield=u.max*.2
    if(reason==='recalling')u.recall=95
    act()
    assert.equal(u.commonReady,0,reason)
  }
})
