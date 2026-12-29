import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {rideNimbus} from '../web/wukong.js'
import {dist} from '../web/kits.js'
import {hammerLanding,hurricaneHammer} from '../web/wuyan.js'
import {spinFrames,spinPower,physicalSpinFrames,spinExposure} from '../web/spin-contacts.js'
import {evadeSpin,spinDanger} from '../web/spin-danger.js'
import {flashLanding} from '../web/common.js'
import {flashThreat} from '../web/flash-danger.js'
import {incomingHits,incomingFire,teamAid,utilityThreats} from '../web/team-aid.js'
import {windsThreat,shroudThreat} from '../web/defensive-skills.js'
import {changePracticeHero} from '../web/practice.js'

const hero=id=>heroes.find(h=>h.id===id)
function scene(id,target=167,d=3.25){
  const g=new Match(hero(target),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [h,u]=g.heroes
  g.defend=()=>{}
  g.sample=()=>false
  Object.assign(u,{x:50,y:50,revealed:20})
  Object.assign(h,{x:50+d,y:50,hp:9000,max:9000})
  assert.ok(g.cast(u,2,{x:1,y:0}))
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,h,u,step}
}
const casts=[
  {id:117,name:'Hurricane Hammer',ticks:[12,24,36,48,60,72,84,96],radius:3.5},
  {id:114,name:'Take It for a Spin',ticks:[18,33,48,63,78,93],radius:4}
]
for(const {id,name,ticks,radius} of casts){
  test(name+' matches every impact and drops the guide before recovery finishes',()=>{
    const {g,h,u,step}=scene(id)
    const source=u.hurricane||u.mechSpin
    for(let i=0;i<=106;i++){
      const left=ticks.filter(n=>n>i)
      const hits=incomingHits(g,h)??[]
      assert.deepEqual(hits.map(hit=>hit.at),left.filter(n=>n<=i+27).map(n=>n/30))
      assert.ok(hits.every(hit=>hit.source===source&&hit.slot===2&&hit.spell&&!hit.magic))
      const danger=spinDanger(g,h)
      assert.equal(danger?.count??0,left.length)
      if(danger)assert.equal(danger.edge,id===117)
      const hp=h.hp
      step()
      assert.equal(h.hp<hp,ticks.includes(i+1),'impact at tick '+(i+1))
    }
  })

  test(name+' uses the live center, exact boundary and original cast strength',()=>{
    const {g,h,u,step}=scene(id,174,radius)
    const damage=incomingFire(g,h).hpLoss
    assert.ok(damage>0)
    u.ranks[2]=3
    u.bonus={attack:1000}
    u.x-=.001
    assert.equal(incomingHits(g,h),undefined)
    assert.equal(spinDanger(g,h),undefined)
    u.x+=.001
    const hp=h.hp
    assert.equal(windsThreat(g,h).saved,damage)
    step(27)
    assert.equal(hp-h.hp,damage)
  })

  test(name+' honors Shroud, its new shield, and Protecting Winds across repeated hits',()=>{
    const {g,h,step}=scene(id)
    step(ticks[0]-6)
    assert.equal(shroudThreat(g,h).at,ticks[0]/30)
    assert.ok(g.cast(h,0))
    const hp=h.hp,forecast=incomingFire(g,h)
    step(6)
    const shield=h.shield
    assert.ok(shield>0)
    assert.equal(h.hp,hp)
    step(21)
    assert.equal(hp-h.hp,forecast.hpLoss)
    assert.equal(shield-h.shield+forecast.hpLoss,forecast.damage)
    const yu=scene(id,174)
    assert.ok(yu.g.cast(yu.h,1))
    yu.step(30)
    assert.equal(incomingFire(yu.g,yu.h).damage,0)
    yu.step(29)
    assert.equal(yu.h.hp,yu.h.max)
    assert.ok(incomingFire(yu.g,yu.h).hpLoss>0)
  })

  test(name+' checks sight, Recall, immunity, defeated casters and Practice replacement',()=>{
    const {g,h,u,step}=scene(id)
    const concealed=g.concealed
    g.concealed=()=>true
    assert.equal(spinDanger(g,h),undefined)
    assert.equal(incomingHits(g,h),undefined)
    g.concealed=concealed
    h.recall=ticks[0]/30
    assert.ok(incomingHits(g,h))
    h.recall-=.001
    assert.equal(incomingHits(g,h),undefined)
    assert.equal(spinDanger(g,h),undefined)
    h.recall=0
    for(const [obj,key,value] of [[g,'replay',true],[h,'immune',10],[h,'invulnerable',10],
      [h,'untargetableUntil',10],[u,'hp',0],[g,'winner',1],[g.settings,'shotWarnings',false]]){
      const saved=obj[key]
      obj[key]=value
      assert.equal(spinDanger(g,h),undefined,key)
      obj[key]=saved
    }
    g.practice.guard.add(h)
    assert.equal(spinDanger(g,h),undefined)
    g.practice.guard.clear()
    assert.ok(changePracticeHero(g,hero(166),'heal',1))
    assert.equal(incomingHits(g,h),undefined)
    step(110)
    assert.equal(h.hp,h.max)
  })

  test(name+' prompts Time Flux and respects the bot’s own reaction delay',()=>{
    const {g,h,step}=scene(id,118)
    if(id===114){
      // One mech hit is below the 8% solo threshold. The second enters
      // the 0.9 s forecast after six ticks.
      assert.equal(teamAid(g,h),undefined)
      step(6)
    }
    assert.equal(teamAid(g,h).skill,'Time Flux')
    for(let i=0;i<5;i++){
      assert.equal(evadeSpin(g,h,1/30),false)
      step()
    }
    assert.ok(evadeSpin(g,h,1/30))
    const old=h.x
    for(let i=0;i<20;i++){
      step()
      evadeSpin(g,h,1/30)
    }
    assert.ok(h.x>old)
    assert.equal(spinDanger(g,h),undefined)
    assert.ok(h.hp>h.max-500)
    const fighter=scene(id,166)
    for(let i=0;i<9;i++){
      assert.equal(evadeSpin(fighter.g,fighter.h,1/30),false)
      fighter.step()
    }
  })

  test(name+' does not suggest a walk under a tower, during stun or a tick before impact',()=>{
    const {g,h,u,step}=scene(id)
    g.defenses=[]
    assert.ok(spinDanger(g,h).exit)
    g.defenses.push({team:u.team,hp:1,range:6,x:u.x,y:u.y})
    assert.ok(!spinDanger(g,h).exit)
    g.defenses=[]
    h.stun=.1
    assert.ok(!spinDanger(g,h).exit)
    step(ticks.at(-1)-1)
    assert.ok(!spinDanger(g,h).exit)
  })
}

