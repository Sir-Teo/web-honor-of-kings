import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {beginCharge} from '../web/ying.js'
import {trackCharge} from '../web/ying-timing.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {travelPose,runSeconds} from '../web/locomotion.js'
import {yingFollowThrough,yingFraming,yingPose,yingClips} from '../web/ying-motion.js'
import {animate,instantiate,layeredPose,playableClip} from '../web/models.js'
import {Vector3,Texture} from '../web/lib/three.module.min.js'

const asset=name=>playableClip(538,name,JSON.parse(readFileSync('web/assets/538-'+name.toLowerCase()+'.json')))
const clips=Object.fromEntries([...yingClips,'Idle','Idle_Rest','Idle_Rest01','Spell1','Atk1','Atk2','Atk3'].map(name=>[name,asset(name)]))
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
function duel(){
  const g=new Match(heroes.find(h=>h.id===538)),u=g.player,v=g.heroes[5]
  Object.assign(u,{x:50,y:50,moving:true,runYaw:0})
  Object.assign(v,{x:52,y:50})
  return {g,u,v}
}

test('running and stationary spear poses hold on the damage tick, including between display frames',()=>{
  for(const moving of [true,false])for(const speed of [0,120,200]){
    const {g,u,v}=duel()
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    u.bonus.speed=speed
    for(const [i,hit] of [5,6,9].entries()){
      Object.assign(u,{x:50,y:50,moving,runYaw:0})
      if(moving)g.input.move={x:0,y:1}
      g.attack(u,v)
      const before=v.hp,action=u.action,dt=1/30
      const pose=()=>yingPose(u,{clips},action,g.time,g.time+dt*.99)
      const frame=()=>pose().elapsed*clips[pose().name].rate
      while(g.time+dt<u.swingMotion.contact)g.tick(dt)
      assert.equal(v.hp,before)
      assert.ok(frame()<=hit+1e-6)
      g.tick(dt)
      assert.ok(v.hp<before)
      assert.equal(pose().name,'Atk'+(i+1)+(moving?'_Run':''))
      near(pose().yaw,Math.PI/2)
      near(frame(),hit)
      g.tick(dt)
      assert.ok(frame()>hit)
      if(moving)assert.ok(pose().yaw<Math.PI/2)
      g.time=u.next
    }
  }
})

test('moving Ying lands all three attacks at the same frames as stationary strikes',()=>{
  const {g,u,v}=duel()
  for(const [i,hit] of [5,6,9].entries()){
    g.attack(u,v)
    const at=g.shots.at(-1).meleeAt
    u.face={x:0,y:1}
    const pose=yingPose(u,{clips},u.action,at)
    assert.equal(pose.name,'Atk'+(i+1)+'_Run')
    near(pose.elapsed*clips[pose.name].rate,hit)
    near(pose.yaw,Math.PI/2)
    const end=yingPose(u,{clips},u.action,u.busy-.000001)
    near(Math.round(end.elapsed*30),clips[end.name].rows.length-1)
    assert.ok(Math.abs(end.yaw)<.001)
    g.time=u.next
  }
})

test('Ying steps out of each standing strike at the APK running offset, including on reverse seeks',()=>{
  const {g,u,v}=duel()
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  beginRecording(g)
  const samples=[]
  const sample=()=>{
    captureFrame(g)
    const pose=yingPose(u,{clips},u.action,g.time)
    samples.push([g.time,pose])
    return pose
  }
  for(const [i,offset] of [.263,.34,.39].entries()){
    Object.assign(u,{x:50,y:50,moving:false})
    g.input.move={x:0,y:0}
    g.attack(u,v)
    const {busy,next,action}=u
    assert.equal(action,'Atk'+(i+1))
    while(g.time<u.swingMotion.contact)g.tick(1/30)
    assert.equal(sample().name,action)
    g.input.move={x:0,y:1}
    g.tick(1/30)
    const first=sample(),last=clips[action+'_Run'].rows.length-1
    assert.equal(first.name,action+'_Run')
    near(first.elapsed*30,last*offset)
    near(first.yaw,Math.PI/2)
    g.tick((u.swingMotion.poseEnd-g.time)/2)
    const middle=sample()
    near(middle.elapsed*30,last*(1+offset)/2)
    near(middle.yaw,Math.PI/4)
    const end=yingPose(u,{clips},action,g.time,u.swingMotion.poseEnd+.01)
    assert.ok(end.once)
    near(end.elapsed*30,last)
    near(end.yaw,0)
    assert.equal(u.busy,busy)
    assert.equal(u.next,next)
    g.time=next
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,expected] of samples.reverse()){
    seek(t,0)
    const actual=yingPose(game.player,{clips},game.player.action,t)
    assert.equal(actual.name,expected.name)
    near(actual.elapsed,expected.elapsed)
    near(actual.yaw,expected.yaw)
  }
})

