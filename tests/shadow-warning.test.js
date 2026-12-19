import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeBars} from '../web/health.js'
import {shadowThreat} from '../web/shadow-warning.js'
import {warningArt} from '../web/assets/shadow-warning.js'

function setup(){
  const g=new Match(heroes[0],{},null,heroes,{},'Standard',{},heroes.find(h=>h.id===153))
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  const [p,gao]=g.heroes
  Object.assign(p,{x:50,y:50})
  Object.assign(gao,{x:59,y:50})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,p,gao,step}
}

test('Shadow warning starts after fade and never enables attack or portrait locks',()=>{
  const {g,p,gao,step}=setup()
  g.defenses=[] // Isolate the radius from the mid tower on the west side.
  assert.ok(g.shadow(gao))
  step(44)
  assert.equal(shadowThreat(g,p),0)
  step(2)
  for(const [distance,level] of [[10.01,0],[10,1],[6,2],[3,3],[0,3],[-3,3],[-5,2],[-8,1]]){
    gao.x=p.x+distance
    assert.equal(shadowThreat(g,p),level)
    assert.equal(shadowThreat(g,gao),0)
    assert.equal(g.concealed(gao,p.team),true)
    assert.equal(g.lockable(gao),false)
    assert.equal(g.portraitVisible(gao),false)
  }
  gao.revealed=g.time+1
  assert.equal(shadowThreat(g,p),0)
  assert.equal(g.concealed(gao,0),false)
  step(31)
  assert.equal(shadowThreat(g,p),1)
  g.reveal(gao)
  assert.equal(shadowThreat(g,p),0)
})

test('the warning reaches beyond the reveal radius and does not extend the reveal timer',()=>{
  const {g,p,gao,step}=setup()
  g.shadow(gao)
  step(160)
  assert.equal(shadowThreat(g,p),1)
  assert.ok(!gao.detected)
  gao.x=54
  step(65)
  assert.equal(shadowThreat(g,p),2)
  assert.ok(gao.detected)
  gao.x=56
  step(40)
  assert.equal(shadowThreat(g,p),2)
  assert.ok(!gao.detected)
  gao.x=52
  step(90)
  assert.equal(shadowThreat(g,p),3)
  step(3)
  assert.equal(shadowThreat(g,p),0)
  assert.equal(g.lockable(gao),true)
})

test('no warning for allies, other stealth effects, defeated heroes or detection by a tower',()=>{
  const {g,p,gao}=setup()
  p.traceUntil=gao.traceUntil=8
  assert.equal(shadowThreat(g,p),0)
  gao.hiddenUntil=10
  assert.equal(shadowThreat(g,{...p,team:gao.team}),0)
  assert.equal(shadowThreat(g,{...p,hp:0}),0)
  assert.equal(shadowThreat(g,p),1)
  gao.hp=0
  assert.equal(shadowThreat(g,p),0)
  gao.hp=500
  const tower=g.defenses.find(d=>d.kind==='tower'&&d.team===p.team)
  Object.assign(gao,{x:tower.x,y:tower.y})
  Object.assign(p,{x:tower.x+2,y:tower.y})
  assert.equal(shadowThreat(g,p),0)
})

test('the three APK layers leave the control badge and health bar unobstructed',()=>{
  assert.deepEqual(warningArt,{flash:.1,base:[0,0,0,100],fill:[255,255,255,255],outline:[255,116,47,160]})
  const player={team:0,stun:3}
  for(const width of [48,90,105]){
    const bounds=[]
    const bar={u:player,width,x:100,y:140,warningSize:Math.max(36,Math.round(width*.53))}
    placeBars([bar],player,1,bounds,'all')
    assert.equal(bounds[0].top,bar.y-30-bar.warningSize)
    assert.equal(bar.warningTop,bar.warningSize+30)
  }
})
