import test from 'node:test'
import assert from 'node:assert/strict'
import {sunSpeed} from '../web/hou-yi.js'
import {sunBox} from '../web/projectiles.js'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {travelReadout} from '../web/travel-hud.js'
import {beginPortal,interruptTravel} from '../web/portal.js'

function arena(){
  const g=new Match(heroes.find(h=>h.id===106)),p=g.player
  g.time=90
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(p,g.sprite.spawn,{shield:1200,shieldUntil:120,common:'teleport'})
  Object.assign(g.portal,{open:true,owner:p})
  g.sprite.deadUntil=150
  const tower=g.defenses.find(d=>d.team===p.team&&d.lane===1&&d.tier===2)
  const enemy=g.defenses.find(d=>d.team!==p.team&&d.kind==='tower')
  Object.assign(enemy,{x:p.x+6,y:p.y,atk:300})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  const cast=(v=tower)=>assert.ok(g.useCommon(p,{destination:v}))
  const enter=()=>assert.ok(beginPortal(g,p,tower))
  return {g,p,tower,enemy,step,cast,enter}
}

test('the last portal tick shows a visible tower impact even through a shield',()=>{
  for(const left of [20,21]){
    const {g,p,tower,enemy,enter,step}=arena()
    enter()
    step(90-left)
    g.attack(enemy,p)
    assert.equal(travelReadout(g).state,left===21?'danger':'active')
    step(left-1)
    const last=travelReadout(g)
    assert.equal(last.text,left===21?'Portal · 0.03s · Hit in 0.03s':'Portal · Mid tower · 0.03s')
    assert.ok(Math.abs(last.progress-89/90)<1e-8)
    step(1)
    if(left===21){
      assert.deepEqual(travelReadout(g),{state:'broken',text:'Portal · Hit'})
      assert.equal(p.shield,900)
      assert.equal(p.hp,p.max)
      assert.equal(g.portal.ready,0)
    }else{
      assert.equal(dist(p,tower),0)
      assert.equal(travelReadout(g),undefined)
    }
  }
})

test('Teleport ignores ordinary shots, warns on lethal fire and releases protection once',()=>{
  const {g,p,enemy,tower,step,cast}=arena()
  cast()
  step(39)
  g.attack(enemy,p)
  assert.equal(travelReadout(g).text,'Teleport · Mid tower · 0.7s')
  const hp=p.hp
  p.hp=100
  p.shield=0
  assert.match(travelReadout(g).text,/Lethal in 0.7s/)
  p.immune=93
  assert.equal(travelReadout(g).state,'active')
  p.immune=0
  p.hp=hp
  step(21)
  assert.equal(p.hp,hp-300)
  assert.equal(p.teleportedAt,92)
  assert.equal(tower.teleportGuards,0)
  assert.equal(travelReadout(g),undefined)
})

test('a visible arrow warns of a direct stun without revealing a shooter in fog',()=>{
  const {g,p,cast}=arena()
  const u=g.heroes[5]
  Object.assign(u,{x:36,y:p.y})
  const x=p.x+sunBox.front+sunSpeed/2
  const arrow={u,x,y:p.y,dx:-1,dy:0,damage:800,travel:15}
  g.sunArrows.push(arrow)
  cast()
  assert.ok(g.concealed(u,p.team))
  const danger='Teleport · 2.0s · Stun in 0.5s'
  assert.equal(travelReadout(g).text,danger)
  for(const key of ['shroud','indomitable','invulnerable']){
    p[key]=91
    assert.equal(travelReadout(g).state,'active')
    p[key]=0
    assert.equal(travelReadout(g).text,danger)
  }
  assert.equal(arrow.x,x)
  arrow.x=u.x
  assert.equal(travelReadout(g).state,'active')
  arrow.x=x
  g.settings.shotWarnings=false
  assert.equal(travelReadout(g).state,'active')
})

test('warning and interruption reasons follow the portal deadline and destination',()=>{
  for(const until of [93,600]){
    const {g,p,step,enter}=arena()
    g.time=until-3
    g.sprite.deadUntil=until===600?630:until
    g.settings.shotWarnings=false
    enter()
    assert.equal(travelReadout(g).text,'Portal · 3.0s · Closes in 3.0s')
    step(90)
    assert.equal(travelReadout(g).text,'Portal · Closed')
    assert.equal(p.teleportedAt,undefined)
  }
  const {g,tower,step,enter,cast}=arena()
  enter()
  tower.hp=0
  step(1)
  assert.equal(travelReadout(g).text,'Portal · Target lost')
  cast()
  assert.equal(travelReadout(g).text,'Teleport · Mid ruins · 2.0s')
  assert.equal(g.travelHint,null)
})

test('a cancellation reports the time left from cast start and never overrides a retry',()=>{
  const {g,p,tower,step,enter,cast}=arena()
  cast(g.defenses.find(d=>d.team===p.team&&d.kind==='base'))
  assert.equal(travelReadout(g).text,'Teleport · Home · 2.0s')
  step(33)
  p.silence=92
  step(1)
  interruptTravel(g,p,'Canceled')
  assert.deepEqual(travelReadout(g),{state:'broken',text:'Teleport · Silenced · 49s left'})
  enter()
  assert.equal(travelReadout(g).state,'active')
  assert.equal(tower.teleportGuards||0,0)
  step(1)
  g.input.move.x=1
  step(1)
  assert.equal(travelReadout(g).text,'Portal · Moved')
  step(45)
  assert.equal(travelReadout(g),undefined)
})

test('travel feedback belongs to the current player, life and active match',()=>{
  const {g,p,enter}=arena()
  enter()
  for(const key of ['botPlayer','replay','winner']){
    const original=g[key]
    g[key]=key==='winner'?0:true
    assert.equal(travelReadout(g),undefined)
    g[key]=original
  }
  interruptTravel(g,p,'Canceled')
  assert.equal(travelReadout(g).text,'Portal · Canceled')
  p.life++
  assert.equal(travelReadout(g),undefined)
  p.life--
  assert.ok(g.toggleRecall(p))
  assert.equal(g.travelHint,null)
  assert.equal(travelReadout(g),undefined)
})

test('an attached Crimson burn follows a hidden caster through physical immunity and interrupts the portal',()=>{
  for(const spell of [false,true]){
    const {g,p,enter,cast,step}=arena()
    const a=g.heroes.find(h=>h.team!==p.team)
    Object.assign(a,{hiddenUntil:120,x:90,y:80,level:10})
    p.immune=95
    p.burn={owner:a,next:g.time+.5,left:2}
    if(spell)cast()
    else enter()
    const timer={...p.burn}
    assert.equal(travelReadout(g).state,spell?'active':'danger')
    if(!spell)assert.match(travelReadout(g).text,/Burn in 0.5s/)
    assert.deepEqual(p.burn,timer)
    g.settings.shotWarnings=false
    assert.equal(travelReadout(g).state,'active')
    g.settings.shotWarnings=true
    step(15)
    assert.equal(p.shield,1102)
    assert.equal(p.burn.left,1)
    if(spell)assert.ok(p.teleport)
    else assert.equal(travelReadout(g).text,'Portal · Hit')
  }
})
