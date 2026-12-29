import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {practiceRiver,practiceBoss,practiceTeleport,restoreRiverClock} from '../web/practice.js'
import {beginRiverAttack,dangerGap} from '../web/river-attacks.js'
import {pitGuide} from '../web/pit-guide.js'
import {riverWarning} from '../web/river-danger.js'
import {flashLanding} from '../web/common.js'
import {inSight} from '../web/vision.js'

const dt=1/30
const east={x:1,y:0},west={x:-1,y:0}
function scene(stage,pit,kind,wait=30){
  const g=new Match(heroes.find(h=>h.id===166),{auto:false},null,heroes,null,'Standard',null,heroes[1])
  const u=g.player
  const step=n=>{while(n-->0)g.tick(dt)}
  assert.ok(practiceRiver(g,stage,pit,kind))
  const b=g.bosses[stage===2?0:pit]
  step(wait)
  return {g,u,b,step,warning:landing=>riverWarning(g,landing)}
}

test('the warning and actual strikes agree on non-integer start times down to the tick',()=>{
  for(const [kind,start,pit,ticks] of [
    ['sweep',7674,0,[18]],['pulse',7208,1,[15,33,51,69,87]],['slam',7679,1,[30]]
  ]){
    const {g,u,b,step,warning}=scene(0,pit,null,0)
    g.time=start/30
    beginRiverAttack(g,b,u,kind)
    const zone=b.impact
    for(const [i,tick] of ticks.entries()){
      const at=(start+tick)/30
      assert.equal(warning().at,at)
      assert.equal(warning().count,ticks.length-i)
      step(tick-(ticks[i-1]??0)-1)
      assert.equal(zone.index,i)
      assert.equal(warning().at,at)
      const before=u.hp
      step(1)
      assert.equal(g.time,at)
      assert.equal(zone.last,at)
      assert.equal(zone.index,i+1)
      assert.ok(u.hp<before)
    }
    assert.ok(!warning())
  }
})

test('the scoreboard and field agree at tenths and on the last frame',()=>{
  const {g,u,b,step}=scene(0,0,null,0)
  g.time=258
  beginRiverAttack(g,b,u,'sweep')
  assert.match(pitGuide(g,b,0),/Next hit in 0\.6s/)
  step(17)
  assert.match(pitGuide(g,b,0),/Next hit in 0\.03s/)
  step(1)
  assert.doesNotMatch(pitGuide(g,b,0),/Next hit in/)
})

test('the sweep has a short flat exit behind Overlord even near the center of the disc',()=>{
  const {g,u,b,step,warning}=scene(0,0,'sweep')
  Object.assign(u,{x:b.x-.45,y:b.y-1})
  const plan=warning()
  assert.equal(plan.name,'Sweep')
  assert.ok(plan.exit.x>.99&&plan.exit.d<1)
  g.input.move=plan.exit
  step(5)
  assert.ok(!warning()&&dangerGap(u,b.impact)>0)
  g.input.move={x:0,y:0}
  step(13)
  assert.equal(u.hp,u.max)
  assert.equal(g.practice.lastPit.label,'Sweep · 1/1 dodged')
})

test('a normal hero can walk before contact on the last boss tick, but a stun can consume it',()=>{
  for(const locked of [true,false]){
    const {g,u,b,step,warning}=scene(0,0,'sweep')
    step(17)
    u.x=b.x-5.94
    const plan=warning()
    assert.ok(plan.exit&&plan.exit.x<-.99)
    if(locked)u.stun=plan.at
    assert.equal(!!warning().exit,!locked)
    g.input.move=plan.exit
    step(1)
    assert.equal(u.hp<u.max,locked)
    assert.equal(g.practice.lastPit.dodged,locked?0:1)
  }
})

