import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleJudgment} from '../tools/shot-origins.mjs'
import {judgmentOrigins} from '../web/assets/shot-origins.js'
import {judgmentPoint,judgmentRelease,judgmentDelay} from '../web/devara.js'
import {previewClips,heroes} from '../web/heroes.js'
import {frameMotion} from '../web/frame-motion.js'
import {Match} from '../web/game.js'
import {evadeSpell} from '../web/bot-combat.js'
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
    g.tick(.07)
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
    seek(.5,0)
    assert.ok(game.judgments[0].detonate)
    seek(judgmentRelease,0)
    const rewind=judgmentPoint(game.judgments[0],1.79)
    for(const key of ['x','y','height'])close(rewind[key],hand[key])
    seek(.07,0)
    assert.ok(!game.judgments.length)
  }
})

test('a projected orb can stop at a visible minion without triggering damage or leaking vision',()=>{
  const {g}=duel(),hidden=new Set(),view=frameMotion(g,hidden)
  const minion=g.add(1,'minion',{x:43.5,y:48},1000,0,0)
  g.tick(.09)
  view.capture()
  g.tick(.03)
  function project(){
    view.prepare(.026)
    view.project(()=>true)
    return view.flight.judgments[0]
  }
  close(project().x,43.5)
  hidden.add(minion)
  close(project().x,43.65)
  close(g.judgments[0].x,43)
  assert.equal(g.warnings.length,0)
  g.tick(.03)
  const orb=g.judgments[0]
  assert.equal(orb.x,43.5)
  assert.deepEqual(judgmentPoint(orb,1.79),{x:43.5,y:48,height:1.79})
  assert.equal(minion.hp,1000)
  assert.equal(g.warnings[0].at,orb.detonate)
})

test('the windup buffers a dash and an interrupted throw leaves no warning or recording',()=>{
  const {g,u}=duel()
  assert.ok(requestSkill(g,0,east))
  assert.ok(g.input.bufferedSkill)
  g.tick(judgmentRelease)
  assert.ok(!g.input.bufferedSkill&&u.lightningDash)
  for(const reason of ['stun','silence','moonUntil','life']){
    const {g,u}=duel()
    beginRecording(g)
    g.tick(.08)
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
  g.add(1,'minion',{x:47.5,y:48},1000,0,0)
  g.tick(.31)
  const w=g.warnings[0]
  assert.equal(w.at,g.time+judgmentDelay)
  assert.ok(!evadeSpell(g,e,1/30))
  g.tick(.16)
  assert.ok(evadeSpell(g,e,1/30))
  assert.ok(e.x>51)
  e.x=w.x
  assert.ok(!evadeSpell(g,e,1/30))
  g.tick(.2)
  assert.ok(!g.warnings.length)
})

test('death or a practice swap removes only the cancelled blast warning',()=>{
  for(const practice of [false,true]){
    const {g,u,e}=duel(false,practice)
    g.tick(.5)
    assert.equal(g.warnings.length,1)
    const other=g.warn(e,e,3,5)
    if(practice)assert.ok(changePracticeHero(g,heroes[0],'sprint'))
    else g.hurt(e,u,9000)
    g.tick(.03)
    assert.deepEqual(g.warnings,[other])
    assert.equal(g.judgments.length,0)
  }
})