test('the hammer edge is outside three units and ends at the APK radius',()=>{
  const {g,u}=scene(117)
  const [frame]=spinFrames(g,u)
  assert.equal(hurricaneHammer.reach,3.5)
  for(const [d,m] of [[3,1],[3.001,1.5],[3.5,1.5],[3.501,0]]){
    assert.equal(spinPower(frame,{x:u.x+d,y:u.y}),frame.spin.power*m)
  }
})

test('a dash preview uses the intermediate impact center and the later landing even on a wall slide',()=>{
  for(const wall of [false,true]){
    const {g,h,u,step}=scene(117)
    if(wall)Object.assign(u,{x:44,y:41})
    step(4)
    const aim={x:1,y:0},from={x:u.x,y:u.y}
    const [first,second]=spinFrames(g,u,Infinity,aim)
    assert.ok(dist(first.center,second.center)>.01)
    assert.ok(dist(second.center,hammerLanding(u,aim))<1e-7)
    assert.equal(dist(from,u),0)
    Object.assign(h,{x:first.center.x+3.25,y:first.center.y})
    assert.equal(incomingHits(g,h),undefined)
    assert.ok(g.cast(u,0,aim))
    const hp=h.hp,forecast=incomingFire(g,h)
    assert.equal(spinDanger(g,h).edge,true)
    step(8)
    assert.ok(dist(first.center,u)<1e-7)
    assert.equal(hp-h.hp,450)
    step(12)
    assert.ok(dist(second.center,u)<1e-7)
    assert.equal(hp-h.hp,forecast.hpLoss)
  }
})

