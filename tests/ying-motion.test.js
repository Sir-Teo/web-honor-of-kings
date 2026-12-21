import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {travelPose,runSeconds} from '../web/locomotion.js'
import {yingFraming,yingPose,yingClips} from '../web/ying-motion.js'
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
    const hits=stacks===2?[[0,2],[.17,8],[.34,22]]:[[.35,30]]
    for(const [at,frame] of hits)near(pose(at).elapsed*30,frame)
    u.moving=false
    assert.equal(pose(.6).name,stacks===2?'Spell5_Idle01':'Spell6_1')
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

test('stationary Cloudchaser holds its final charge and releases to a full sweep',()=>{
  const {g,u}=duel()
  Object.assign(u,{chargingAt:0,moving:false,ranks:[1,1,1]})
  const charge=t=>yingPose(u,{clips},'Spell2_Run01',t)
  near(charge(.25).elapsed,.25)
  near(charge(1.5).elapsed,20/30)
  u.moving=true
  assert.equal(charge(1.5),undefined)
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
      const pose=yingPose(u,{clips},u.action,i*.17/(1+speed/200))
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
    const pose=yingPose(u,{clips},u.action,i===0?.28:.85)
    near(pose.elapsed*30,i===0?12:25.5)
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