test('starting movement during windup preserves the contact tick before switching to the run',()=>{
  for(const speed of [0,120,200]){
    const {g,u,v}=duel()
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    u.moving=false
    u.bonus.speed=speed
    g.attack(u,v)
    g.input.move={x:0,y:1}
    while(g.time<u.swingMotion.contact)g.tick(1/30)
    const pose=()=>yingPose(u,{clips},u.action,g.time,g.time+.03)
    assert.equal(u.swingMotion.step,u.swingMotion.landed)
    assert.equal(pose().name,'Atk1')
    near(pose().elapsed*30,5)
    near(pose().yaw,Math.PI/2)
    g.tick(1/30)
    assert.equal(pose().name,'Atk1_Run')
    assert.ok(pose().elapsed*30>38*.263)
    assert.ok(pose().yaw<Math.PI/2)
  }
})

test('Peacemaker tracks movement relative to the enemy while keeping the attack heading',()=>{
  const {g,u,v}=duel()
  Object.assign(u,{stacks:1,willUntil:5})
  g.attack(u,v)
  for(const [angle,step] of [[0,'Run'],[Math.PI/2,'Left'],[-Math.PI/2,'Right'],[Math.PI,'Back']]){
    u.runYaw=u.yingAim+angle
    const pose=yingPose(u,{clips},u.action,.2)
    assert.equal(pose.name,'Spell4_'+step)
    near(pose.yaw,Math.PI/2)
  }
})

test('Peacemaker blends neighboring directions on the same frame through both spins',()=>{
  const u={attackAt:0,busy:.68,yingAim:.9,moving:true}
  for(const [angle,side,base] of [[1,'Left','Run'],[3,'Left','Back'],[-3,'Right','Back'],[-1,'Right','Run']]){
    u.runYaw=u.yingAim+angle*Math.PI/4
    for(const f of [.1,.4,.6,.9]){
      const pose=yingPose(u,{clips},'Spell4_Run',f*u.busy)
      assert.equal(pose.name,'Spell4_'+side)
      assert.equal(pose.base,'Spell4_'+base)
      near(pose.weight,.5)
      near(pose.yaw,u.yingAim)
      near(pose.baseTime*30,pose.elapsed*30)
      near(pose.elapsed*30,(f*2%1)*24)
    }
  }
  u.runYaw=u.yingAim+Math.atan(.25)
  near(yingPose(u,{clips},'Spell4_Run',.1).weight,.2)
})

test('both Ying meshes stay continuous across diagonal angles and the second turn',()=>{
  for(const id of ['538','538-detail']){
    const {nodes,parts}=JSON.parse(readFileSync('web/assets/'+id+'.json'))
    const m=instantiate(nodes,parts,new Texture(),null,null,true)
    m.clips=clips
    const sample=(runYaw,t)=>{
      const u={attackAt:0,busy:1,moving:true,yingAim:0,runYaw}
      const pose=yingPose(u,m,'Spell4_Run',t)
      if(pose.base)layeredPose(m,clips[pose.base],clips[pose.name],pose)
      else animate(m,clips[pose.name],pose.elapsed)
      m.updateMatrixWorld(true)
      return m.children.filter(c=>c.isSkinnedMesh).flatMap(mesh=>
        Array.from({length:mesh.geometry.attributes.position.count},(_,j)=>mesh.getVertexPosition(j,new Vector3())))
    }
    const rms=(a,b)=>Math.sqrt(a.reduce((s,v,j)=>s+v.distanceToSquared(b[j]),0)/a.length)
    for(let k=0;k<8;k++){
      const yaw=k*Math.PI/4
      assert.ok(rms(sample(yaw,.5-1e-6),sample(yaw,.5))<.012,id+' spin '+k)
      assert.ok(rms(sample(yaw-.0001,.2),sample(yaw+.0001,.2))<.001,id+' angle '+k)
    }
  }
})

