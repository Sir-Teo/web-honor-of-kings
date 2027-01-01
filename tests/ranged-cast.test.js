import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes,action} from '../web/heroes.js'
import {playableClip} from '../web/models.js'
import {castPose,recoverableCast} from '../web/cast-motion.js'
import {runSeconds} from '../web/locomotion.js'
import {movingCasts} from '../web/assets/hero-transitions.js'

function cast(id,i,aim={x:1,y:0},speed=0,start=0){
  const g=new Match(heroes.find(h=>h.id===id))
  g.time=start
  g.bot=()=>{}
  const u=g.player
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],level:4})
  if(speed)u.bonus={speed}
  Object.assign(g.heroes[5],{x:56,y:50})
  assert.ok(g.cast(u,i,aim),id+' slot '+i)
  const name=u.action
  const load=key=>playableClip(id,key,JSON.parse(readFileSync(new URL('../web/assets/'+id+'-'+key.toLowerCase()+'.json',import.meta.url))))
  const clip=load(name)
  const first=action(u.hero,0)
  const m={clips:{[first]:load(first),[name]:clip}}
  for(const pair of Object.values(movingCasts[id]||{}))for(const branch of pair)m.clips[branch]=load(branch)
  const pose=(t,reduced=false)=>castPose(u,m,t<u.busy?u.action:u.moving?'Run':'Idle',t,reduced)
  return {g,u,clip,pose}
}

test('all 43 recoverable casts sample the APK clock through recovery without extending busy',()=>{
  let count=0
  for(const {id} of heroes)for(let i=0;i<3;i++){
    if(!recoverableCast(id,i))continue
    const {u,clip,pose}=cast(id,i)
    const length=(clip.rows.length-1)/clip.rate
    const duration=u.castMotion.duration
    const recovery=id===118?[.266,0,.266][i]:id===174&&i===1?0:id===184&&i===1?.8:id===110?.5:id===114?(i?.4:0):id===153?.3:id===129?[null,.39,.8][i]:id===123?[.966,.3][i]:id===152?[.5,.528,.5][i]:id===193?[.4,.6,.066][i]:id===166?[null,.03,.95][i]:id===109?[.55,.366,.3][i]:id===106?[.466,.466,.066][i]:id===142?[.35,.3][i]:id===112?[.3,.4,.2][i]:id===169?[null,.6,.7][i]:null
    assert.equal(u.busy,recovery??(id===117?(i?.924:.264):id===105?.6:id===174&&i===0?.75:id===174&&i===2?.8:.65))
    assert.ok(duration>u.busy,id+' '+u.action+' duration '+duration)
    assert.ok(Number.isFinite(duration))
    assert.equal(pose(u.busy+.01).name,id===166&&i===1?'Spell2_Idle':u.action)
    if(id===105){
      assert.equal(pose(.4).elapsed,27/30)
      assert.equal(pose(.6).elapsed,40/30)
    }else if(id===114&&i===1){
      assert.equal(duration,.8)
      assert.equal(pose(.3).elapsed*clip.rate,14)
    }else if(id===117&&i===1){
      assert.equal(clip.rows.length,51)
      assert.equal(pose(.726).elapsed*clip.rate,21)
      assert.ok(pose(.7).elapsed*clip.rate<21)
    }else if(id===153&&i===1){
      assert.equal(duration,.7)
      assert.ok(Math.abs(pose(.1).elapsed*clip.rate-7)<1e-6)
    }else if(id===166&&i===2){
      assert.equal(duration,2)
      assert.ok(Math.abs(pose(.35).elapsed*clip.rate-11)<1e-6)
    }else if(id===142||id===169||id===184&&i===1){
      assert.equal(duration,id===142?(i===0?1.066:1):i===1?1.5:1.2)
      const release=id===169?(i===1?.25:.3):.2
      assert.equal(pose(release).elapsed,release)
      assert.ok(Math.abs(pose(duration-1e-6).elapsed-length)<1e-5)
    }else if(id===118&&i!==1){
      assert.equal(duration,i===0?.866:1.166)
      assert.equal(pose(.066).elapsed,0)
      assert.equal(pose(.166).elapsed*clip.rate,i===0?4:3)
      assert.equal(pose(.266).elapsed*clip.rate,i===0?8:6)
      assert.ok(Math.abs(pose(duration-1e-6).elapsed-length)<1e-5)
    }else if(id===109){
      assert.equal(duration,[1.3,2,1.1][i])
      assert.ok(Math.abs(pose([.35,.266,.1][i]).elapsed*clip.rate-[14,9,3][i])<1e-6)
    }else if(id===106&&i===0){
      assert.equal(duration,1.2)
      assert.ok(Math.abs(pose(.266).elapsed*clip.rate-13)<1e-6)
    }else if(id===106&&i===2){
      assert.equal(duration,1.4)
      assert.equal(pose(.066).elapsed,0)
      assert.ok(Math.abs(pose(.733).elapsed-length/2)<1e-6)
    }else if(id===123){
      assert.equal(duration,[1.066,1.1][i])
      if(i===0)assert.ok(Math.abs(pose(.666).elapsed*clip.rate-17)<1e-6)
    }else if(id===152&&i===2){
      assert.equal(duration,1)
      assert.equal(pose(.2).elapsed,.2)
      assert.equal(pose(.8).elapsed,.8)
    }else if(id===112&&i===0){
      assert.ok(Math.abs(pose(.1).elapsed*clip.rate-9)<1e-6)
      assert.ok(Math.abs(pose(.2).elapsed*clip.rate-12)<1e-6)
    }else if(id===112&&i===1){
      assert.ok(Math.abs(pose(.1).elapsed*clip.rate-9)<1e-6)
      assert.ok(Math.abs(pose(.2).elapsed*clip.rate-18)<1e-6)
      assert.ok(Math.abs(pose(.3).elapsed*clip.rate-21)<1e-6)
    }else if(id===174&&i===0){
      assert.equal(pose(.66).elapsed,1)
    }else if(id===174&&i===2){
      assert.equal(pose(.3).elapsed,.3)
      assert.equal(pose(.8).elapsed,1.2)
    }else if(id===129&&i>0){
      assert.ok(Math.abs(pose(i===1?.264:.528).elapsed*clip.rate-(i===1?7:14))<1e-6)
    }else if(id===193){
      assert.equal(duration,[1.2,1.3,1.5][i])
      assert.ok(Math.abs(pose([.1,.5,1][i]).elapsed*clip.rate-[5,13,30][i])<1e-6)
    }else assert.ok(Math.abs(pose(duration/2).elapsed-length/2)<1e-6)
    const charged=id===114&&i===0
    assert.equal(pose(duration-.08).base,charged?'Spell1_idle':'Idle')
    if(charged)assert.equal(pose(duration).name,'Spell1_idle')
    else assert.equal(pose(duration),undefined)
    count++
  }
  assert.equal(count,43)
})