test('simultaneous Robo Smash and spin resolve in order against Shroud',()=>{
  const {g,h,u,step}=scene(114)
  step(9)
  assert.ok(g.cast(u,1,{x:1,y:0}))
  const hits=incomingHits(g,h).filter(x=>x.at===.6)
  assert.deepEqual(hits.map(hit=>hit.slot),[1,2])
  assert.ok(g.cast(h,0))
  const hp=h.hp
  step(9)
  assert.equal(h.hp,hp)
  assert.ok(!h.stun)
  assert.ok(!h.mechSlow)
})

test('a stun that ends Storm and Stress leaves Hurricane Hammer at the interrupted position',()=>{
  const {g,u,h,step}=scene(117,167,3.25)
  assert.ok(g.cast(u,0,{x:-1,y:0}))
  assert.equal(spinDanger(g,h),undefined)
  u.stun=.2
  const danger=spinDanger(g,h)
  assert.equal(danger.first.center,u)
  assert.equal(danger.edge,true)
  const hp=h.hp
  step(12)
  assert.ok(h.hp<hp)
})

for(const {id,name,ticks} of casts){
  test(name+' warns about the first pulse past Shroud and drops the final blocked one',()=>{
    const {g,h,u,step}=scene(id)
    assert.ok(g.cast(h,0))
    const shroud=h.shroud,seed=g.seed
    const danger=spinDanger(g,h)
    assert.equal(danger.first.at,ticks[1]/30)
    assert.equal(danger.blocked,true)
    assert.equal(danger.count,ticks.length)
    const damage=spinPower(danger.first,h)
    assert.equal(danger.standing,damage*(ticks.length-1))
    assert.equal(h.shroud,shroud)
    assert.equal(g.seed,seed)
    step(ticks[0])
    assert.equal(h.shroud,0)
    const hp=h.hp+h.shield
    step(ticks[1]-ticks[0])
    assert.equal(hp-h.hp-h.shield,damage)
    step(ticks.at(-1)-ticks[1]-1)
    h.shroud=g.time+.5
    assert.equal(spinDanger(g,h),undefined)
    assert.equal(flashThreat(g,{x:u.x,y:u.y}),undefined)
    const last=h.hp
    step()
    assert.equal(h.hp,last)
    assert.equal(h.shroud,0)
  })
}

test('a claw spending Shroud six ticks before the pulse leaves Recall exposed on arrival',()=>{
  for(const delay of [3,4,9]){
    const {g,h,u,step}=scene(114)
    step(delay)
    assert.ok(g.cast(u,1,{x:1,y:0}))
    assert.ok(g.cast(h,0))
    const next=delay===3?.6:1.1
    assert.equal(spinDanger(g,h).first.at,next)
    assert.equal(flashThreat(g,{x:h.x,y:h.y}).at,next)
    h.recall=.6
    assert.equal(spinDanger(g,h)?.first.at,delay===3?.6:undefined)
    assert.equal(utilityThreats(g,h)?.recall,delay===3?.6:undefined)
    step(18-delay)
    assert.equal(h.returnedAt===.6,delay!==3)
    assert.equal(h.shroud,0)
  }
})

test('Wuyan and Liu Shan share one block and only visible attacks spend it',()=>{
  const {g,h,u,step}=scene(117)
  const mech=g.makeHero(hero(114),u.team,1)
  Object.assign(mech,{x:50,y:50,ranks:[1,1,1],revealed:30})
  g.heroes.push(mech)
  g.units.push(mech)
  assert.ok(g.cast(mech,2))
  assert.ok(g.cast(h,0))
  const seed=g.seed,shroud=h.shroud
  const dest={x:h.x,y:h.y}
  // The hammer spends Shroud at .4. The guard expires exactly at .6.
  assert.equal(spinDanger(g,h).first.u,mech)
  assert.deepEqual(flashThreat(g,dest),{label:'In spin',at:.6,clear:false})
  const concealed=g.concealed
  g.concealed=e=>e===u
  assert.equal(spinDanger(g,h).first.at,1.1)
  assert.equal(flashThreat(g,dest).at,1.1)
  g.concealed=concealed
  assert.equal(h.shroud,shroud)
  assert.equal(g.seed,seed)
  step(12)
  const protectedHP=h.hp+h.shield
  step(6)
  assert.equal(protectedHP-h.hp-h.shield,mech.mechSpin.damage)
})

