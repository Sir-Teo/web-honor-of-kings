import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {bloomTrail,meteorSpan,trailStrip} from '../web/meteor-storm.js'
import {particleFrame} from '../web/particle-frame.js'

const storm=JSON.parse(readFileSync('web/assets/meteor-storm.json'))
test('Xiao Qiao meteor follows all 22 APK position frames and drains a 200 ms trail',()=>{
  const {fall,trail,impact,floor}=storm
  assert.equal(fall.rate,60)
  assert.equal(fall.frames.length,22)
  assert.equal(trail.life,.2)
  for(let i=0;i<fall.frames.length;i++){
    const {head,tail}=meteorSpan(storm,i/fall.rate)
    assert.ok(Math.abs(head-Math.max(0,fall.frames[i][1]+fall.offset))<1e-6)
    assert.ok(tail>=head)
  }
  assert.deepEqual(meteorSpan(storm,.6),{head:0,tail:0})
  const strip=trailStrip(trail)
  assert.equal(strip.rgba.length,34*4)
  assert.equal(strip.index.length,96)
  assert.equal(strip.rgba[3],1)
  assert.ok(strip.rgba.at(-1)<.001)
  assert.equal(impact.delay,.25)
  assert.equal(floor.delay,.3)
  assert.ok(particleFrame(impact,.12).width>7.4)
  assert.ok(!particleFrame(floor,.6))
})

test('world flowers interpolate steps, skip teleports and forget a concealed path',()=>{
  const trail=bloomTrail(storm.bloom),u={x:30,y:45}
  function frame(age,x){
    u.x=x
    const flowers=[]
    trail(u,age,point=>flowers.push(Math.round(point.x*10)/10))
    return flowers
  }
  assert.deepEqual(frame(.2,30),[])
  assert.deepEqual(frame(.4,31),[30.5])
  assert.deepEqual(frame(.6,32),[30.5,31.5])
  assert.deepEqual(frame(.8,38),[30.5,31.5,38])
  assert.deepEqual(frame(null,40),[])
  assert.deepEqual(frame(1.2,41),[])
  assert.deepEqual(frame(1.4,42),[41.5])
  assert.deepEqual(frame(5.5,48),[])
})

test('a concealed target takes the queued meteor without leaving a visible flower',()=>{
  for(const hidden of [true,false]){
    const g=new Match(heroes.find(h=>h.id===106)),p=g.player,e=g.heroes[5]
    g.bot=g.defend=()=>{}
    Object.assign(p,{x:50,y:50,level:4,ranks:[2,1,1]})
    Object.assign(e,{x:55,y:50,hp:5000,max:5000})
    assert.ok(g.cast(p,2))
    g.tick(.066)
    assert.equal(g.fx.find(f=>f.kind==='meteor').target,e)
    if(hidden)e.hiddenUntil=1
    g.tick(.4)
    assert.equal(e.hp,4600)
    assert.equal(g.fx.some(f=>f.flower),!hidden)
  }
})
