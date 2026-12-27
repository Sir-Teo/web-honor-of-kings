import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {targetMarker} from '../web/target-rings.js'
import {startDaybreak} from '../web/daybreak.js'

function scene(id=109){
  const g=new Match(heroes.find(h=>h.id===id))
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const p=g.player,[v,a,b]=g.heroes.slice(5,8)
  Object.assign(p,{activeItem:1156,x:20,y:50,baseSpeed:0,bonus:{}})
  for(const [i,e] of [v,a,b].entries())
    Object.assign(e,{x:[25,24,27][i],y:50,hp:10000,max:10000,revealed:5})
  g.input.hover=v
  g.settings.leadAim=false
  startDaybreak(p,g.time)
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,p,v,a,b,step}
}

test('Sunpool ranks visible enemies around the moving primary at contact',()=>{
  const {g,p,v,a,b}=scene()
  v.observed={x:v.x,y:v.y,at:0,life:v.life,dx:1,dy:0,speed:3}
  assert.equal(targetMarker(g).sunpool,a)
  g.settings.leadAim=true
  const marker=targetMarker(g)
  assert.equal(marker.sunpool,b)
  assert.equal(targetMarker(g,null,null,new Set([b])).sunpool,a)
  assert.deepEqual([v.x,a.x,b.x,p.next,g.shots.length],[25,24,27,0,0])
  b.immune=2
  assert.equal(targetMarker(g).sunpool,undefined)
})

test('Sunpool tracks moving minions, keeps spawn order on ties and excludes structures',()=>{
  const {g,v,a,b}=scene(152)
  b.x=v.x+1
  const m=g.add(1,'minion',{x:22,y:50},2000,1,1)
  g.projectileTracks=new WeakMap([[m,{x:m.x,y:m.y,at:0,life:m.life,dx:1,dy:0,speed:6}]])
  assert.equal(targetMarker(g).sunpool,a)
  g.settings.leadAim=true
  assert.equal(targetMarker(g).sunpool,m)
  assert.equal(targetMarker(g,null,null,new Set([m])).sunpool,a)
  g.input.hover=g.defenses.find(e=>e.team===1&&e.hp&&!g.locked(e))
  assert.equal(targetMarker(g)?.sunpool,undefined)
})

test('Sunpool follows an arrow beyond the tap ring and expires on its impact tick',()=>{
  const {g,p,v,a,step}=scene()
  g.attack(p,v)
  const shot=g.shots.find(s=>s.u===p)
  const at=targetMarker(g).sunpoolGuide.at
  assert.ok(at>.4)
  step(12)
  assert.ok(!shot.launch)
  g.input.hover=v
  const before=[shot.x,shot.y,shot.travel,p.weaponRoll.used]
  p.daybreakUntil=at
  assert.equal(targetMarker(g).sunpool,undefined)
  p.daybreakUntil=at+.001
  assert.equal(targetMarker(g).sunpool,a)
  assert.equal(targetMarker(g).sunpoolGuide.at,at)
  assert.deepEqual([shot.x,shot.y,shot.travel,p.weaponRoll.used],before)
  step(Math.round((at-g.time)*30)-1)
  assert.equal(a.hp,a.max)
  step(1)
  assert.ok(a.hp<a.max)
})

test('Wang Zhaojun can spend Sunpool once on a later icicle through physical immunity',()=>{
  const {g,p,v,a,step}=scene(152)
  p.hits=2
  v.invulnerable=.32
  v.immune=1
  g.attack(p,v)
  const ice=g.shots.filter(s=>s.ice)
  assert.equal(ice.length,3)
  const at=targetMarker(g).sunpoolGuide.at
  assert.ok(at>.32&&at<.45)
  step(9)
  assert.equal(a.hp,a.max)
  assert.equal(targetMarker(g).sunpool,a)
  step(Math.round((at-g.time)*30))
  assert.ok(a.hp<a.max)
  const hp=a.hp
  step(5)
  assert.equal(a.hp,hp)
})

test('a canceled launch or spent roll cannot paint another Sunpool hit',()=>{
  const {g,p,v,a}=scene(174)
  p.nextBolt=2
  const fast=targetMarker(g).sunpoolGuide.at
  p.nextBolt=0
  assert.ok(targetMarker(g).sunpoolGuide.at>fast)
  p.nextBolt=2
  g.attack(p,v)
  assert.equal(targetMarker(g).sunpool,a)
  const primary=g.shots.find(s=>s.u===p&&!s.secondary)
  primary.done=true
  assert.equal(targetMarker(g).sunpool,undefined)
  primary.done=false
  p.weaponRoll.used=true
  assert.equal(targetMarker(g).sunpool,undefined)
})