for(const stage of [0,1])test('walking out of '+(stage?'Dark Tyrant':'Tyrant')+' roar matches the remaining count and drill result',()=>{
  const {g,u,step,warning}=scene(stage,1,'pulse')
  const plan=warning(),count=stage?6:5
  assert.equal(plan.count,count)
  assert.equal(plan.at,1.5)
  assert.ok(plan.exit.partial)
  assert.equal(plan.exit.avoided,count-1)
  g.input.move=plan.exit
  step(15)
  assert.equal(warning().count,count-1)
  assert.ok(!warning().exit.partial)
  const loss=u.max-u.hp
  assert.ok(loss>0)
  step(6)
  g.input.move={x:0,y:0}
  assert.ok(!warning())
  step(70)
  const result=g.practice.lastPit
  assert.equal(result.loss,loss)
  assert.equal(result.hits,1)
  assert.equal(result.dodged,plan.exit.avoided)
  assert.equal(result.blocked,0)
  assert.equal(g.message,result.label)
})

test('an immunity can cover just the first pulses, and leaving then protects against the rest',()=>{
  const {g,u,step,warning}=scene(1,1,'pulse')
  u.immune=2.5
  const plan=warning()
  assert.equal(plan.at,2.5)
  assert.equal(plan.count,4)
  assert.ok(!plan.exit.partial)
  // Leave just before the second protected hit. Waiting one more
  // step would put the first unprotected beat out of reach.
  step(29)
  g.input.move=warning().exit
  step(62)
  assert.equal(u.hp,u.max)
  assert.equal(g.practice.lastPit.label,'Roar · 4/6 dodged · 2 blocked')
})

test('a shield hit, invincibility and a dodge are different drill outcomes',()=>{
  const {g,u,b,step,warning}=scene(1,1,'slam')
  u.shield=4000
  u.shieldUntil=5
  assert.ok(warning())
  step(30)
  assert.equal(u.hp,u.max)
  assert.ok(u.shield<4000&&u.launchedUntil>g.time)
  assert.equal(g.practice.lastPit.label,'Slam · 0/1 dodged · Shield hit')
  step(32)
  assert.ok(practiceBoss(g,b,'slam'))
  g.practice.guard.add(u)
  step(30)
  assert.ok(!warning())
  step(30)
  assert.equal(g.practice.lastPit.label,'Slam · 0/1 dodged · 1 blocked')
})

test('Flash uses the reachable landing without moving the hero or steering the boss',()=>{
  const {g,u,b,step,warning}=scene(0,1,'slam')
  u.common='flash'
  const x=u.x,face=b.impact.face
  const clear=flashLanding(u,east),inside=flashLanding(u,west)
  assert.equal(warning(inside).flash,'Inside')
  assert.equal(warning(clear).flash,'Clear')
  assert.ok(!warning(clear).exit)
  assert.equal(u.x,x)
  assert.equal(b.impact.face,face)
  assert.ok(g.useCommon(u,east))
  assert.ok(!warning())
  assert.equal(warning(inside).inside,false)
  assert.equal(warning(inside).flash,'Inside')
  step(30)
  assert.equal(g.practice.lastPit.dodged,1)
})

test('Flash can escape the next slam but enter a later gust, even during Recall',()=>{
  const {g,u,b,warning}=scene(0,1,'slam')
  const p=flashLanding(u,east)
  assert.equal(warning(p).flash,'Clear')
  g.falcon.hp=100
  g.falcon.impact={...p,kind:'gust',radius:1,index:0,at:b.impact.at+.1}
  u.recall=g.time+.1
  assert.equal(warning(),undefined)
  const plan=warning(p)
  assert.equal(plan.name,'Pit slam')
  assert.ok(plan.inside)
  assert.equal(plan.flash,'Inside')
  assert.equal(plan.flashName,'Gust')
  assert.ok(u.recall)
})

