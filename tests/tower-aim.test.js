import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {towerAim} from '../web/assets/tower-aim.js'
import {rangeOpacity,reticleFrame,threatPoses} from '../web/tower-aim.js'
import {defenseWarning} from '../web/structures.js'
import {statusList} from '../web/status-list.js'

test('the warning range uses the five APK alpha keys across the approach distance',()=>{
  const tower={x:0,y:0,range:10}
  const sample=x=>rangeOpacity(tower,{x,y:0})
  assert.equal(towerAim.range.length,5)
  assert.equal(sample(17),0)
  assert.equal(sample(20),0)
  assert.ok(sample(13.5)>.5&&sample(13.5)<.65)
  for(const [t,a] of towerAim.range){
    assert.ok(Math.abs(sample(17-7*t)-Math.max(0,a))<1e-6)
  }
  assert.equal(sample(0),sample(10))
})

test('the ground marker expands on acquisition then stays visible across the pulse loop',()=>{
  const d={focusAt:10}
  assert.equal(reticleFrame(d,10),undefined)
  const burst=reticleFrame(d,10.1)
  assert.ok(burst.acquire&&burst.alpha>.96)
  assert.deepEqual(burst.rgb,[255,0,0])
  assert.ok(Math.abs(burst.width-1.125)<1e-6)
  assert.ok(reticleFrame(d,10.4).width<.75)
  const lock=reticleFrame(d,10.5)
  assert.ok(!lock.acquire&&lock.alpha>.8)
  assert.deepEqual(lock.rgb,[255,255,255])
  for(let t=10.6;t<45;t+=.025){
    const f=reticleFrame(d,t)
    assert.ok(f.alpha>.95&&f.width>.52&&f.width<.8)
  }
  assert.deepEqual(reticleFrame(d,10,true),reticleFrame(d,35,true))
  d.stun=15
  assert.equal(reticleFrame(d,14),undefined)
  assert.deepEqual(reticleFrame(d,15.1),burst)
})

test('an aggressor gets one acquisition per lock, including leaving and re-entering range',()=>{
  const g=new Match(heroes[0]),p=g.player
  const d=g.defenses.find(u=>u.team&&u.tier===3&&u.lane===1)
  const m=g.add(0,'minion',d,2000,0,2)
  const tip=()=>statusList(g).find(e=>e.key==='towerPenalty')?.detail
  Object.assign(p,{x:d.x-2,y:d.y})
  g.time=5
  g.defend(d)
  assert.equal(d.focus,m)
  assert.match(tip(),/minion taking fire/)
  assert.equal(d.focusAt,5)
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:d.x-1,y:d.y})
  g.time=5.1
  g.hurt(p,enemy,100)
  assert.equal(d.focus,p)
  assert.equal(d.focusAt,5.1)
  assert.match(tip(),/Next ×1\.0/)
  g.time=7
  g.defend(d)
  assert.equal(d.focusAt,5.1)
  assert.equal(defenseWarning(d,p,g.time),'locked')
  assert.match(tip(),/Next ×1\.6/)
  d.stun=7.2
  assert.match(tip(),/disabled/)
  p.x=d.x-d.range-2
  g.defend(d)
  assert.equal(d.focusAt,null)
  assert.equal(tip(),undefined)
  g.time=9
  m.hp=0
  p.x=d.x-2
  g.defend(d)
  assert.equal(d.focus,p)
  assert.equal(d.focusAt,9)
})

test('the boss alert plays the complete clip and yields to a new personal warning',()=>{
  const pose=threatPoses(),b={alertAt:5},alert='Battle_EnemyInGrass'
  assert.equal(pose(b,alert,5.1).scale,1)
  assert.equal(pose(b,alert,5+22/60).scale,.31209)
  assert.equal(pose(b,alert,5+22/60,true).scale,1)
  assert.equal(pose(b,'Battle_MonsterIcon',5.38).scale,.07132)
  assert.equal(pose({replayThreat:{start:5}},alert,5+22/60).scale,.31209)
})

test('threat icons follow the BloodHud entrance once and clear immediately on interruption',()=>{
  const pose=threatPoses(),a={life:1},b={}
  const start=pose(a,true,3)
  assert.equal(towerAim.hatred.rows.length,25)
  assert.equal(start.scale,.07132)
  assert.ok(start.dx<0&&start.dy>0)
  assert.equal(pose(a,true,3+1/60).scale,.53567)
  assert.deepEqual(pose(a,true,3+2/60),{dx:0,dy:0,scale:1})
  assert.deepEqual(pose(b,true,4),start)
  assert.equal(pose(a,true,4).scale,1)
  assert.equal(pose(a,false,4),undefined)
  assert.deepEqual(pose(a,true,5),start)
  a.life++
  assert.deepEqual(pose(a,true,7),start)
  assert.equal(pose({},true,7,true).scale,1)
})
