import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeBars} from '../web/health.js'
import {shadowThreat,shadowWarning} from '../web/shadow-warning.js'
import {warningArt} from '../web/assets/shadow-warning.js'
import {shadowRemaining,shadowRadius,shadowBreakAt} from '../web/gao.js'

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
  for(const [distance,level] of [[10.51,0],[10.5,1],[10,1],[6,2],[3,3],[0,3],[-3,3],[-5,2],[-8,1]]){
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

test('Shadow holds the meter on exit, then refills it proportionally and resumes at the recovered fraction',()=>{
  const {g,p,gao,step}=setup()
  g.shadow(gao)
  step(160)
  assert.equal(shadowThreat(g,p),1)
  assert.ok(!gao.detected)
  assert.equal(shadowRemaining(gao,g.time),3)
  gao.x=57.5
  step(1)
  assert.ok(gao.detected)
  step(59)
  gao.x=58
  step(1)
  assert.equal(shadowThreat(g,p),1)
  assert.ok(!gao.detected)
  const check=n=>assert.ok(Math.abs(shadowRemaining(gao,g.time)-n)<1e-8)
  check(1)
  step(9)
  check(1)
  step(39)
  check(1+39/80)
  gao.x=52
  step(1)
  assert.equal(shadowThreat(g,p),3)
  check(1.5)
  assert.equal(shadowBreakAt(gao),(160+61+9+40+45)/30)
  step(44)
  check(1/30)
  step(1)
  assert.equal(shadowThreat(g,p),0)
  assert.equal(g.lockable(gao),true)
  check(0)
  assert.ok(!gao.shadowSpent&&!gao.shadowRefill&&!gao.detected)
})

test('re-entering during the pause preserves exposure and a full recovery stops at three seconds',()=>{
  const {g,gao,step}=setup()
  gao.x=54
  g.shadow(gao)
  step(45+29)
  gao.x=59
  step(6)
  gao.x=54
  step(1)
  assert.ok(Math.abs(shadowRemaining(gao,g.time)-2)<1e-8)
  assert.equal(gao.shadowRefill,0)
  step(29)
  gao.x=59
  step(1+9+159)
  assert.ok(Math.abs(shadowRemaining(gao,g.time)-(3-1/80))<1e-8)
  step(1)
  assert.equal(shadowRemaining(gao,g.time),3)
  assert.ok(!gao.shadowRefill&&!gao.shadowSpent)
})

test('partial ticks, cancelling and casting again do not carry an old reveal deadline',()=>{
  const {g,gao,step}=setup()
  gao.x=54
  g.shadow(gao)
  step(45)
  g.tick(.012)
  gao.x=58
  g.tick(.007)
  assert.ok(Math.abs(shadowRemaining(gao,g.time)-2.981)<1e-8)
  g.reveal(gao)
  assert.equal(shadowBreakAt(gao),Infinity)
  gao.shadowReady=0
  assert.ok(g.shadow(gao))
  step(45)
  assert.equal(shadowRemaining(gao,g.time),3)
})

test('a moving hidden attacker changes the warning fill inside the same band without exposing a target',()=>{
  const {g,p,gao}=setup()
  gao.hiddenUntil=30
  gao.x=59
  assert.deepEqual(shadowWarning(g,p),{level:1,row:40})
  gao.x=58
  assert.deepEqual(shadowWarning(g,p),{level:1,row:38})
  assert.equal(g.lockable(gao),false)
})

test('the gauge also drains at natural expiry and disappears on defeat',()=>{
  const u={hp:1,hiddenUntil:30,detected:28}
  assert.equal(shadowRemaining(u,29.25),.75)
  assert.equal(shadowRemaining(u,30),0)
  u.hp=0
  assert.equal(shadowRemaining(u,29),0)
})

test('detection starts on the circle boundary and pauses outside it',()=>{
  const {g,p,gao,step}=setup()
  gao.x=p.x+shadowRadius
  g.shadow(gao)
  step(60)
  assert.ok(gao.detected)
  gao.x+=.01
  step(1)
  assert.ok(!gao.detected)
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

test('crowded health bars reserve room for Shadow below Recall and Sling',()=>{
  const u={team:0,hiddenUntil:15,recall:6,dagger:{until:2}}
  for(const width of [48,90,105]){
    const bounds=[]
    placeBars([{u,width,x:110,y:140}],u,1,bounds)
    const end=140+40*Math.max(.32,width/186)+7+4
    assert.ok(bounds[0].bottom>=end)
  }
})
