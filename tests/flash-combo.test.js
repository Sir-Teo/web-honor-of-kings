import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {flashLanding,canUseCommon} from '../web/common.js'
import {shape} from '../web/aim.js'
import {mechGuide} from '../web/mech-spin-aim.js'
import {mechTargets} from '../web/liu-shan.js'
import {castAreas} from '../web/ground-aim.js'
import {flashLine,pendingFlashSkill} from '../web/flash-combo.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {wheelControls} from '../web/assets/wheel-controls.js'

const east={x:1,y:0},north={x:0,y:-1},south={x:0,y:1},west={x:-1,y:0}
function setup(id=174,mode='smart'){
  const g=new Match(heroes.find(h=>h.id===id),{flashAim:mode}),u=g.player,e=g.heroes[5]
  Object.assign(u,{x:50,y:50,face:north,common:'flash',ranks:[1,1,1],level:4})
  Object.assign(e,{x:58,y:50,max:20000,hp:20000})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.input.move=south
  return {g,u,e}
}
const skills=[[106,0],[109,0],[112,1],[114,1],[142,0],[142,1],[169,2],[174,0]]
for(const [id,i] of skills)test(heroes.find(h=>h.id===id).name+' skill '+(i+1)+' turns on Flash before contact',()=>{
  const {g,u,e}=setup(id)
  assert.deepEqual(g.flashAim(u),north)
  assert.ok(g.cast(u,i,north))
  assert.equal(pendingFlashSkill(g,u),i)
  const cd=u.cd[i],mana=u.mana
  Object.assign(g.input,{shape:shape(u.hero,3,'flash'),preview:g.flashAim(u)})
  assert.deepEqual(g.input.preview,east)
  if(u.claw){
    const [area]=castAreas(g)
    assert.equal(area.name,'line')
    assert.equal(area.angle,-Math.PI/2)
    assert.equal(area.origin.x,54)
    assert.deepEqual(area.point,{x:56,y:50})
    assert.deepEqual([area.radius,area.depth],[1.5,2.5])
    assert.deepEqual(u.claw.face,north)
  }else{
    const line=flashLine(g)
    assert.deepEqual(line.origin,flashLanding(u,east))
    assert.equal(line.spec,shape(u.hero,i))
    assert.deepEqual(line.v,east)
  }
  assert.ok(g.useCommon(u))
  assert.deepEqual([u.x,u.y,u.mana,u.cd[i],u.commonReady],[54,50,mana,cd,120])
  assert.equal(flashLine(g),undefined)
  for(let j=0;j<40;j++)g.tick(1/30)
  assert.ok(e.hp<e.max)
  assert.equal(pendingFlashSkill(g,u),undefined)
})

test('movement, facing, manual aim and a centered stick work independently of Dash direction',()=>{
  assert.deepEqual(wheelControls.flashDirections,['move','face','smart'])
  const {g,u}=setup(114,'move')
  assert.ok(g.cast(u,1,north))
  u.face=west
  assert.deepEqual(g.flashAim(u),south)
  g.input.move={x:0,y:0}
  assert.deepEqual(g.flashAim(u),north)
  g.input.move=south
  for(const mode of wheelControls.flashDirections){
    g.settings.flashAim=mode
    assert.deepEqual(g.flashAim(u,west),west)
  }
  g.settings.flashAim='face'
  assert.deepEqual(g.flashAim(u),north)
  assert.ok(g.useCommon(u,west))
  assert.deepEqual(u.claw.face,west)
  assert.equal(u.x,46)
})

test('smart Flash honors visible locks, priority and range, ignoring stealth, dead and invulnerable heroes',()=>{
  const {g,u,e}=setup(),other=g.heroes[6]
  Object.assign(other,{x:50,y:54,hp:100})
  assert.ok(g.cast(u,0,north))
  g.settings.target='absolute'
  assert.deepEqual(g.flashAim(u),south)
  assert.ok(g.lockHero(e))
  assert.deepEqual(g.flashAim(u),east)
  e.invulnerable=1
  assert.deepEqual(g.flashAim(u),south)
  other.hiddenUntil=1
  assert.ok(g.concealed(other,u.team))
  assert.deepEqual(g.flashAim(u),north)
  other.hiddenUntil=0
  other.hp=0
  e.invulnerable=0
  e.x=73
  assert.deepEqual(g.flashAim(u),north)
})