test('Tempest Dragon locks the target point and a short blink alone is insufficient',()=>{
  for(const pit of [0,1]){
    const {g,u,step,warning}=scene(2,pit,'slam')
    const plan=warning()
    assert.equal(plan.name,'Dragon slam')
    assert.ok(!plan.exit)
    const v=pit?east:west
    assert.equal(warning(flashLanding(u,v)).flash,'Inside')
    g.input.move=v
    step(20)
    // The west bank shortens a straight blink even after the walk.
    if(!pit)assert.equal(warning(flashLanding(u,v)).flash,'Inside')
    const diagonal={x:v.x*Math.sqrt(.75),y:v.x*.5}
    assert.equal(warning(flashLanding(u,diagonal)).flash,'Clear')
    u.common='flash'
    assert.ok(g.useCommon(u,diagonal))
    step(10)
    assert.equal(g.practice.lastPit.dodged,1)
  }
})

test('no guidance in replay, through fog, after a kill or for pulses after scheduled departure',()=>{
  const {g,u,b,warning}=scene(0,1,'pulse')
  for(const [obj,key,value] of [[g,'replay',true],[g,'winner',1],[g.settings,'shotWarnings',false],
    [b,'hp',0],[u,'hp',0],[u,'teleportGuards',1],[u,'recall',1.5]]){
    const saved=obj[key]
    obj[key]=value
    assert.ok(!warning(),key)
    obj[key]=saved
  }
  const x=u.x
  u.x=25
  assert.ok(!inSight(g,b.impact,u.team,u))
  assert.ok(!warning(b.impact))
  u.x=x
  b.training=false
  g.time=568.9
  beginRiverAttack(g,b,u,'pulse')
  assert.equal(warning().count,1)
  g.time=569.5
  beginRiverAttack(g,b,u,'pulse')
  assert.ok(!warning())
})

test('an interrupted attempt cannot replace a later result or award dodges on teleport',()=>{
  const {g,u,b,step,warning}=scene(1,1,'pulse',26)
  assert.ok(!warning())
  assert.ok(practiceBoss(g,b,'slam'))
  step(31)
  assert.equal(warning().name,'Pit slam')
  assert.ok(practiceTeleport(g,50,50))
  step(80)
  assert.ok(!g.practice.lastPit)
  assert.ok(practiceRiver(g,0,1,'pulse'))
  step(46)
  assert.ok(restoreRiverClock(g))
  step(100)
  assert.ok(!g.practice.lastPit)
  assert.ok(u.hp)
})

function falconGust(ticks){
  const g=new Match(heroes[0])
  g.defend=g.bot=()=>{}
  g.wave=Infinity
  g.time=29.9
  g.tick(.1)
  const f=g.falcon,u=g.player
  Object.assign(u,{x:f.x-2,y:f.y,immune:40})
  g.hurt(u,f,50)
  for(let i=0;i<ticks;i++)g.tick(dt)
  return {g,u,f}
}

test('the Fire Falcon warns about displacement, even with physical damage immunity',()=>{
  const {g,u,f}=falconGust(92)
  Object.assign(u,{x:f.x-4.6,y:f.y})
  const plan=riverWarning(g)
  assert.equal(plan.name,'Gust')
  assert.equal(plan.at,34)
  assert.ok(plan.exit)
  u.indomitable=35
  assert.ok(!riverWarning(g))
  u.indomitable=0
  g.input.move=plan.exit
  for(let i=0;i<30;i++)g.tick(dt)
  assert.ok(f.impact.hit)
  assert.ok(!u.stun&&!f.shoves)
  assert.ok(!riverWarning(g))
})

