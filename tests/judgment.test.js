import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleJudgment} from '../tools/shot-origins.mjs'
import {judgmentOrigins} from '../web/assets/shot-origins.js'
import {judgmentPoint,judgmentRelease} from '../web/devara.js'
import {previewClips,heroes} from '../web/heroes.js'
import {frameMotion} from '../web/frame-motion.js'
import {Match} from '../web/game.js'
import {evadeSpell,leadAim,inPosition} from '../web/bot-combat.js'
import {changePracticeHero} from '../web/practice.js'
import {requestSkill} from '../web/skill-buffer.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const east={x:1,y:0},hero=heroes.find(h=>h.id===537)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
function duel(legacy=false,practice=false){
  const g=practice?new Match(hero,{},null,heroes,null,'Standard',null,heroes[0]):new Match(hero)
  const u=g.player,e=g.heroes[practice?1:5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:43,y:48,ranks:[1,1,1],legacyUntil:legacy?10:0})
  Object.assign(e,{x:51,y:48})
  assert.ok(g.cast(u,1,east))
  return {g,u,e}
}

test('Judgment uses the extended hand of each APK rig and follows through in the viewer',()=>{
  assert.deepEqual(sampleJudgment(),judgmentOrigins)
  assert.deepEqual(previewClips(hero,1),['Spell2','Spell2_1'])
  for(const legacy of [false,true]){
    const {g,u}=duel(legacy)
    beginRecording(g)
    g.tick(.002)
    u.x++
    u.face={x:0,y:1}
    captureFrame(g)
    g.tick(judgmentRelease-g.time)
    captureFrame(g)
    const [,,forward,side,height]=judgmentOrigins[+legacy]
    const p=g.judgments[0]
    assert.deepEqual(p.origin,{x:44,y:48})
    const hand=judgmentPoint(p,1.79)
    close(hand.x,44+forward)
    close(hand.y,48-side)
    close(hand.height,height+.08)
    for(let i=0;i<25;i++){g.tick(1/30);captureFrame(g)}
    const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
    seek(.45,0)
    assert.ok(game.judgments[0].detonate)
    seek(judgmentRelease,0)
    const rewind=judgmentPoint(game.judgments[0],1.79)
    for(const key of ['x','y','height'])close(rewind[key],hand[key])
    seek(.002,0)
    assert.ok(!game.judgments.length)
  }
})

test('a projected orb can slow at a visible minion without triggering damage or leaking vision',()=>{
  const {g}=duel(),hidden=new Set(),view=frameMotion(g,hidden)
  const minion=g.add(1,'minion',{x:45.4,y:48},1000,0,0)
  g.tick(.01)
  view.capture()
  g.tick(.03)
  function project(){
    view.prepare(.026)
    view.project(()=>true)
    return view.flight.judgments[0]
  }
  const at=.9/16
  close(project().x,44.4+(.066-at)*2.5)
  assert.equal(project().detonate,.3)
  hidden.add(minion)
  close(project().x,43.5+.066*16)
  assert.ok(!project().detonate)
  close(g.judgments[0].x,43.5+.04*16)
  assert.equal(g.warnings.length,0)
  g.tick(.03)
  const orb=g.judgments[0]
  close(orb.x,44.4+(.07-at)*2.5)
  close(orb.center.x,44.4+(.3-at)*2.5)
  close(g.warnings[0].x,orb.center.x)
  assert.equal(minion.hp,1000)
  assert.equal(g.warnings[0].at,orb.detonate)
})

test('the cast buffers a dash through recovery and an interrupted throw leaves no warning or recording',()=>{
  const {g,u}=duel()
  assert.ok(requestSkill(g,0,east))
  assert.ok(g.input.bufferedSkill)
  g.tick(judgmentRelease)
  assert.ok(g.input.bufferedSkill&&!u.lightningDash)
  g.tick(.499-judgmentRelease)
  assert.ok(g.input.bufferedSkill&&!u.lightningDash)
  g.tick(.001)
  assert.ok(!g.input.bufferedSkill&&u.lightningDash)
  for(const reason of ['stun','silence','moonUntil','life']){
    const {g,u}=duel()
    beginRecording(g)
    g.tick(.002)
    captureFrame(g)
    if(reason==='life')u.life++
    else u[reason]=1
    g.tick(.3)
    captureFrame(g)
    assert.equal(g.judgments.length,0)
    assert.equal(g.warnings.length,0)
    assert.ok(!finishRecording(g).field.spells.some(p=>p.key==='judgments'))
  }
})