test('idle casters retire their own animation on its final tick, even off camera',()=>{
  for(const start of [0,458/30])for(const [id,i,ticks] of [[169,1,45],[169,2,36],[184,1,45],[193,0,36],[193,1,39],[193,2,45],
    [114,0,26],[118,1,24],[166,1,30],[174,1,45],[112,2,30]]){
    const {g,u}=cast(id,i,undefined,0,start)
    const name=id+' spell '+(i+1)
    for(let j=1;j<ticks;j++)g.tick(1/30)
    assert.ok(u.castMotion,name)
    g.tick(1/30)
    assert.equal(u.castMotion,null,name)
  }
})

test('walking during the fan throw preserves the release bearing then hands off to the current stride',()=>{
  const {u,g,pose}=cast(106,0)
  g.input.move={x:0,y:-1}
  for(let n=0;n<7;n++)g.tick(1/30)
  assert.equal(u.fan.x,undefined)
  g.tick(1/30)
  assert.ok(u.y<50&&u.fan.dx===1&&u.fan.x!=null)
  assert.equal(pose(g.time).yaw,Math.PI/2)
  g.tick(.1-1/30);g.tick(.08)
  const midway=pose(g.time)
  assert.ok(Math.abs(midway.weight-.5)<1e-6)
  assert.ok(Math.abs(midway.yaw-3*Math.PI/4)<1e-6)
  assert.equal(midway.baseTime,runSeconds(u))
  assert.equal(pose(g.time,true).name,'Run')
  g.input.move={x:0,y:0}
  g.tick(.1)
  assert.equal(pose(g.time),undefined)
  assert.equal(u.castMotion,null)
})

test('songs keep playing while moving, storm yields to a step, combat can interrupt both',()=>{
  for(const [id,i,duration] of [[184,0,3],[184,2,5],[152,2,1]]){
    const {u,g,pose}=cast(id,i)
    assert.equal(u.castMotion.duration,duration)
    g.input.move={x:0,y:-1}
    for(let n=0;n<10;n++)g.tick(.1)
    assert.equal(!!pose(g.time),id===184)
    g.attack(u,g.heroes[5])
    assert.ok(u.action.startsWith('Atk'))
    assert.equal(pose(g.time),undefined)
  }
})