test('a missed opening pulse saves the block for a later route contact',()=>{
  const {g,h}=scene(117)
  assert.ok(g.cast(h,0))
  const frames=physicalSpinFrames(g,h)
  const before=h.shroud
  const path=at=>at<.8?{x:54,y:50}:h
  assert.equal(spinExposure(h,frames,path).first.at,1.2)
  assert.equal(spinExposure(h,frames).first.at,.8)
  assert.equal(h.shroud,before)
})

test('physical immunity precedes the mech block check but follows the hammer check',()=>{
  for(const {id,ticks} of casts){
    const {g,h,u,step}=scene(id)
    h.immune=(ticks[0]+1)/30
    h.shroud=1.5
    const next=ticks[id===117?1:2]/30
    assert.equal(spinDanger(g,h).first.at,next)
    assert.equal(flashThreat(g,{x:u.x,y:u.y}).at,next)
    step(ticks[0])
    assert.equal(h.shroud,id===117?0:1.5)
  }
})

test('Hurricane Hammer samples the moving rim, including a dash, airborne miss and Nimbus landing',()=>{
  const all=[12,24,36,48,60,72,84,96]
  for(const [id,move,side,ticks] of [
    [167,'walk',3.25,[]],[167,'walk',4.6,all.slice(0,5)],[174,'walk',5.5,all.slice(1,6)],
    [193,'dash',4.6,all],[193,'follow',3.25,[]],[537,'dash',5.5,all],
    [123,'leap',5.5,all.slice(3)],[167,'ride',4.6,all.slice(1)]
  ]){
    const {g,h,u,step}=scene(117,id)
    g.settings.autoAttack=false
    h.x=u.x=51
    h.y+=side
    // A previous petrification makes every hit deterministic.
    h.stoneUntil=8
    const dir={x:0,y:side>4?-1:1,distance:4}
    if(move==='walk')g.input.move=dir
    else if(move==='ride'){
      h.spawn={x:51,y:22}
      h.recall=6
      assert.ok(rideNimbus(h,g.time))
    }else if(move==='follow'){
      h.empowered=4
      g.attack(h,null,dir)
    }else assert.ok(g.cast(h,id===193?1:id===123?2:0,dir))
    const state=()=>[h.hp,h.shield,h.shroud,h.x,h.y,h.nimbus?.safe.y,u.hurricane.count,g.seed]
    const before=state(),warning=spinDanger(g,h),fire=incomingFire(g,h)
    const hits=(incomingHits(g,h)??[]).filter(hit=>hit.source===u.hurricane)
    assert.deepEqual(hits.map(hit=>hit.at),ticks.filter(n=>n<=27).map(n=>n/30),move)
    assert.deepEqual(warning?.frames.map(f=>f.at)??[],ticks.map(n=>n/30),move)
    if(warning)assert.ok(warning.entering&&!warning.exit)
    if(move==='walk'){
      const prompt=id===167?shroudThreat(g,h):windsThreat(g,h)?.hit
      assert.equal(prompt?.at,ticks.length?ticks[0]/30:undefined)
      assert.equal(!!warning?.edge,side===4.6)
    }
    assert.deepEqual(state(),before)
    const raw=[],hurt=g.hurt
    g.hurt=function(source,target,power,...args){
      if(source===u&&target===h)raw.push({at:g.time,power})
      return hurt.call(this,source,target,power,...args)
    }
    const taken=h.taken
    step(27)
    assert.ok(Math.abs(h.taken-taken-fire.hpLoss)<1e-6,move)
    assert.deepEqual(hits.map(f=>f.power),raw.map(f=>f.power))
    step(69)
    assert.deepEqual(raw.map(hit=>hit.at),ticks.map(n=>n/30),move)
    assert.equal(warning?.standing??0,raw.reduce((sum,f)=>sum+f.power,0))
  }
})