test('bots can step out of the visible blast edge after reacting, but cannot outrun the center',()=>{
  const {g,e}=duel()
  g.add(1,'minion',{x:49,y:48},1000,0,0)
  g.tick(.22)
  const w=g.warnings[0]
  assert.equal(w.at,.5)
  e.x=w.x+1.9
  assert.ok(!evadeSpell(g,e,1/30))
  g.tick(.16)
  assert.ok(evadeSpell(g,e,1/30))
  assert.ok(e.x>w.x+1.9)
  e.x=w.x
  assert.ok(!evadeSpell(g,e,1/30))
  g.tick(.2)
  assert.ok(!g.warnings.length)
})

test('death or a practice swap removes only the cancelled blast warning',()=>{
  for(const practice of [false,true]){
    const {g,u,e}=duel(false,practice)
    g.tick(.42)
    assert.equal(g.warnings.length,1)
    const other=g.warn(e,e,3,5)
    if(practice)assert.ok(changePracticeHero(g,heroes[0],'sprint'))
    else g.hurt(e,u,9000)
    g.tick(.03)
    assert.deepEqual(g.warnings,[other])
    assert.equal(g.judgments.length,0)
  }
})

test('the orb grows on schedule and both contact branches agree at 30 Hz, 60 Hz and long steps',()=>{
  for(const [range,trigger,blast] of [
    [2,.03125,.3],       // radius 1
    [4,.104,.3],         // first touched by the radius increase
    [5.7,.2,.3],         // final instant of the early test
    [5.72,.204,.5],      // first instant of the late test
    [6,.21875,.5],
    [8,null,.5]          // no interceptor before the search ends
  ]){
    for(const hz of [30,60,1]){
      const {g,u,e}=duel()
      e.x=u.x+range
      const d=trigger==null?6.9:.5+16*trigger+2.5*(blast-trigger)
      const until=t=>{while(g.time<t-1e-9)g.tick(Math.min(1/hz,t-g.time))}
      until(blast-.001)
      const p=g.judgments[0]
      if(trigger==null)assert.equal(p.contact,null)
      else close(p.contact,1000*trigger)
      close(p.detonate,blast)
      close(p.center.x,u.x+d)
      assert.equal(e.hp,e.max)
      until(blast)
      const effect=g.fx.find(f=>f.judgment)
      close(effect.p.x,u.x+d)
      assert.equal(effect.r,2)
      assert.equal(e.max-e.hp,240)
      assert.equal(g.judgments.length,0)
      assert.equal(g.warnings.length,0)
    }
  }
})

test('only unreleased lightning can be interrupted, and movement resumes after 500 ms',()=>{
  const {g,u,e}=duel()
  g.tick(.01)
  u.stun=.2
  g.input.move={x:-1,y:0}
  g.tick(.48)
  assert.equal(u.x,43)
  assert.ok(g.judgments[0].detonate)
  g.tick(.03)
  close(u.x,43-.02*g.walkSpeed(u))
  assert.ok(e.hp<e.max)
})

test('rewinding a slowed projectile restores its future blast center only after contact',()=>{
  const {g,u,e}=duel()
  e.x=u.x+6
  beginRecording(g)
  for(let i=0;i<18;i++){g.tick(1/30);captureFrame(g)}
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const time of [.4,.1,.35,.2]){
    seek(time,0)
    const [p]=game.judgments
    if(time>.22){
      close(p.center.x,43+4+(.5-.21875)*2.5)
      assert.ok(p.x<p.center.x)
      close(p.detonate,.5)
    }else{
      assert.ok(!p.center&&!p.detonate)
    }
  }
})

test('Devara bots lead a visible runner to the corresponding blast time and respect maximum reach',()=>{
  const {g,u,e}=duel()
  for(const [range,delay] of [[4,.3],[6,.5]]){
    Object.assign(e,{x:u.x+range,y:u.y})
    e.observed={x:e.x,y:e.y,dx:0,dy:1,speed:3,at:g.time,life:e.life}
    const aim=leadAim(g,u,e,1,range)
    close(aim.y*aim.distance,3*delay)
  }
  assert.ok(inPosition(u,e,8.9,1))
  assert.ok(!inPosition(u,e,8.91,1))
  e.hiddenUntil=1
  assert.ok(!leadAim(g,u,e,1,6))
})