test('a new cast replaces a tail, and control or recall cannot replay an interrupted cast',()=>{
  for(const prop of ['stun','recall','moonUntil','hp']){
    const {u,g,pose}=cast(152,2)
    g.tick(.8)
    assert.equal(pose(g.time).name,'Spell3')
    assert.ok(g.cast(u,0))
    assert.equal(pose(g.time).name,'Spell1')
    u[prop]=prop==='hp'?0:2
    g.tick(.1)
    assert.equal(u.castMotion,null)
  }
})

test('charm faces its chosen hero and steerable abilities keep their own pose clocks',()=>{
  const {pose}=cast(109,1,{x:0,y:-1})
  assert.equal(pose(.05).yaw,Math.PI/2)
  for(const [id,i] of [[142,2],[153,2],[169,0]])assert.equal(cast(id,i).u.castMotion,null)
})

test('Oak Bolt keeps the draw and recovery at the launch speed through all six tiers',()=>{
  for(let tier=0;tier<=5;tier++){
    const {g,u,clip,pose}=cast(174,0,{x:1,y:0},40*tier)
    const rate=1+.2*tier
    assert.equal(u.oak.rate,rate)
    assert.equal(u.castMotion.duration,1.6/rate)
    assert.ok(Math.abs(pose(u.oak.release).elapsed*clip.rate-30)<1e-6)
    u.bonus={speed:0}
    for(let i=0;i<Math.ceil(u.busy*30)+4;i++)g.tick(1/30)
    assert.ok(g.time>u.busy&&!u.oak)
    assert.ok(Math.abs(pose(g.time).elapsed-(1+1.5*(g.time*rate-.66)/.94))<1e-6)
    assert.equal(pose(g.time).yaw,Math.PI/2)
    g.attack(u,g.heroes[5])
    assert.equal(pose(g.time),undefined)
  }
})

test('silencing the draw or losing the vault target before contact cancels the animation',()=>{
  const bolt=cast(174,0)
  bolt.u.silence=1
  bolt.g.tick(.05)
  assert.equal(bolt.u.castMotion,null)
  assert.equal(bolt.u.oak,null)
  assert.equal(bolt.g.oakBolts.length,0)
  const leap=cast(174,2)
  leap.g.heroes[5].life++
  leap.g.tick(.05)
  assert.equal(leap.u.castMotion,null)
  assert.equal(leap.u.vault,null)
  assert.ok(leap.u.busy<=leap.g.time)
  assert.equal(leap.u.indomitable,0)
})

test('a step blends out Protecting Winds without ending the buff or restarting the cast',()=>{
  const {g,u,pose}=cast(174,1)
  g.input.move={x:0,y:-1}
  g.tick(1/30)
  g.tick(.08)
  assert.equal(pose(g.time).base,'Run')
  assert.equal(pose(g.time,true).name,'Run')
  assert.ok(Math.abs(pose(g.time).weight-.5)<1e-6)
  g.input.move={x:0,y:0}
  g.tick(.1)
  assert.ok(u.winds>g.time)
  assert.equal(u.castMotion,null)
  assert.equal(pose(g.time),undefined)
})

test('Liu Shan keeps one charged cycle across turns and yields to the spin after casting',()=>{
  const {g,u,pose}=cast(114,0)
  g.input.move={x:-1,y:0}
  for(let i=0;i<3;i++)g.tick(1/30)
  assert.equal(pose(g.time).base,'Spell1_run')
  assert.equal(pose(g.time,true).name,'Spell1_run')
  for(let i=0;i<35;i++)g.tick(1/30)
  assert.equal(pose(g.time).name,'Spell1_run')
  assert.ok(Math.abs(pose(g.time).elapsed-12/30)<1e-7)
  g.input.move={x:0,y:0}
  g.tick(1/30)
  assert.equal(pose(g.time).name,'Spell1_idle')
  assert.ok(Math.abs(pose(g.time).elapsed-13/30)<1e-7)
  assert.ok(g.cast(u,2))
  assert.ok(g.cast(u,1))
  assert.equal(u.castMotion.action,'Spell2')
  for(let i=0;i<21;i++)g.tick(1/30)
  assert.equal(u.castMotion,null)
  assert.equal(u.mechSpin.count,1)
})