test('a reversal clears the approaching hammer, and a fixed Flash landing stays independent',()=>{
  const {g,h,u,step}=scene(117,167,4.6)
  g.settings.autoAttack=false
  h.common='flash'
  u.x=h.x=51
  h.y+=4.6
  const away={x:0,y:1},toward={x:0,y:-1},point=flashLanding(h,away)
  g.input.move=toward
  assert.equal(shroudThreat(g,h).at,.4)
  assert.equal(flashThreat(g,point).label,'Clears spin')
  g.input.move=away
  assert.ok(!shroudThreat(g,h)&&!spinDanger(g,h)&&!flashThreat(g,point))
  assert.equal(flashThreat(g,{x:u.x,y:u.y+3.25}).label,'Hammer edge')
  g.input.move=toward
  assert.ok(g.useCommon(h,away))
  step(24)
  assert.equal(h.taken,0)
})

test('the alternating mech slow can keep a runner in a later pulse unless control immunity holds',()=>{
  for(const [side,slow,free] of [[3.75,4,3],[5.75,5,4]])for(const guard of [false,true]){
    const {g,h,u,step}=scene(114)
    g.settings.autoAttack=false
    h.x=u.x=51
    h.y=50+side
    if(guard)h.indomitable=6
    g.input.move={x:0,y:-1}
    const state=()=>[h.hp,h.x,h.y,h.mechSlow,h.mechRate,h.stun,u.mechSpin.count,g.seed]
    const before=state(),danger=spinDanger(g,h),forecast=incomingFire(g,h)
    const ticks=[18,33,48,63,78].slice(0,guard?free:slow)
    assert.deepEqual(danger.frames.map(f=>f.at),ticks.map(n=>n/30))
    assert.equal(danger.entering,side>4)
    assert.equal(shroudThreat(g,h).at,.6)
    assert.deepEqual(state(),before)
    const hits=[],slows=[]
    for(let i=1;i<=93;i++){
      const damage=h.taken,until=h.mechSlow
      step()
      if(i===27)assert.ok(Math.abs(h.taken-forecast.hpLoss)<1e-6)
      if(damage<h.taken)hits.push(i)
      if(h.mechSlow!==until)slows.push(i)
    }
    assert.deepEqual(hits,ticks)
    assert.deepEqual(slows,guard?[]:ticks.filter((_,i)=>i%2===0))
  }
})

test('a blocked Robo Smash leaves the runner free to escape later mech pulses',()=>{
  for(const block of [false,true]){
    const {g,h,u,step}=scene(114)
    g.settings.autoAttack=false
    h.x=u.x=51
    h.y=52.15
    step(3)
    assert.ok(g.cast(u,1,{x:0,y:1}))
    if(block)h.shroud=1
    g.input.move={x:0,y:1}
    const warning=spinDanger(g,h),forecast=incomingFire(g,h)
    assert.deepEqual(warning.frames.map(f=>f.at),block?[.6]:[.6,1.1,1.6])
    assert.deepEqual(incomingHits(g,h).map(hit=>hit.at),[.4,.6])
    assert.equal(warning.blocked,block)
    const hits=[],hurt=g.hurt
    g.hurt=function(a,b,...args){
      if(a===u&&b===h)hits.push(g.time)
      return hurt.call(this,a,b,...args)
    }
    step(27)
    assert.ok(Math.abs(h.taken-forecast.hpLoss)<1e-6)
    step(63)
    assert.deepEqual(hits,block?[.6]:[.4,.6,1.1,1.6])
  }
})

