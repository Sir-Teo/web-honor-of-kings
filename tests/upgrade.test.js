import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {recommendationFrame,recommendationParticles,drawDial,skillFrame,trailSchedule} from '../web/upgrade.js'

const assets=JSON.parse(readFileSync(new URL('../web/assets/upgrade.json',import.meta.url)))
const {skill,dial}=assets
const births=trailSchedule(skill)

test('the recommendation ring follows the two-second size, angular speed and alpha tracks',()=>{
  const start=recommendationFrame(0)
  assert.equal(start.alpha,0)
  assert.ok(start.scale>1.5)
  const halfway=recommendationFrame(1)
  assert.ok(Math.abs(halfway.scale-(start.scale+1)/2)<1e-8)
  assert.equal(halfway.angle,-90)
  assert.equal(recommendationFrame(2*.580957).alpha,.670588)
  assert.deepEqual(recommendationFrame(2),start)
  assert.deepEqual(recommendationFrame(7),halfway)
})

test('standard recommendations project a burst and five inward sparks per second',()=>{
  assert.deepEqual(recommendationParticles(1,'eco'),[])
  const start=recommendationParticles(0,'standard')
  assert.equal(start.length,3)
  for(const p of start){
    assert.deepEqual(p.rgb,[255,227,0])
    assert.equal(p.width,1.5)
    assert.ok(Math.hypot(p.x,p.y)<=7)
  }
  assert.equal(recommendationParticles(.199,'standard').length,3)
  assert.equal(recommendationParticles(.2,'standard').length,4)
  const halfway=recommendationParticles(1,'standard')
  assert.equal(halfway.length,8)
  for(const [i,p] of start.entries()){
    const {x,y,width}=halfway[i]
    assert.ok(Math.abs(Math.hypot(x,y)/Math.hypot(p.x,p.y)-4/7)<1e-8)
    assert.ok(width>0&&width<p.width)
  }
  assert.equal(recommendationParticles(1.9,'standard').length,12)
  assert.equal(recommendationParticles(2,'standard').length,13)
  assert.equal(recommendationParticles(2.8,'standard')[6].width,1.5)
  assert.deepEqual(recommendationParticles(6,'standard').slice(0,3),start)
})

test('high recommendations cap the second emitter and retain its phase across loops and seeks',()=>{
  const at=age=>recommendationParticles(age,'high').filter(p=>p.angle!=null)
  assert.equal(at(.49).length,1)
  const [a,b]=at(1)
  assert.deepEqual(at(1).map(p=>p.angle),[-180,-90])
  assert.ok(Math.abs(a.width-(11.926056+18.010515)/2)<1e-6)
  assert.ok(a.alpha>b.alpha&&a.width>b.width)
  assert.deepEqual(at(2).map(p=>Math.abs(p.angle)),[0,270])
  assert.deepEqual(at(9),[a,b])
  assert.deepEqual(at(1),[a,b])
})

test('a level-up plays the head followed by both chevrons, then hides all three',()=>{
  assert.equal(dial.rate,60)
  assert.deepEqual(dial.layers.map(l=>l.frames.length),[55,55,55])
  const calls=[]
  const ctx={save(){},restore(){},translate(){},scale(){},drawImage(img,x,y,w,h){
    calls.push([img,-y-h/2,this.globalAlpha])
  }}
  function at(i){
    calls.length=0
    drawDial(ctx,{dial,images:['head','tail']},(i+.01)/60,0,0,.4)
    return calls.slice()
  }
  assert.deepEqual(at(0),[])
  assert.deepEqual(at(6).map(c=>c[0]),['head'])
  const settled=at(20)
  assert.deepEqual(settled.map(c=>c[0]),['tail','tail','head'])
  for(const [i,height] of [19.2,30.1,53.78].entries())assert.ok(Math.abs(settled[i][1]-height)<1e-4)
  assert.deepEqual(at(50),[])
  assert.deepEqual(at(90),[])
})

test('skill arrows activate on frame 20 and finish fading after movement stops',()=>{
  assert.deepEqual(skill.layers.map(l=>l.start),[20,20])
  assert.equal(skill.rate,60)
  assert.equal(skillFrame(skill,births,.32).length,0)
  const arrow=t=>skillFrame(skill,births,t).find(x=>!x.which)
  assert.ok(arrow(.36).alpha<arrow(.4).alpha)
  assert.equal(arrow(26/60).y,35.0602)
  assert.equal(arrow(.6).y,53.78)
  assert.equal(arrow(.6).alpha,1)
  assert.ok(arrow(.92).alpha<.3)
  assert.equal(arrow(.99),undefined)
  assert.deepEqual(skillFrame(skill,births,1.22),[])
})

test('distance emission survives low frame rates and separate skills can sample in any order',()=>{
  assert.equal(births.length,29)
  for(const [i,b] of births.entries()){
    assert.ok(Math.abs(b.y-(i+1)*1.25)<.0001)
    if(i)assert.ok(b.time>births[i-1].time)
  }
  const burst=skillFrame(skill,births,.65)
  assert.equal(burst.length,30)
  assert.ok(burst[0].width<burst[28].width)
  assert.ok(burst[0].alpha<burst[28].alpha)
  for(let i=0;i<75;i++)skillFrame(skill,births,i/60)
  assert.deepEqual(skillFrame(skill,births,.65),burst)
})