test('steering into Sweep or Slam on the final tick uses the actual movement order',()=>{
  for(const [pit,kind,ticks] of [[0,'sweep',18],[1,'slam',30]])for(const first of [false,true]){
    const {g,u,b,step,warning}=scene(0,pit,kind)
    step(ticks-1)
    if(!first)g.units.push(...g.units.splice(g.units.indexOf(u),1))
    // Cross the flat back of Sweep, or the outer rim of Slam.
    const z=b.impact
    Object.assign(u,{x:z.x+(pit?z.radius:0)+.05,y:z.y-(pit?0:1)})
    assert.ok(dangerGap(u,z)>0)
    g.input.move=west
    const before=[g.time,g.seed,u.x,u.y,u.hp,z.index]
    const risk=warning()
    assert.deepEqual([g.time,g.seed,u.x,u.y,u.hp,z.index],before)
    assert.equal(!!risk,first)
    if(first){
      assert.ok(risk.entering&&!risk.inside&&!risk.exit)
      assert.equal(risk.at,z.at)
      assert.equal(risk.count,1)
    }
    g.input.move=east
    assert.ok(!warning())
    g.input.move=west
    step(1)
    assert.equal(g.practice.lastPit.hits,Number(first))
    if(first)assert.deepEqual(risk.route,{x:u.x,y:u.y})
  }
})

test('approaching a visible Roar counts only the beats reached on the held route',()=>{
  for(const stage of [0,1]){
    const {g,u,b,step,warning}=scene(stage,1,'pulse')
    Object.assign(u,{x:b.x+9.8,y:b.y})
    g.input.move=west
    const risk=warning()
    assert.ok(risk.entering&&!risk.inside&&!risk.exit)
    assert.equal(risk.at,stage?2:2.1)
    assert.equal(risk.count,stage?5:4)
    // A fixed Flash landing replaces the walk. A flick lasts one tick.
    assert.ok(!warning(flashLanding(u,east)))
    assert.equal(warning(flashLanding(u,west)).flash,'Inside')
    g.input.move={x:0,y:0}
    g.input.flick=west
    assert.ok(!warning())
    g.input.flick=null
    g.input.move=west
    step(15)
    assert.equal(u.hp,u.max)
    assert.equal(warning().at,risk.at)
    step(stage?15:18)
    assert.deepEqual(risk.route,{x:u.x,y:u.y})
    step(60)
    assert.equal(g.practice.lastPit.hits,risk.count)
    assert.equal(g.practice.lastPit.dodged,1)
  }
})

test('a slow or physical immunity can delay the first damaging Roar on a held approach',()=>{
  for(const [slow,immune,at,count] of [[1.2,0,1.5,5],[1.5,0,2.1,4],[0,2.7,2.7,3]]){
    const {g,u,b,step,warning}=scene(0,1,'pulse')
    Object.assign(u,{x:b.x+9.1,y:b.y,slow,immune})
    g.input.move=west
    const risk=warning()
    assert.equal(risk.at,at)
    assert.equal(risk.count,count)
    step(Math.round((at-g.time)/dt)-1)
    assert.equal(u.hp,u.max)
    step(1)
    assert.ok(u.hp<u.max)
    assert.deepEqual(risk.route,{x:u.x,y:u.y})
  }
})

test('the arrival beat must precede the scheduled departure of Tyrant',()=>{
  for(const start of [568.8,568.9]){
    const {g,u,b,step,warning}=scene(0,1,null,0)
    g.time=start
    g.wave=Infinity
    g.bot=()=>{}
    b.training=false
    beginRiverAttack(g,b,u,'pulse')
    Object.assign(u,{x:b.x+9.8,y:b.y})
    g.input.move=west
    const risk=warning()
    assert.equal(risk?.at,start===568.8?569.9:undefined)
    step(36)
    assert.equal(b.retiredAt,570)
    assert.equal(u.hp<u.max,!!risk)
  }
})

test('a final step into Gust warns of the shove unless control immunity will hold',()=>{
  const {g,u,f}=falconGust(119)
  Object.assign(u,{x:f.x-f.impact.radius-.05,y:f.y})
  g.input.move=east
  u.indomitable=35
  assert.ok(!riverWarning(g))
  u.indomitable=0
  const risk=riverWarning(g)
  assert.ok(risk.entering&&!risk.inside&&!risk.exit)
  assert.equal(risk.at,34)
  g.tick(dt)
  assert.deepEqual(risk.route,{x:u.x,y:u.y})
  assert.ok(u.stun>g.time)
})