test('Robo Smash cuts off Tempest after its contact step and resumes only a held walk',()=>{
  for(const walk of [false,true]){
    const {g,h,u,step}=scene(114,193)
    g.settings.autoAttack=false
    h.x=u.x=51
    h.y=51.2
    step(3)
    const away={x:0,y:1}
    assert.ok(g.cast(u,1,away))
    assert.ok(g.cast(h,1,away))
    if(walk)g.input.move=away
    const dash=h.tempestDash
    const ticks=walk?[.6,1.1]:[.6,1.1,1.6,2.1,2.6,3.1]
    assert.deepEqual(spinDanger(g,h).frames.map(f=>f.at),ticks)
    assert.deepEqual(incomingHits(g,h).map(hit=>hit.at),[.4,.6])
    assert.equal(h.tempestDash,dash)
    assert.ok(!dash.cancelled)
    const hits=[]
    for(let i=4;i<=93;i++){
      const before=h.taken
      step()
      if(h.taken>before)hits.push(g.time)
    }
    assert.ok(dash.cancelled)
    assert.deepEqual(hits,[.4,...ticks])
  }
})

test('a simultaneous hammer and mech pulse spend one Shroud and let Recall finish',()=>{
  const {g,h,u,step}=scene(114)
  const hammer=g.makeHero(hero(117),u.team,1)
  Object.assign(hammer,{x:50,y:50,ranks:[1,1,1],revealed:30})
  g.heroes.unshift(hammer)
  g.units.push(hammer)
  step(6)
  assert.ok(g.cast(hammer,2))
  assert.ok(g.cast(h,0))
  h.recall=.8
  assert.deepEqual(incomingHits(g,h).map(hit=>hit.u.hero.id),[114,117])
  assert.equal(incomingFire(g,h).damage,0)
  assert.ok(!spinDanger(g,h)&&!utilityThreats(g,h)?.recall)
  step(12)
  assert.equal(h.shroud,0)
  assert.equal(h.taken,0)
  step(6)
  assert.equal(h.returnedAt,.8)
})

test('a Cudgel spending Shroud before Robo Smash exposes the next mech pulse',()=>{
  const {g,h,u,step}=scene(114)
  const staff=g.makeHero(hero(167),u.team,1)
  Object.assign(staff,{x:50,y:50,ranks:[1,1,1],revealed:30})
  g.heroes.push(staff)
  g.units.push(staff)
  step(4)
  assert.ok(g.cast(u,1,{x:1,y:0}))
  assert.ok(g.cast(staff,2))
  assert.ok(g.cast(h,0))
  const damage=incomingFire(g,h).damage
  assert.equal(damage,u.mechSpin.damage)
  assert.equal(spinDanger(g,h).first.at,.6)
  assert.equal(flashThreat(g,{x:h.x,y:h.y}).at,.6)
  step(5)
  assert.equal(h.invulnerable,.5)
  const shield=h.shield
  step(4)
  assert.equal(h.shield,shield)
  assert.ok(!h.stun)
  step(5)
  assert.equal(shield-h.shield,damage)
  assert.equal(h.mechSlow,1.1)
})

test('mech prompts and Flash respond to a stick reversal, a Tempest crossing and an airborne miss',()=>{
  for(const [id,tick] of [[174,18],[193,18],[123,48]]){
    const {g,h,u,step}=scene(114,id)
    g.settings.autoAttack=false
    u.x=h.x=51
    h.y=55.5
    const away={x:0,y:1},toward={x:0,y:-1,distance:4}
    if(id===174){
      g.input.move=toward
      const point=flashLanding(h,away)
      assert.equal(windsThreat(g,h).hit.at,.6)
      assert.equal(flashThreat(g,point).label,'Clears spin')
      g.input.move=away
      assert.ok(!windsThreat(g,h)&&!spinDanger(g,h)&&!flashThreat(g,point))
      g.input.move=toward
    }else assert.ok(g.cast(h,id===193?1:2,toward))
    const danger=spinDanger(g,h)
    assert.equal(danger.first.at,tick/30)
    assert.ok(danger.entering&&!danger.exit)
    step(tick-1)
    assert.equal(h.taken,0)
    step()
    assert.ok(h.taken>0)
  }
})