test('Devastation and Wildfire sample contact and recovery frames at both attack speeds',()=>{
  for(const speed of [0,100])for(const stacks of [2,3]){
    const {g,u,v}=duel()
    Object.assign(u,{stacks,willUntil:5,baseSpeed:speed})
    g.attack(u,v)
    const pose=at=>yingPose(u,{clips},u.action,at/(1+speed/200))
    const hits=stacks===2?[[.1,2],[.4,8],[.8,22]]:[[1,30]]
    for(const [at,frame] of hits)near(pose(at).elapsed*30,frame)
    u.moving=false
    assert.equal(pose(stacks===2?.96:1.22).name,stacks===2?'Spell5_Idle01':'Spell6_1')
    assert.equal(spearInterrupted(u),true)
  }
})

function spearInterrupted(u){
  return ['Stun','Dead','Spell2_Run01','Spell3_1'].every(name=>!yingPose(u,{clips},name,.1))
}

test('combat stance can stop, resume and return to relaxed movement',()=>{
  const u={attackAt:0},m={last:'Run01',since:0,clips}
  const name=(a,t)=>yingPose(u,m,a,t).name
  assert.equal(name('Idle',1),'Run_Idle')
  assert.equal(name('Run',3.1),'Run_Rest')
  Object.assign(m,{last:'Run_Idle',since:1})
  assert.equal(name('Run',1.1),'Run01')
  assert.equal(name('Idle',2.3),'Idle01')
  m.last='Idle01'
  assert.equal(name('Idle',3.1),'Idle01_Up')
  Object.assign(m,{last:'Idle01_Up',since:3.1})
  assert.equal(name('Idle',4.3),'Idle')
})

test('Cloudchaser follows the controller exit and action clock across movement changes and seeks',()=>{
  const {g,u}=duel()
  u.ranks=[1,1,1]
  beginRecording(g)
  beginCharge(g,u)
  const pose=(u,t)=>yingPose(u,{clips},'Spell2_Run01',t)
  const samples=[]
  for(const [t,moving] of [[0,true],[.075,true],[.84,true],[.85,true],[1.1,true],
      [1.3,false],[1.375,true],[1.45,true],[1.6,false],[1.8,false],[2,true],[2.25,true],[2.3,true],[2.99,true]]){
    g.time=t
    u.moving=moving
    trackCharge(u,t)
    captureFrame(g)
    samples.push([t,pose(u,t)])
  }
  const sample=t=>samples.find(([at])=>at===t)[1]
  near(sample(.075).weight,.5)
  assert.equal(sample(.84).name,'Spell2_Run01')
  assert.equal(sample(.85).name,'Spell2')
  near(sample(.85).elapsed,0)
  near(sample(1.1).elapsed,.2)
  assert.equal(sample(1.375).base,'Idle01')
  near(sample(1.375).weight,.5)
  near(sample(1.45).weight,.75)
  assert.equal(sample(1.8).name,'Idle01')
  assert.equal(sample(2.25).name,'Spell2')
  near(sample(2.25).elapsed,1.12)
  assert.equal(sample(2.3).name,'Spell2_1')
  near(sample(2.3).elapsed,0)
  near(sample(2.99).elapsed,.69)
  assert.ok(sample(2.99).once)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,expected] of samples.reverse()){
    seek(t,0)
    const actual=pose(game.player,t)
    assert.equal(actual.name,expected.name)
    near(actual.elapsed,expected.elapsed)
    near(actual.weight??1,expected.weight??1)
  }
})

