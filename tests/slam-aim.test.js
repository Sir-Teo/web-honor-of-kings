import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {shockAndAwe} from '../web/wuyan.js'
import {wuyanActions} from '../web/assets/wuyan-actions.js'
import {blastGuide,blastPreview} from '../web/blast-aim.js'
import {skillRing} from '../web/skill-indicators.js'
import {castAreas} from '../web/ground-aim.js'
import {requestSkill,skillWait} from '../web/skill-buffer.js'
import {dist} from '../web/kits.js'
import {travel} from '../web/nav.js'
import {tickRate} from '../web/match-clock.js'
import {blastSweep} from './blast-sweep.js'

const hero=id=>heroes.find(h=>h.id===id)
const {dash,slam}=wuyanActions
const frames=Math.ceil((slam.release+slam.impact)*tickRate/1000)
const dashFrames=Math.ceil(dash.travel*tickRate/1000)
const east={x:1,y:0},down={x:0,y:1},diagonal={x:Math.SQRT1_2,y:-Math.SQRT1_2}

function practice(form='pair',motion='still'){
  const g=new Match(hero(117),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  assert.ok(placeTargets(g,form,motion))
  const [u,v,b]=g.heroes,i=g.input
  const guide=(hidden=new Set())=>blastGuide(g,hidden,blastPreview(g))
  function hold(aim=null){
    const r=g.resolveCast(u,1,aim)
    Object.assign(i,{preview:{...r.v,distance:r.range},shape:shockAndAwe,castTarget:r.target})
    return guide()
  }
  function release(aim=null){
    i.preview=i.castTarget=null
    assert.ok(requestSkill(g,1,aim))
  }
  function step(n=1){while(n-->0)g.tick(1/tickRate)}
  return {g,u,v,b,i,guide,hold,release,step}
}

test('Pair shows the same center and rim from a queued slam through the last pre-impact tick',()=>{
  const {g,u,v,b,guide,hold,release,step}=practice()
  assert.ok(requestSkill(g,0,diagonal))
  const seed=g.seed
  const held=hold(),{center,origin,at}=held.plan
  assert.equal(at,(frames+dashFrames)/tickRate)
  assert.equal(held.description,'Slam 1.0s · Arthur · Center · −1260 HP · Hou Yi · Rim · −840 HP')
  assert.ok(dist(skillRing(g).origin,origin)<1e-8)
  assert.ok(Math.abs(dist(origin,center)-slam.forward/1000)<1e-8)
  release()
  assert.deepEqual(castAreas(g).map(z=>z.radius),[slam.radius/1000,slam.center/1000])
  for(let n=0;n<frames+dashFrames;n++){
    if(n===dashFrames){
      assert.ok(dist(u.quake.center,center)<1e-8)
      // The cast keeps its original damage when stats change in recovery.
      u.ranks[1]++
      u.bonus={attack:100}
    }
    const show=guide()
    assert.equal(show.plan.at,at)
    assert.ok(dist(show.plan.center,center)<1e-8)
    for(const e of [v,b])assert.equal(show.contacts.get(e).label,held.contacts.get(e).label)
    assert.equal(g.seed,seed)
    step()
  }
  assert.equal(guide(),undefined)
  for(const e of [v,b])assert.equal(e.hp,held.contacts.get(e).remaining)
})

test('a wall slide, early interrupt and silence after landing use the true release tick and position',()=>{
  for(const [wall,stun,silence,ticks] of [
    [true,0,0,dashFrames],[false,.1,0,3],[false,0,.4,12],[false,.1,.4,12]
  ]){
    const {g,u,i,hold,guide,release,step}=practice('solo')
    if(wall)Object.assign(u,{x:44,y:41})
    assert.ok(requestSkill(g,0,east))
    Object.assign(u,{stun,silence})
    i.move=down
    const aim={...down,distance:.01}
    const shown=hold(aim)
    release(aim)
    aim.y=-1
    assert.equal(skillWait(g).wait,(Math.ceil(ticks*10/tickRate)/10).toFixed(1)+'s')
    const {origin,center,at}=shown.plan
    assert.equal(at,(ticks+frames)/tickRate)
    assert.ok(Math.abs(center.y-origin.y-slam.forward/1000)<1e-8)
    for(let n=0;n<ticks;n++){
      assert.ok(!u.quake)
      assert.ok(dist(guide().plan.center,center)<1e-8)
      step()
    }
    assert.ok(dist(origin,u)<1e-8)
    assert.ok(dist(u.quake.center,center)<1e-8)
    assert.equal(guide().plan.at,at)
  }
})

test('the physical hit checks shields, immunity, Shroud and the inclusive center boundary',()=>{
  for(const [d,patch,label] of [
    [1.5,{},'Center · −1260 HP'],[1.5001,{},'Rim · −840 HP'],[4,{},'Rim · −840 HP'],
    [0,{shield:400,shieldUntil:2},'Center · −860 HP'],[0,{shield:1400,shieldUntil:2},'Center · Shielded'],
    [0,{shield:1400,shieldUntil:.7},'Center · −1260 HP'],[0,{immune:2},'Center · Immune'],
    [0,{indomitable:2},'Center · −1260 HP'],[0,{shroud:2},'Center · Shroud'],[0,{hp:15},'Center · KO']
  ]){
    const {u,v,hold,release,step}=practice('solo')
    Object.assign(v,{x:u.x+slam.forward/1000+d,y:u.y},patch)
    const hit=hold(east).contacts.get(v)
    assert.equal(hit.label,label)
    assert.equal(hit.slow,0)
    for(const key in patch)assert.equal(v[key],patch[key])
    release(east)
    step(frames)
    assert.equal(v.hp,hit.remaining,label)
  }
})

test('visibility, lost casts and death remove estimates without exposing a hidden runner',()=>{
  const {g,u,v,i,hold,guide,release,step}=practice('solo','strafe')
  step(6)
  hold()
  assert.equal(guide(new Set([v])).contacts.size,0)
  assert.equal(guide(new Set([v])).trails.length,0)
  for(const [object,key,value] of [[i,'cancel',true],[g,'replay',true],[g,'botPlayer',true],[u,'mana',0],[u,'stun',1],[u.cd,1,1]]){
    const previous=object[key]
    object[key]=value
    assert.equal(guide(),undefined)
    object[key]=previous
  }
  release()
  assert.ok(guide())
  g.hurt(v,u,1e6,false,true)
  assert.equal(guide(),undefined)
})

test('Ice Armor shows both petrification outcomes and only shades damage that is certain',()=>{
  for(const hp of [1000,4000])for(const roll of [true,false]){
    const {g,u,v,hold,release,step}=practice('solo')
    Object.assign(v,{x:u.x+2.5,y:u.y,hp,max:4000,iceArmor:true,shield:100,shieldUntil:3})
    let rolls=0
    g.sample=()=>{rolls++;return roll}
    const shown=hold(east),hit=shown.contacts.get(v)
    assert.equal(hit.label,hp===1000?'Center · KO possible':'Center · −760–1160 HP')
    assert.match(shown.description,/Petrify may trigger Ice Armor/)
    assert.equal(hit.absorbed,100)
    assert.equal(hit.remaining,hp-760)
    assert.equal(hit.hpWithoutIce,Math.max(0,hp-1160))
    assert.equal(rolls,0)
    assert.equal(v.shield,100)
    release(east)
    step(frames)
    assert.equal(v.hp,roll?hit.remaining:hit.hpWithoutIce)
  }
})

test('Slam can trigger petrification and Ice Armor again at the eight-second boundary',()=>{
  const {g,u,v,hold,release,step}=practice('solo')
  Object.assign(v,{x:u.x+2.5,y:u.y,hp:4000,max:4000})
  g.sample=()=>true
  g.time=37/tickRate
  g.hurt(u,v,10,true)
  v.iceArmor=true
  g.time=(277-frames-1)/tickRate
  assert.equal(hold(east).contacts.get(v).hpWithoutIce,undefined)
  g.time=(277-frames)/tickRate
  const hit=hold(east).contacts.get(v)
  assert.equal(hit.hpWithoutIce,hit.remaining-400)
  release(east)
  step(frames)
  assert.ok(v.petrifiedUntil>g.time)
  assert.equal(v.hp,hit.remaining)
})

test('a spent barrier, petrification cooldown or control immunity leaves one damage estimate',()=>{
  for(const key of ['iceReady','stoneUntil','indomitable']){
    const {u,v,hold}=practice('solo')
    Object.assign(v,{x:u.x+2.5,y:u.y,iceArmor:true,[key]:1})
    const hit=hold(east).contacts.get(v)
    assert.equal(hit.label,'Center · −1260 HP')
    assert.equal(hit.hpWithoutIce,undefined)
  }
})

if(process.env.SLAM_SWEEP)blastSweep(117,1,shockAndAwe,frames,'quake')

if(process.env.SLAM_SWEEP)test('a short drag during Storm and Stress stays committed across 336 runner paths',()=>{
  for(const speed of [2.8,3.5,4.5,5.6,5.7,7.1,8.7])for(let j=0;j<24;j++)for(const d of [3.5,5.7]){
    const {g,u,v,hold,release,step}=practice('solo')
    const dx=Math.cos(j*Math.PI/12),dy=Math.sin(j*Math.PI/12)
    Object.assign(v,{x:u.x+d,y:u.y,revealed:20})
    v.observed={x:v.x,y:v.y,at:g.time,life:v.life,dx,dy,speed}
    assert.ok(requestSkill(g,0,east))
    const aim={...east,distance:1}
    const shown=hold(aim),expected=shown.contacts.get(v)?.remaining??v.hp
    release(aim)
    for(let n=1;n<frames+dashFrames;n++){
      step()
      if(n===dashFrames)assert.ok(dist(shown.plan.center,u.quake.center)<1e-8)
      travel(v,{x:dx,y:dy},speed/tickRate)
    }
    step()
    assert.equal(v.hp,expected,[speed,j,d].join('/'))
  }
})
