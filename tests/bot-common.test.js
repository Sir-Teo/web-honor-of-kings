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

test('combat spells wait for a visible enemy and apply their actual effects',()=>{
  for(const [spell,check] of [
    ['execute',(u,e)=>!e.hp],
    ['stun',(u,e)=>e.stun>90],
    ['intimidate',(u,e)=>e.weakenedUntil>90],
    ['frenzy',u=>u.rageUntil>90],
    ['sprint',u=>u.sprintUntil>90]
  ]){
    const {u,enemy,act}=fight(spell)
    Object.assign(enemy,{hp:100,hiddenUntil:100,revealed:0})
    Object.assign(u,{hp:u.max*.5,slow:95})
    act()
    assert.equal(u.commonReady,0,spell)
    enemy.revealed=100
    act()
    assert.ok(u.commonReady>90&&check(u,enemy),spell)
  }
})

test('Execute waits until damage can overcome shielding',()=>{
  const {u,enemy,act}=fight('execute')
  Object.assign(enemy,{hp:100,shield:2000,shieldUntil:95})
  act()
  assert.equal(u.commonReady,0)
  enemy.shield=0
  act()
  assert.equal(enemy.hp,0)
  assert.equal(u.commonReady,96)
})

test('Purify bots can respond during stun without cleansing instantly',()=>{
  const {g,u}=fight('cleanse')
  u.stun=g.time+2
  g.tick(.05)
  assert.ok(u.stun>g.time)
  for(let i=0;i<5;i++)g.tick(.05)
  assert.equal(u.stun,0)
  assert.ok(u.indomitable>g.time&&u.commonReady>g.time)
})

test('Disrupt bots save their cast for an active siege on the closest tower',()=>{
  for(const team of [0,1]){
    const {g,u,enemy,act}=fight('disrupt')
    const d=g.defenses.find(d=>d.team===team&&d.tier===3&&d.lane===1)
    Object.assign(u,{x:d.x+1,y:d.y})
    Object.assign(enemy,{x:d.x-2,y:d.y})
    act()
    assert.equal(u.commonReady,0)
    d.focus=team?u:enemy
    act()
    assert.ok((team?d.stun:d.fortifiedUntil)>g.time)
  }
})
