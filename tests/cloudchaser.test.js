import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {requestSkill} from '../web/skill-buffer.js'
import {cloudchaser} from '../web/assets/cloudchaser.js'
import {chase} from '../web/ying-timing.js'
import {dashGuide} from '../web/dash.js'
import {open} from '../web/nav.js'
import {frameMotion} from '../web/frame-motion.js'

const east={x:1,y:0}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`)
function travel(t){
  t=Math.min(t,.4)
  return (15*t-7.5*t*t)/4.8
}
function duel(strength=1){
  const g=new Match(heroes.find(h=>h.id===538)),u=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  Object.assign(u,{x:50,y:48,ranks:[1,1,1],chargingAt:-1.5*strength})
  const foes=g.heroes.slice(5)
  for(const e of foes)Object.assign(e,{x:50,y:58,max:10000,hp:10000})
  const step=(n=1,dt=1/30)=>{for(let j=0;j<n;j++)g.tick(dt)}
  return {g,u,foes,step}
}

test('the pose and decelerating body movement have separate source clocks',()=>{
  const asset=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  const {nodes}=asset('538'),clip=asset('538-spell2_2')
  let col=0
  for(const [key,k] of clip.tracks){
    if(nodes[key].name==='Bip001'&&k==='position')break
    col+=k==='quaternion'?4:3
  }
  const z=clip.rows.map(row=>row[col+2])
  assert.ok(z[1]<z[0]&&z[5]>z[6])
  assert.equal(chase.travel,.4)
  assert.equal(chase.finish,.35)
  assert.equal(chase.recovery,.55)
  for(let i=1;i<=5;i++)near(cloudchaser[i],(z[i]-z[1])/(z[5]-z[1]))
})

test('a tap, half charge and full charge follow the preview with no walk or repeated hits',()=>{
  for(const strength of [0,.5,1]){
    const {g,u,foes:[early,late,tip,wide,far],step}=duel(strength)
    const length=4+strength
    const {end}=dashGuide(g,u,1,east,true)
    const hp=10000-180*(1+strength)
    for(const [e,x,y] of [[early,.1,0],[late,length-.2,0],[tip,length+5,2.5],[wide,2,1.51],[far,length+5.01,0]]){
      Object.assign(e,{x:u.x+x,y:u.y+y})
    }
    assert.ok(g.cast(u,1,east))
    const wave=u.sweepDash.wave
    g.input.move={x:0,y:1}
    for(let i=1;i<=12;i++){
      if(i===12)g.input.move={x:0,y:0}
      step()
      near(u.x,50+travel(i/30)*length)
      near(u.y,48)
      near(wave.end.x,u.x)
      if(i===3)early.x=50+length-.5
      assert.equal(early.hp,hp)
      assert.equal(late.hp,i<11?10000:hp)
      assert.equal(tip.hp,i<12?10000:hp)
      assert.equal(wide.hp,10000)
      assert.equal(far.hp,10000)
    }
    assert.equal(u.sweepDash,null)
    near(tip.featherSlow,1+12/30)
    near(u.x,end.x)
  }
})

test('the trailing box catches recent crossings and the final slash reaches enemies beyond the landing',()=>{
  const {g,u,foes:[escaped,late,enter],step}=duel()
  Object.assign(escaped,{x:55,y:48})
  g.cast(u,1,east)
  step(2)
  escaped.y=55
  Object.assign(late,{x:51,y:48})
  Object.assign(enter,{x:59,y:48})
  step(8)
  assert.deepEqual([escaped.hp,late.hp,enter.hp],[10000,9640,10000])
  step()
  assert.equal(enter.hp,9640)
})

test('stun or death stops the moving flame and cancels future contacts',()=>{
  for(const death of [false,true]){
    const {g,u,foes:[e],step}=duel()
    Object.assign(e,{x:56,y:48})
    g.cast(u,1,east)
    const {wave}=u.sweepDash
    step(3)
    const {x}=u
    if(death)g.hurt(e,u,1e7)
    else u.stun=1
    step(4)
    assert.equal(u.sweepDash,null)
    near(wave.end.x,x)
    near(u.x,x)
    assert.equal(e.taken,0)
  }
})

test('wall slides and crossings end at the marker and never leave Ying on a blocked cell',()=>{
  for(const [x,y] of [[40,41],[45,41],[50,50]]){
    const {g,u,step}=duel()
    Object.assign(u,{x,y})
    assert.ok(open(x,y))
    const {end}=dashGuide(g,u,1,east,true)
    assert.ok(g.cast(u,1,east))
    for(let j=0;j<24;j++){
      step(1,1/60)
      assert.ok(open(u.x,u.y))
    }
    near(u.x,end.x)
    near(u.y,end.y)
  }
})

test('buffered Moonslash starts at the landing after the final sweep and preserves both marks',()=>{
  const {g,u,foes:[e],step}=duel()
  Object.assign(e,{x:57.5,y:48})
  assert.ok(g.cast(u,1,east))
  assert.ok(requestSkill(g,0,east))
  assert.equal(g.input.bufferedSkill.i,0)
  step(10)
  assert.equal(e.taken,0)
  step(2)
  assert.equal(e.hp,9640)
  step(3)
  assert.equal(e.hp,9460)
  assert.equal(u.action,'Spell1')
  assert.equal(u.stacks,2)
  assert.equal(g.input.bufferedSkill,null)
})

test('extra frames advance only the visible stroke and never move the collision or damage ahead',()=>{
  const {g,u,foes:[e],step}=duel()
  Object.assign(e,{x:54,y:48})
  const hidden=new Set(),frames=frameMotion(g,hidden)
  assert.ok(g.cast(u,1,east))
  frames.prepare(1/60)
  assert.equal(frames.point(u),u)
  for(let i=0;i<2;i++){frames.capture();step()}
  const {wave}=u.sweepDash,x=u.x
  for(const hz of [60,90,120]){
    for(let j=0;j<hz/30;j++){
      frames.prepare(j/hz)
      const sample=frames.point(u)
      near(sample.x,50+5*travel(g.time+j/hz))
      assert.equal(frames.point(u),sample)
      assert.equal(u.x,x)
      assert.equal(wave.end.x,x)
      assert.equal(e.taken,0)
    }
  }
  frames.prepare(1/60,false)
  assert.equal(frames.point(u),u)
  hidden.add(u)
  frames.prepare(1/60)
  assert.equal(frames.point(u),u)
  frames.capture()
  step(8)
  assert.equal(e.taken,360)
  hidden.clear()
  frames.prepare(1/60)
  assert.equal(frames.point(u),u)
})