test('a canceled preview and a blocked Flash keep the original shot and charge intact',()=>{
  const {g,u}=setup()
  assert.ok(g.cast(u,0,north))
  const oak=u.oak
  Object.assign(g.input,{shape:shape(u.hero,3,'flash'),preview:east,cancel:true})
  assert.equal(flashLine(g),undefined)
  u.common='heal'
  assert.equal(canUseCommon(g,u),false)
  u.common='flash'
  u.stun=1
  assert.equal(g.useCommon(u),false)
  assert.equal(u.commonReady,0)
  assert.equal(u.oak,oak)
  assert.deepEqual(u.oak.v,north)
})

test('a released bolt cannot be turned by a later Flash',()=>{
  const {g,u}=setup()
  assert.ok(g.cast(u,0,north))
  for(let j=0;j<30;j++)g.tick(1/30)
  assert.equal(pendingFlashSkill(g,u),undefined)
  assert.ok(g.useCommon(u,east))
  const [bolt]=g.oakBolts
  assert.deepEqual(bolt.origin,{x:50,y:50})
  assert.deepEqual(bolt.v,north)
})

test('Flash redirects all five fireballs before release and none after release',()=>{
  for(const ticks of [5,6]){
    const {g,u}=setup(142)
    g.input.move={x:0,y:0}
    assert.ok(g.cast(u,0,north))
    for(let i=0;i<ticks;i++)g.tick(1/30)
    assert.equal(g.fireballs.length,5)
    const state=()=>g.fireballs.map(p=>[p.x,p.y,p.axis,p.v,p.release])
    const original=structuredClone(state())
    assert.ok(g.useCommon(u,east))
    if(ticks===6)assert.deepEqual(state(),original)
    else for(const p of g.fireballs){
      assert.deepEqual(p.axis,east)
      assert.equal(p.x,52)
      assert.equal(p.y,50+p.lane)
      assert.ok(p.v.x>.9)
    }
  }
})

for(const [id,i,key] of [[114,1,'claw'],[174,0,'oak']])test('replay restores '+key+' orientation on each side of Flash without restarting it',()=>{
  const {g,u}=setup(id)
  beginRecording(g)
  g.time=.1
  assert.ok(g.cast(u,i,north))
  captureFrame(g)
  g.time=.2
  assert.ok(g.useCommon(u))
  captureFrame(g)
  g.time=.3
  captureFrame(g)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,x,dir] of [[.3,54,east],[.15,50,north],[.2,54,east]]){
    seek(t,0)
    const p=game.player,s=p[key]
    assert.equal(p.x,x)
    assert.equal(s.start,.1)
    assert.deepEqual(s.face||s.v,dir)
    assert.equal(p.castMotion.yaw,Math.atan2(dir.x,dir.y))
  }
})

test('Robo Smash measures the preview box and heading from the same landing point',()=>{
  const {g,u,e}=setup(114)
  const behind=Object.assign(g.heroes[6],{x:53,y:50})
  assert.ok(g.cast(u,1,north))
  Object.assign(g.input,{shape:shape(u.hero,3,'flash'),preview:east})
  const [{origin}]=castAreas(g)
  const hits=mechTargets(g,u,1,origin.face,origin)
  assert.ok(hits.includes(e)&&!hits.includes(behind))
  assert.ok(g.useCommon(u,east))
  for(let i=0;i<14;i++)g.tick(1/30)
  assert.ok(e.stun>g.time)
  assert.ok(!(behind.stun>g.time))
})