test('stationary Cloudchaser keeps both feet grounded and releases to a full sweep',()=>{
  const {g,u}=duel()
  Object.assign(u,{chargingAt:0,moving:false,ranks:[1,1,1]})
  const charge=t=>yingPose(u,{clips},'Spell2_Run01',t)
  for(const id of ['538','538-detail']){
    const {nodes,parts}=JSON.parse(readFileSync('web/assets/'+id+'.json'))
    const model=instantiate(nodes,parts,new Texture(),null,null,true)
    for(const t of [0,.25,1.5,2.3,2.99]){
      const pose=charge(t)
      assert.equal(pose.name,'Idle01')
      near(pose.elapsed,t*.8)
      animate(model,clips[pose.name],pose.elapsed)
      model.updateMatrixWorld(true)
      for(const side of ['L','R']){
        const foot=model.getObjectByName('Bip001 '+side+' Foot')
        const height=foot.matrixWorld.elements[13]
        assert.ok(height>.09&&height<.19,id+' foot height '+height)
      }
    }
  }
  g.time=1.5
  assert.ok(g.cast(u,1,{x:1,y:0}))
  for(let frame=0;frame<=6;frame++){
    near(30*yingPose(u,{clips},u.action,g.time+frame/42).elapsed,frame)
  }
  const pose=yingPose(u,{clips},u.action,g.time+.425)
  assert.equal(pose.name,'Spell2_2')
  near(pose.elapsed*30,.425*42)
  const rest={clips,last:'Spell2_2'}
  near(30*yingPose(u,rest,'Idle',g.time+1).elapsed,42)
  assert.equal(yingPose(u,rest,'Idle',g.time+1.3),undefined)
  assert.equal(yingPose(u,{clips,last:'Run'},'Idle',g.time+1),undefined)
  near(pose.yaw,Math.PI/2)
})

test('stationary Peacemaker samples the same four sweeps at every attack speed',()=>{
  for(const speed of [0,100]){
    const {g,u,v}=duel()
    Object.assign(u,{stacks:1,willUntil:5,baseSpeed:speed,moving:false})
    g.attack(u,v)
    for(const i of [0,1,2,3]){
      const pose=yingPose(u,{clips},u.action,i*.25/(1+speed/200))
      assert.equal(pose.name,'Spell4_Idle')
      near(pose.elapsed*30,i*8)
    }
  }
})

test('Moonslash and Starburn track cast time even before the first basic attack',()=>{
  for(const i of [0,2]){
    const {g,u}=duel()
    u.ranks=[1,1,1]
    assert.ok(g.cast(u,i,{x:0,y:1}))
    if(i===2){
      const windup=yingPose(u,{clips},u.action,.4)
      assert.equal(windup.name,'Spell3')
      near(windup.elapsed*30,12)
      for(let j=0;j<15;j++)g.tick(1/30)
      assert.equal(u.action,'Spell3_1')
    }
    const pose=yingPose(u,{clips},u.action,i===0?.35:1.3)
    near(pose.elapsed*30,i===0?12:24)
    assert.equal(yingPose(u,{clips},'Stun',.2),undefined)
  }
})

test('Ying’s two rest tracks blend at the endpoints and widen the camera during the throw',()=>{
  const {u}=duel(),model={clips}
  const idle=t=>travelPose(u,model,'Idle',t,false)
  assert.equal(idle(0).name,'Idle')
  const start=idle(5+.001),toss=idle(10),vault=idle(19.73333)
  assert.ok(start.weight<.001)
  assert.equal(toss.name,'Idle_Rest')
  assert.equal(vault.name,'Idle_Rest01')
  for(const aspect of [.85,1.8]){
    const {zoom,rise}=yingFraming(toss,aspect)
    assert.ok(1.35+rise+1.65/zoom>8.03)
    assert.ok(1.35+rise-1.65/zoom<0)
    assert.ok(yingFraming(vault,aspect).zoom>zoom)
  }
  assert.equal(travelPose(u,model,'Idle',20,true),undefined)
  assert.equal(idle(21).name,'Idle')
})

