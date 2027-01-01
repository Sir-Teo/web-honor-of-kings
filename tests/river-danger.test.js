import {incomingHits,projectIncoming} from '../web/team-aid.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {practiceRiver,practiceBoss,practiceTeleport,restoreRiverClock} from '../web/practice.js'
import {beginRiverAttack,dangerGap} from '../web/river-attacks.js'
import {pitGuide} from '../web/pit-guide.js'
import {riverAim,riverWarning} from '../web/river-danger.js'
import {shape} from '../web/aim.js'
import {dashGuide} from '../web/dash.js'
import {advanceAim} from '../web/advance-aim.js'
import {tempestAim} from '../web/tempest-aim.js'
import {chargeAim} from '../web/charge-aim.js'
import {thunderGuide} from '../web/thunder-aim.js'
import {flashLanding} from '../web/common.js'
import {inSight} from '../web/vision.js'

const dt=1/30
const east={x:1,y:0},west={x:-1,y:0}
function scene(stage,pit,kind,wait=30,hero=166){
  const g=new Match(heroes.find(h=>h.id===hero),{auto:false},null,heroes,null,'Standard',null,heroes[1])
  const u=g.player
  const step=n=>{while(n-->0)g.tick(dt)}
  assert.ok(practiceRiver(g,stage,pit,kind))
  const b=g.bosses[stage===2?0:pit]
  step(wait)
  return {g,u,b,step,warning:landing=>riverWarning(g,landing)}
}