test('a slam can release into walking after contact and a new cast replaces its recovery',()=>{
  const {g,u}=cast(114,0)
  const target=g.heroes[5]
  target.x=53
  for(let i=0;i<21;i++)g.tick(1/30)
  g.attack(u,target)
  assert.equal(u.castMotion.action,'Spell1_atk')
  const clip=playableClip(114,'Spell1_atk',JSON.parse(readFileSync(new URL('../web/assets/114-spell1_atk.json',import.meta.url))))
  const pose=()=>castPose(u,{clips:{Spell1_atk:clip}},u.action,g.time)
  g.input.move={x:0,y:1}
  for(let i=0;i<14;i++)g.tick(1/30)
  assert.equal(u.moving,false)
  assert.equal(pose().yaw,Math.PI/2)
  g.tick(1/30)
  assert.ok(Math.abs(pose().elapsed*30-20)<1e-7)
  for(let i=0;i<2;i++)g.tick(1/30)
  assert.equal(u.moving,true)
  assert.equal(pose().base,'Run')
  assert.ok(target.launchedUntil>g.time)
  assert.ok(g.cast(u,1))
  assert.equal(u.castMotion.action,'Spell2')
})

test('movement changes the Whirling Strike pose once without replaying the shield sweep',()=>{
  const {u,g,pose}=cast(166,1)
  assert.equal(pose(.1).name,'Spell2_Idle')
  const end=u.whirlUntil
  g.input.move={x:1,y:0}
  g.tick(.7)
  assert.equal(pose(g.time).name,'Spell2')
  assert.equal(pose(g.time).elapsed,.7)
  g.input.move={x:0,y:0}
  g.tick(.1)
  assert.equal(pose(g.time).name,'Spell2_Idle')
  assert.ok(Math.abs(pose(g.time).elapsed-.8)<1e-7)
  u.charge=u.valiantUntil=3
  assert.equal(pose(.95).base,'Spell1_Idle')
  assert.equal(pose(1).name,'Spell1_Idle')
  assert.equal(pose(1.2).name,'Spell1_Idle')
  assert.equal(pose(4),undefined)
  assert.equal(u.whirlUntil,end)
})

test('Garuda only resumes a barrage when it is still active and the other spell has released',()=>{
  const {u,g,pose}=cast(110,1)
  g.input.move={x:1,y:0}
  g.tick(.25)
  assert.equal(pose(g.time).name,'Spell2_Run')
  g.tick(.55)
  assert.equal(pose(g.time).name,'Spell2_Run')
  assert.ok(g.cast(u,2))
  assert.ok(g.cast(u,0))
  g.tick(.3)
  assert.equal(pose(g.time).name,'Spell1_Run')
  g.tick(.4)
  assert.ok(u.volley)
  assert.equal(u.castMotion,null)
})

test('Burst Ram arrives before steering and blends to the primed heavy run without restarting',()=>{
  const {u,g,pose}=cast(105,0)
  const goal=u.sweepDash.to
  u.ramHits=2
  g.input.move={x:0,y:1}
  for(let i=0;i<12;i++)g.tick(1/30)
  assert.equal(u.sweepDash,null)
  assert.deepEqual({x:u.x,y:u.y},goal)
  assert.equal(pose(g.time).yaw,Math.PI/2)
  g.tick(1/30)
  assert.ok(u.y>goal.y)
  const midway=pose(g.time+.08)
  assert.equal(midway.base,'Run_Suit')
  assert.ok(Math.abs(midway.weight-.5)<1e-6)
  assert.ok(Math.abs(midway.yaw-Math.PI/4)<1e-5)
  assert.equal(pose(g.time+.08,true).name,'Run_Suit')
  g.tick(.17)
  assert.equal(u.castMotion,null)
})

test('held attack follows each ranged cast on its first eligible tick and respects an existing attack cooldown',()=>{
  for(const [id,slot,ticks] of [[112,0,9],[112,1,12],[112,2,6],[169,1,18],[169,2,21],[118,0,8],[118,2,8],[142,0,11],[142,1,9]]){
    for(const blocked of [false,true]){
      const {g,u}=cast(id,slot)
      g.wave=Infinity
      g.defend=()=>{}
      g.input.attack=true
      const shot=g.timeShots[0]
      if(blocked)u.next=.9
      const due=blocked?27:ticks
      for(let i=1;i<due;i++)g.tick(1/30)
      assert.ok(u.attackAt==null)
      g.tick(1/30)
      assert.equal(u.attackAt,due/30)
      if(id===118)assert.equal(shot.drawing,false)
      assert.equal(u.action,id===112?'Atk3':'Atk1')
    }
  }
})