test('running flourishes follow stride distance and yield to combat, stops and reduced motion',()=>{
  const {u}=duel()
  const m={clips:{...clips,Run:asset('Run'),Atk_Rest:asset('Atk_Rest'),Atk_Rest01:asset('Atk_Rest01')}}
  const run=(seconds,t,reduced=false)=>{
    u.runDistance=seconds*u.hero.move/100
    return travelPose(u,m,'Run',t,reduced)
  }
  assert.equal(run(0,0),undefined)
  const a=run(4.8,5)
  assert.equal(a.name,'Atk_Rest')
  near(a.weight,1)
  near(a.elapsed,4.8*1.05-4)
  near(a.baseTime,.24)
  assert.deepEqual(run(4.8,6),a)
  assert.equal(travelPose(u,m,'Stun',6),undefined)
  u.attackAt=6
  assert.equal(run(0,6.5),undefined)
  const b=run(4/3,7)
  assert.equal(b.name,'Atk_Rest01')
  near(b.elapsed,19/30)
  m.last=b.name
  assert.equal(yingPose(u,m,'Idle',7).name,'Run_Idle')
  assert.equal(yingPose(u,m,'Run',9.01).name,'Run_Rest')
  assert.equal(run(4/3,7.1,true),undefined)
  assert.equal(m.cycle,null)
})


test('Ying uses the APK stride rate and enters combat stance on a hit before attacking',()=>{
  const {g,u,v}=duel(),distance=u.hero.move/100
  near(runSeconds(u,distance,'Run'),1.05)
  near(runSeconds(u,distance,'Run01'),1)
  assert.equal(u.attackAt,undefined)
  g.hurt(v,u,100)
  assert.equal(yingPose(u,{clips},'Run',g.time+.1).name,'Run01')
  const m={last:'Run01',since:g.time,clips}
  assert.equal(yingPose(u,m,'Run',g.time+3).name,'Run_Rest')
  assert.equal(yingPose(u,m,'Stun',g.time+.2),undefined)
})

test('the three automatic spear transitions blend on the source exit and preserve the incoming phase',()=>{
  const {u}=duel(),distance=u.hero.move/100
  u.attackAt=0
  for(const [name,start,action,next,at,blend] of [
    ['Run_Idle',.5,'Idle','Idle01',36/30*17/22,.15],
    ['Run_Rest',3,'Run','Run',60/30*.875,.25],
    ['Idle01_Up',3,'Idle','Idle',32/30*.765625,.25]
  ]){
    const m={clips,last:name,since:start}
    const pose=dt=>yingPose(u,m,action,start+dt,start+dt,distance)
    const early=pose(at-.01)
    assert.equal(early.name,name)
    assert.ok(early.once)
    const mid=pose(at+blend/2)
    assert.equal(mid.base,next)
    near(mid.weight,.5)
    near(mid.baseTime,next==='Run'?1.05:blend/2)
    near(mid.elapsed,at+blend/2)
    const late=pose(at+blend+.07)
    assert.equal(late.name,next)
    near(late.since,start+at)
  }
})

test('the final Moon and Cloud poses carry into idle and end at the same frame in the viewer',()=>{
  for(const [slot,name] of ['Spell1','Spell2_2'].entries()){
    const {g,u}=duel()
    Object.assign(u,{moving:false,ranks:[1,1,1]})
    g.cast(u,slot,{x:0,y:1})
    const m={clips,last:name}
    const length=(clips[name].rows.length-1)/clips[name].rate
    const end=yingFollowThrough(slot,length)
    assert.ok(end>u.busy)
    assert.equal(travelPose(u,m,'Idle',u.busy,false),undefined)
    near(samplePose(u.busy).elapsed,samplePose(u.busy,name).elapsed)
    function samplePose(t,a='Idle'){return yingPose(u,m,a,t)}
    near(samplePose(end-1e-8).elapsed,length)
    assert.equal(samplePose(end+.001),undefined)
    m.last='Run'
    assert.equal(samplePose(u.busy),undefined)
  }
})

test('interpolating spear attacks between ticks never skips the next contact pose',()=>{
  for(const [stacks,at,index] of [[1,.25,8],[2,.4,8],[3,1,30]]){
    const {g,u,v}=duel()
    Object.assign(u,{stacks,willUntil:5,baseSpeed:50,moving:false})
    g.attack(u,v)
    const hit=at/1.25
    const sample=dt=>yingPose(u,{clips},u.action,hit-.02,hit-.02+dt).elapsed*30
    assert.ok(sample(.01)>sample(0))
    near(sample(.03),index)
  }
})