test('the warning and actual strikes agree on non-integer start times down to the tick',()=>{
  for(const [kind,start,pit,ticks] of [
    ['sweep',7674,0,[20]],['pulse',7208,1,[33,49,65,81,97]],['slam',7679,1,[45]]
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
  assert.match(pitGuide(g,b,0),/Next hit in 0\.7s/)
  step(19)
  assert.match(pitGuide(g,b,0),/Next hit in 0\.03s/)
  step(1)
  assert.doesNotMatch(pitGuide(g,b,0),/Next hit in/)
})

test('a sweep can reach behind Overlord and checks the rear rim again after half a second',()=>{
  const {g,u,b,step,warning}=scene(0,0,'sweep')
  b.impact.face={x:0,y:-1}
  Object.assign(u,{x:b.x,y:b.y+5.7})
  const plan=warning()
  assert.equal(plan.name,'Sweep')
  assert.ok(plan.exit.y>.99&&plan.exit.d<1)
  g.input.move=plan.exit
  step(5)
  assert.ok(!warning()&&dangerGap(u,b.impact)>0)
  g.input.move={x:0,y:0}
  step(15)
  assert.ok(!b.impact.hit)
  step(15)
  assert.equal(u.hp,u.max)
  assert.equal(g.practice.lastPit.label,'Sweep · 1/1 dodged')
})

test('a sweep ends the personal warning after a hit or block, but can still catch a late entry',()=>{
  for(const state of ['hit','immune','outside']){
    const {g,u,b,step,warning}=scene(1,0,'sweep')
    if(state==='immune')u.immune=g.time+.8
    if(state==='outside')u.x=b.x-6.1
    step(20)
    const z=b.impact
    assert.ok(!z.hit)
    u.x=b.x-5.9
    const late=state==='outside'
    assert.equal(warning()?.at,late?z.at:undefined)
    assert.equal(pitGuide(g,b,0).includes('Next hit in'),late)
    const before=u.hp
    step(15)
    assert.equal(u.hp<before,late)
    assert.equal(g.practice.lastPit.hits,Number(state!=='immune'))
    assert.equal(g.practice.lastPit.blocked,Number(state==='immune'))
  }
})

test('a normal hero can walk before contact on the last boss tick, but a stun can consume it',()=>{
  for(const locked of [true,false]){
    const {g,u,b,step,warning}=scene(0,0,'sweep')
    step(19)
    u.x=b.x-5.94
    const plan=warning()
    assert.ok(plan.exit&&plan.exit.x<-.99)
    if(locked)u.stun=plan.at
    assert.equal(!!warning().exit,!locked)
    g.input.move=plan.exit
    step(1)
    assert.equal(u.hp<u.max,locked)
    step(15)
    assert.equal(g.practice.lastPit.dodged,locked?0:1)
  }
})

for(const stage of [0,1])test('walking out of '+(stage?'Dark Tyrant':'Tyrant')+' roar matches the remaining count and drill result',()=>{
  const {g,u,step,warning}=scene(stage,1,'pulse',53)
  const plan=warning(),count=stage?6:5
  assert.equal(plan.count,count)
  assert.equal(plan.at,2.1)
  assert.ok(plan.exit.partial)
  assert.equal(plan.exit.avoided,count-1)
  g.input.move=plan.exit
  step(10)
  assert.equal(warning().count,count-1)
  assert.ok(!warning().exit.partial)
  const loss=u.max-u.hp
  assert.ok(loss>0)
  step(6)
  g.input.move={x:0,y:0}
  assert.ok(!warning())
  step(80)
  const result=g.practice.lastPit
  assert.equal(result.loss,loss)
  assert.equal(result.hits,1)
  assert.equal(result.dodged,plan.exit.avoided)
  assert.equal(result.blocked,0)
  assert.equal(g.message,result.label)
})

test('an immunity can cover just the first pulses, and leaving then protects against the rest',()=>{
  const {g,u,step,warning}=scene(1,1,'pulse')
  u.immune=95/30
  const plan=warning()
  assert.equal(plan.at,95/30)
  assert.equal(plan.count,4)
  assert.ok(!plan.exit.partial)
  // Leave just before the second protected hit. The first open
  // beat leaves enough time to walk out of the ring.
  step(48)
  g.input.move=warning().exit
  step(65)
  assert.equal(u.hp,u.max)
  assert.equal(g.practice.lastPit.label,'Roar · 4/6 dodged · 2 blocked')
})

test('a shield hit, invincibility and a dodge are different drill outcomes',()=>{
  const {g,u,b,step,warning}=scene(1,1,'slam')
  u.shield=4000
  u.shieldUntil=5
  assert.ok(warning())
  step(45)
  assert.equal(u.hp,u.max)
  assert.ok(u.shield<4000&&u.launchedUntil>g.time)
  assert.equal(g.practice.lastPit.label,'Slam · 0/1 dodged · Shield hit')
  step(32)
  assert.ok(practiceBoss(g,b,'slam'))
  g.practice.guard.add(u)
  step(30)
  assert.ok(!warning())
  step(45)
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
  step(45)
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

test('Tempest Dragon stomps its own pit and Flash can clear the rim on either side',()=>{
  for(const pit of [0,1]){
    const {g,u,b,step,warning}=scene(2,pit,'slam')
    const plan=warning()
    assert.equal(plan.name,'Dragon slam')
    assert.deepEqual([b.impact.x,b.impact.y,b.impact.radius],[b.x,b.y,5])
    assert.equal(plan.at,1+26/30)
    assert.ok(plan.exit&&!plan.exit.partial)
    const v=pit?east:west
    assert.equal(warning(flashLanding(u,pit?west:east)).flash,'Inside')
    assert.equal(warning(flashLanding(u,v)).flash,'Clear')
    u.common='flash'
    assert.ok(g.useCommon(u,v))
    step(26)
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
  g.time=568.8
  beginRiverAttack(g,b,u,'pulse')
  assert.equal(warning().count,1)
  g.time=568.9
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
  const {g,u,f}=falconGust(104)
  Object.assign(u,{x:f.x-3.1,y:f.y})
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
  for(const [pit,kind,ticks] of [[0,'sweep',35],[1,'slam',45]])for(const first of [false,true]){
    const {g,u,b,step,warning}=scene(0,pit,kind)
    if(!pit)u.x=b.x-6.05
    step(ticks-1)
    if(!first)g.units.push(...g.units.splice(g.units.indexOf(u),1))
    // Cross the rim on the last possible contact tick.
    const z=b.impact
    Object.assign(u,{x:z.x+(pit?1:-1)*(z.radius+.05),y:z.y})
    assert.ok(dangerGap(u,z)>0)
    g.input.move=pit?west:east
    const before=[g.time,g.seed,u.x,u.y,u.hp,z.index]
    const risk=warning()
    assert.deepEqual([g.time,g.seed,u.x,u.y,u.hp,z.index],before)
    assert.equal(!!risk,first)
    if(first){
      assert.ok(risk.entering&&!risk.inside&&!risk.exit)
      assert.equal(risk.at,z.at)
      assert.equal(risk.count,1)
    }
    g.input.move=pit?east:west
    assert.ok(!warning())
    g.input.move=pit?west:east
    step(1)
    assert.equal(g.practice.lastPit.hits,Number(first))
    if(first)assert.deepEqual(risk.route,{x:u.x,y:u.y})
  }
})

test('approaching a visible Roar counts only the beats reached on the held route',()=>{
  for(const stage of [0,1]){
    const {g,u,b,step,warning}=scene(stage,1,'pulse',48)
    Object.assign(u,{x:b.x+9.3,y:b.y})
    g.input.move=west
    const risk=warning()
    assert.ok(risk.entering&&!risk.inside&&!risk.exit)
    assert.equal(risk.at,79/30)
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
    step(16)
    assert.deepEqual(risk.route,{x:u.x,y:u.y})
    step(64)
    assert.equal(g.practice.lastPit.hits,risk.count)
    assert.equal(g.practice.lastPit.dodged,1)
  }
})

test('a slow or physical immunity can delay the first damaging Roar on a held approach',()=>{
  for(const [slow,immune,at,count] of [[1.8,0,2.1,5],[2.1,0,79/30,4],[0,95/30,95/30,3]]){
    const {g,u,b,step,warning}=scene(0,1,'pulse',48)
    Object.assign(u,{x:b.x+8.6,y:b.y,slow,immune})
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

test('both Blade Tempest dashes can enter or escape a river attack before its contact tick',()=>{
  for(const follow of [true,false])for(const kind of ['sweep','pulse','slam'])for(const enter of [true,false]){
    const pit=Number(kind!=='sweep')
    const {g,u,b,step,warning}=scene(0,pit,kind,30,193)
    const z=b.impact,ticks=follow?6:12
    step(Math.round((z.at-g.time)*30)-ticks)
    Object.assign(u,{ranks:[1,1,1],x:z.x+(pit?1:-1)*(z.radius+(enter?1:-1)),y:z.y})
    const v=enter===!!pit?west:east
    if(follow){
      u.empowered=g.time+4
      g.attack(u,null,v)
    }else assert.ok(g.cast(u,1,v))
    assert.ok(u.tempestDash)
    const before=[g.time,g.seed,u.x,u.y,u.hp,u.tempestDash,z.index]
    const risk=warning()
    assert.deepEqual([g.time,g.seed,u.x,u.y,u.hp,u.tempestDash,z.index],before)
    assert.equal(!!risk,enter)
    if(enter){
      assert.ok(risk.entering&&!risk.inside)
      assert.equal(risk.at,z.at)
      assert.equal(risk.count,kind==='pulse'?5:1)
    }
    const hp=u.hp
    step(ticks)
    assert.equal(u.hp<hp,enter)
    if(enter)assert.deepEqual(risk.route,{x:u.x,y:u.y})
  }
})

test('a canceled dash drops its river entry, and a post-landing hold can reach the next pulse',()=>{
  const {g,u,b,step,warning}=scene(0,1,'pulse',48,193)
  const z=b.impact
  Object.assign(u,{ranks:[1,1,1],x:z.x+z.radius+1,y:z.y})
  assert.ok(g.cast(u,1,west))
  assert.ok(warning()?.entering)
  u.stun=g.time+.3
  assert.ok(!warning())
  step(15)
  assert.equal(u.hp,u.max)
  assert.ok(!u.tempestDash)

  const h=scene(0,1,'pulse',48,193)
  const zone=h.b.impact
  Object.assign(h.u,{ranks:[1,1,1],x:zone.x+zone.radius-1,y:zone.y})
  h.u.empowered=h.g.time+4
  h.g.attack(h.u,null,east)
  assert.ok(h.u.tempestDash)
  assert.ok(!h.warning())
  h.g.input.move=west
  const risk=h.warning()
  assert.ok(risk.inside&&!risk.entering&&risk.at>zone.at)
  h.step(Math.round((risk.at-h.g.time)*30)-1)
  assert.equal(h.u.hp,h.u.max)
  h.step(1)
  assert.ok(h.u.hp<h.u.max)
  assert.deepEqual(risk.route,{x:h.u.x,y:h.u.y})
})

test('Roar grounds a Nimbus rider on the first contact, even through a shield',()=>{
  for(const [offset,count,shield] of [[8.6,5,0],[8.6,5,700],[-3,5,0],[-8.5,0,0]]){
    const {g,u,b,step,warning}=scene(0,1,'pulse',48,167)
    const z=b.impact,dx=z.x-u.spawn.x,dy=z.y-u.spawn.y
    const ratio=offset/Math.hypot(dx,dy)
    Object.assign(u,{x:z.x+dx*ratio,y:z.y+dy*ratio,shield,shieldUntil:g.time+4})
    assert.ok(g.toggleRecall(u)&&g.toggleRecall(u))
    const before=[u.x,u.y,u.recall,u.nimbus.safe.x,u.nimbus.safe.y,g.time,g.seed]
    const risk=warning()
    assert.deepEqual([u.x,u.y,u.recall,u.nimbus.safe.x,u.nimbus.safe.y,g.time,g.seed],before)
    assert.equal(risk?.count??0,count)
    if(!count){
      step(Math.ceil((u.recall-g.time)*30))
      assert.equal(u.hp,u.max)
      assert.ok(u.landedAt)
      continue
    }
    assert.equal(risk.entering,offset>z.radius)
    const ticks=Math.round((risk.at-g.time)*30)
    step(ticks-1)
    assert.ok(u.nimbus)
    // Over a wall the contact point and the forced landing differ.
    const hit=g.monsterHit
    let contact,safe
    g.monsterHit=function(attacker,target,...args){
      if(target===u){
        contact={x:u.x,y:u.y}
        safe={...u.nimbus.safe}
      }
      return hit.call(this,attacker,target,...args)
    }
    assert.equal(warning().at,risk.at)
    step(1)
    assert.ok(!u.nimbus)
    assert.equal(u.hp===u.max,!!shield)
    g.monsterHit=hit
    assert.deepEqual(risk.route,contact)
    assert.deepEqual(safe,{x:u.x,y:u.y})
    step(87-ticks)
    assert.equal(g.practice.lastPit.hits,count)
  }
})

test('Roar counts windup and landing contacts but skips the airborne part of Lu Bu’s leap',()=>{
  // Age 3 ties takeoff to the first beat. Age 14 lands on beat two.
  for(const [age,toward,away,turn] of [[0,3,1],[3,3,0],[14,4,0],[30,5,0],
    [0,2,2,true],[3,1,1,true],[14,2,1,true],[30,2,2,true]])for(const dir of [-1,1]){
    const {g,u,b,step,warning}=scene(0,1,'pulse',48-age,123)
    Object.assign(u,{x:b.x+7-dir,y:b.y,ranks:[1,1,1]})
    assert.ok(g.cast(u,2,{x:dir,y:0,distance:4}))
    step(age)
    if(turn)g.input.move=dir<0?east:west
    const expected=dir<0?toward:away
    const risk=warning()
    assert.equal(risk?.count??0,expected)
    if(expected){
      const n=Math.round((risk.at-g.time)*30)
      step(n-1)
      assert.equal(u.hp,u.max)
      assert.equal(warning().at,risk.at)
      step(1)
      assert.ok(u.hp<u.max)
      assert.deepEqual(risk.route,{x:u.x,y:u.y})
      step(87-n)
    }else step(87)
    assert.equal(g.practice.lastPit.hits,expected)
  }
})

function aim(g,dir){
  const u=g.player,id=u.hero.id
  const slot=id===193||id===167?1:id===123?2:0
  Object.assign(g.input,{preview:dir,shape:shape(u.hero,slot),dashPath:dashGuide(g,u,slot,dir,true)})
  const hidden=new Set()
  const guide=id===193?tempestAim(g,hidden):id===537?thunderGuide(g,hidden)?.plan:
    id===166?chargeAim(g,dir,true):id===167?advanceAim(g,hidden):undefined
  return {slot,guide,preview:()=>riverAim(g,riverWarning(g),guide)}
}

test('aiming across the Roar boundary predicts the first contact point and all remaining hits',()=>{
  for(const id of [193,166,537,123,167])for(const dir of [-1,1]){
    const {g,u,b,step,warning}=scene(0,1,'pulse',48,id)
    const z=b.impact
    step(10)
    Object.assign(u,{ranks:[1,1,1],x:z.x+z.radius-dir,y:z.y})
    const v={x:dir,y:0,distance:4}
    const {slot,guide,preview}=aim(g,v)
    const before=[g.time,g.seed,u.hp,u.mana,u.x,u.y,z.index]
    const badge=preview()
    assert.deepEqual([g.time,g.seed,u.hp,u.mana,u.x,u.y,z.index],before)
    // In reach of Tyrant, Arthur only primes his next attack.
    if(id===166&&dir===1){
      assert.ok(!guide.path&&!badge)
      assert.ok(g.cast(u,slot,v))
      assert.ok(!u.chargeDash&&u.charge>g.time)
      continue
    }
    const expected=id===123?(dir<0?2:1):dir<0?5:0
    assert.equal(badge.state,expected?'danger':'clear')
    assert.equal(badge.labels[0],id===123?(dir<0?'On cast · Roar ×2 · 1.8s':'On cast · Roar · 0.17s'):
      expected?'On cast · Roar ×5 · 0.17s':'Clears Roar')
    g.input.preview=null
    assert.ok(g.cast(u,slot,v))
    const risk=warning()
    assert.equal(risk?.count??0,expected)
    if(expected){
      assert.deepEqual(risk.route,badge.point)
      const n=Math.round((risk.at-g.time)*30)
      step(n-1)
      // Thunderblaze can absorb the whole first pulse.
      assert.equal(g.practice.pitTrial.hits,0)
      step(1)
      assert.equal(g.practice.pitTrial.hits,1)
      assert.deepEqual(badge.point,{x:u.x,y:u.y})
      step(77-n)
    }else step(77)
    assert.equal(g.practice.lastPit.hits,expected)
  }
})

test('cancel, blocked casts, queued skills and disabled warnings hide the river aim badge',()=>{
  for(const id of [123,166,193,537,167]){
    const {g,u,b}=scene(0,1,'pulse',48,id)
    Object.assign(u,{ranks:[1,1,1],x:b.x+8.5,y:b.y})
    const v={...west,distance:4}
    const {preview}=aim(g,v)
    assert.ok(preview())
    for(const [obj,key,value] of [[g.input,'castError','Blocked'],[g.input,'cancel',true],
      [g.settings,'shotWarnings',false],[u,'silence',g.time+.2],[g.input,'preview',null]]){
      const saved=obj[key]
      obj[key]=value
      assert.ok(!preview(),id+' '+key)
      obj[key]=saved
    }
    u.mana=0
    if(u.hero.cost[0])assert.ok(!aim(g,v).preview())
  }
})

test('staff and charged strikes cross the Roar boundary before their attack lands',()=>{
  for(const id of [167,166])for(const dir of [-1,1]){
    const {g,u,b,step,warning}=scene(0,1,'pulse',48,id)
    const z=b.impact
    step(10)
    Object.assign(u,{x:z.x+z.radius-dir,y:z.y})
    const target=g.add(1,'minion',{x:u.x+dir*4,y:u.y},5000,1,1)
    g.bot=()=>{}
    if(id===167)u.empowered=g.time+4
    else u.charge=g.time+4
    g.attack(u,target)
    assert.ok(u.staffDash||u.chargeDash)
    const risk=warning()
    assert.equal(risk?.count??0,dir<0?5:0)
    target.life++
    assert.equal(!!warning(),dir>0)
    target.life--
    u.stun=g.time+.1
    assert.equal(!!warning(),dir>0)
    u.stun=0
    step(5)
    if(risk)assert.deepEqual(risk.route,{x:u.x,y:u.y})
    assert.equal(u.hp<u.max,dir<0)
    step(72)
    assert.equal(g.practice.lastPit.hits,dir<0?5:0)
  }
})

test('the vault takes one late Roar hit and a held stick can walk back into two more',()=>{
  for(const reverse of [false,true])for(const held of [false,true]){
    const {g,u,b,step,warning}=scene(0,1,'pulse',48,167)
    const z=b.impact
    g.bot=()=>{}
    g.settings.autoAttack=false
    step(11)
    Object.assign(u,{x:z.x+z.radius-1,y:z.y})
    if(reverse)g.units.unshift(...g.units.splice(g.units.indexOf(b),1))
    if(held)g.input.move=west
    const blocker=g.add(1,'minion',{x:u.x+1.7,y:u.y},5000,0,1)
    const {guide,preview}=aim(g,east)
    assert.equal(guide.target,blocker)
    const badge=preview(),expected=held?3:1
    assert.equal(badge.labels[0],held?'On cast · Roar ×3 · 0.13s':'On cast · Roar · 0.13s')
    guide.path.stop={at:g.time+dt}
    assert.equal(preview(),undefined)
    g.input.preview=null
    assert.ok(g.cast(u,1,east))
    const risk=warning()
    assert.equal(risk.count,expected)
    assert.deepEqual(risk.route,badge.point)
    step(3)
    assert.ok(u.leap)
    assert.equal(warning().count,expected)
    if(reverse)assert.deepEqual(risk.route,{x:u.x,y:u.y})
    step(1)
    if(!reverse)assert.deepEqual(risk.route,{x:u.x,y:u.y})
    assert.equal(g.practice.pitTrial.hits,1)
    step(72)
    assert.equal(g.practice.lastPit.hits,expected)
  }
})

test('Tempest drills use the same centered zones and contact ticks in either pit',()=>{
  for(const pit of [0,1])for(const [kind,radius,ticks] of [['pulse',6,[33,49,65,81,97,113]],['slam',5,[26]]]){
    const {g,u,b,step,warning}=scene(2,pit,kind)
    const z=b.impact
    assert.deepEqual([z.x,z.y,z.radius,z.count],[b.x,b.y,radius,ticks.length])
    assert.equal(b.action,kind==='pulse'?'Spell2':'Spell1')
    let elapsed=0
    for(const tick of ticks){
      step(tick-elapsed-1)
      assert.equal(warning().at,(30+tick)/30)
      const hp=u.hp
      step(1)
      assert.ok(u.hp<hp)
      elapsed=tick
    }
    assert.equal(g.practice.lastPit.hits,ticks.length)
    assert.equal(g.practice.lastPit.dodged,0)
    assert.ok(!warning())
  }
})

test('Thunder marks the cast position for 42 ticks or 43 with Primal Bond',()=>{
  for(const bonded of [true,false])for(const pit of [0,1]){
    const {g,u,b,step,warning}=scene(1,pit,'counter',0)
    if(bonded)u.primalUntil=1.2
    step(30)
    const z=b.retaliation
    assert.equal(z.radius,bonded?3.12:2.4)
    assert.equal(warning().name,'Thunder')
    assert.equal(warning().zone,z)
    assert.equal(z.at,(bonded?73:72)/30)
    assert.match(pitGuide(g,b,pit),/counter casting/)
    assert.ok(!b.impact)
    u.y+=2.6
    step(bonded?42:41)
    assert.equal(!!warning(),bonded)
    const before=u.hp
    step(1)
    assert.equal(u.hp<before,bonded)
    assert.equal(g.practice.lastPit.dodged,bonded?0:1)
    assert.ok(!u.pitSunder&&!u.pitWeakness&&!warning())
  }
})

test('Tempest true damage ignores physical immunity but respects shields and invulnerability',()=>{
  for(const [kind,ticks,power] of [['slam',26,856],['pulse',33,256.8]]){
    for(const blocked of [false,true]){
      const {g,u,step,warning}=scene(2,1,kind)
      step(ticks-1)
      Object.assign(u,{immune:20,invulnerable:blocked?20:0,shield:100,shieldUntil:9})
      const hp=u.hp
      assert.equal(!!warning(),!blocked)
      if(!blocked){
        const [hit]=incomingHits(g,u,true)
        assert.equal(hit.pure,true)
        assert.equal(hit.stun,kind==='slam')
        const [event]=projectIncoming(g,u,[hit])
        assert.ok(Math.abs(event.hp-(hp+100-power))<1e-6)
      }
      step(1)
      assert.equal(u.shield,blocked?100:0)
      assert.ok(Math.abs(u.hp-(blocked?hp:hp+100-power))<1e-6)
      assert.equal(u.stun>g.time,!blocked&&kind==='slam')
    }
  }
})