function smashRunner(x=55,speed=7){
  const {g,u,e}=setup(114)
  g.input.move={x:0,y:0}
  g.settings.leadAim=true
  Object.assign(e,{x,revealed:10})
  e.observed={x:e.x,y:e.y,dx:0,dy:1,speed,life:e.life,at:g.time}
  assert.ok(g.cast(u,1,north))
  return {g,u,e}
}

test('Smart Flash leads Robo Smash from the landing without restarting the windup',()=>{
  for(const moving of [true,false]){
    const {g,u,e}=smashRunner()
    const cast=u.claw,seed=g.seed
    const direct=flashLanding(u,east)
    assert.ok(!mechGuide(g,new Set(),direct).contacts.has(e))
    const aim=g.flashAim(u),landing=flashLanding(u,aim)
    assert.ok(aim.y>0)
    const shown=mechGuide(g,new Set(),landing)
    assert.equal(shown.plan.slot,3)
    assert.ok(shown.contacts.has(e))
    assert.equal(g.seed,seed)
    assert.equal(u.claw,cast)
    assert.deepEqual(cast.face,north)
    assert.ok(g.useCommon(u))
    assert.equal(u.x,landing.x)
    assert.equal(u.y,landing.y)
    assert.equal(u.claw.start,cast.start)
    assert.equal(u.claw.damage,cast.damage)
    assert.equal(u.commonReady,120)
    for(let n=0;n<8;n++){
      g.tick(1/30)
      if(moving)e.y+=7/30
    }
    assert.equal(e.hp,e.max)
    g.tick(1/30)
    assert.equal(e.hp,shown.contacts.get(e).remaining)
    assert.ok(e.stun>g.time)
    assert.equal(u.claw,null)
  }
})

test('Smart Flash uses the remaining walks and preserves direct hits, guards and manual aim',()=>{
  const {g,u,e}=smashRunner()
  assert.deepEqual(g.flashAim(u,west),west)
  g.settings.leadAim=false
  assert.deepEqual(g.flashAim(u),east)
  g.settings.leadAim=true
  for(const key of ['immune','shroud','recall']){
    e[key]=key==='recall'?.2:1
    assert.deepEqual(g.flashAim(u),east)
    e[key]=0
  }
  e.observed.speed=3
  assert.deepEqual(g.flashAim(u),east)
  g.input.move=north
  assert.ok(g.flashAim(u).y>0)
  g.input.move={x:0,y:0}
  e.observed.speed=7
  assert.ok(g.flashAim(u).y>0)
  for(let n=0;n<2;n++)g.tick(1/30)
  e.observed={x:e.x,y:e.y,dx:0,dy:1,speed:7,at:g.time,life:e.life}
  assert.deepEqual(g.flashAim(u),east)
})

test('a Smash correction cannot extend a shortened Flash or cross a bank',()=>{
  for(const [x,y,d,angle,reach] of [[43,26,7,0,3],[43,47,4,4*Math.PI/9,4]]){
    const {g,u,e}=smashRunner()
    Object.assign(u,{x,y})
    const dx=Math.cos(angle),dy=Math.sin(angle)
    Object.assign(e,{x:x+d*dx,y:y+d*dy})
    Object.assign(e.observed,{x:e.x,y:e.y,dx:-dy,dy:dx})
    const direct=flashLanding(u,{x:dx,y:dy})
    assert.ok(Math.abs(Math.hypot(direct.x-x,direct.y-y)-reach)<1e-8)
    assert.ok(!mechGuide(g,new Set(),direct).contacts.has(e))
    assert.ok(g.useCommon(u))
    assert.ok(Math.hypot(u.x-direct.x,u.y-direct.y)<1e-8)
  }
})

test('Smart Flash includes a diagonal hero exactly at reach but excludes one beyond it',()=>{
  const {g,u,e}=smashRunner()
  const angle=Math.PI/6
  Object.assign(e,{x:u.x+8.5*Math.cos(angle),y:u.y+8.5*Math.sin(angle),observed:null})
  assert.ok(Math.abs(g.flashAim(u).y-.5)<1e-8)
  e.x+=.0001
  assert.deepEqual(g.flashAim(u),north)
})
