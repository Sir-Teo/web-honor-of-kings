import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {rideNimbus} from '../web/wukong.js'
import {recallReadout} from '../web/recall-hud.js'
import {heroes} from '../web/heroes.js'
import {meleeLanding} from '../web/melee-threats.js'
import {incomingFire,incomingHits,teamAid} from '../web/team-aid.js'
import {windsThreat,shroudThreat} from '../web/defensive-skills.js'
import {startEnemyCast} from '../web/practice-cast.js'
import {purchase,indexOf} from '../web/equipment.js'
import {tickRate} from '../web/match-clock.js'
import {invading,junglePenalty} from '../web/jungle-guard.js'
import {towerPenalty} from '../web/structures.js'

const hero=id=>heroes.find(h=>h.id===id)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const dt=1/tickRate
function scene(id,d=2,defender=174){
  const g=new Match(hero(defender),{auto:false},null,heroes,null,'Standard',null,hero(id))
  const [h,u]=g.heroes
  g.defend=g.bot=()=>{}
  g.sample=a=>a.at(-1)
  Object.assign(u,{x:50-d,y:50,revealed:30})
  Object.assign(h,{x:50,y:50,revealed:30})
  const step=(n=1)=>{for(let i=0;i<n;i++)g.tick(dt)}
  const body=(x,y)=>Object.assign(g.add(0,'minion',{x,y},2000,0,1),{stun:5,lane:0})
  return {g,u,h,step,body}
}

for(const pick of heroes.filter(h=>!h.ranged))test(pick.name+' melee cue follows attack speed and the live contact tick',()=>{
  for(const speed of [0,50,200]){
    const {g,u,h,step}=scene(pick.id)
    u.bonus={speed,crit:100}
    h.bonus={armor:160}
    h.shield=12;h.shieldUntil=10
    g.attack(u,h)
    const fire=incomingFire(g,h),shot=g.shots[0]
    assert.ok(fire.damage>0)
    assert.equal(windsThreat(g,h).hit.source,shot)
    assert.equal(windsThreat(g,h).saved,Math.round(fire.hpLoss))
    assert.equal(h.shield,12)
    assert.ok(!u.swingMotion.landed)
    step(Math.round(fire.last*tickRate)-1)
    assert.equal(h.hp,h.max)
    assert.equal(incomingFire(g,h).last,fire.last)
    step()
    close(h.max-h.hp,fire.hpLoss)
    assert.equal(g.time,fire.last)
    assert.equal(incomingFire(g,h).damage,0)
  }
})

function dashAcross(g,h,y){
  const m=Object.assign(g.add(1,'minion',{x:h.x,y},4000,0,1),{stun:5,lane:0})
  h.empowered=g.time+3
  g.attack(h,m)
  assert.ok(h.staffDash)
}

for(const [id,d,stacks,enter,leave] of [
  [166,2,0,[6],[]],[167,4,0,[9],[]],[193,4,0,[9],[]],[537,2,0,[6],[]],
  [538,2,1,[4,8,15,23],[1]],[538,2,2,[5,12,24],[3]],[538,4,3,[8],[]]
])test(hero(id).name+' follows a committed dash across each melee contact'+(stacks?' with '+stacks+' stacks':''),()=>{
  for(const path of ['lock','leave','enter']){
    const {g,u,h,step,body}=scene(id,d,167)
    g.wave=Infinity
    g.playerActions=()=>{}
    g.settings.leadAim=false
    if(id===167||id===193)u.empowered=2
    if(stacks)Object.assign(u,{stacks,willUntil:5,baseSpeed:0})
    g.attack(u,path==='lock'?h:body(50,50))
    if(stacks===3)step(22)
    if(path==='enter')h.y=54
    dashAcross(g,h,path==='enter'?49:55)
    const expected=path==='enter'?enter:leave
    const sample=()=>[g.seed,h.x,h.y,h.hp,u.critCharge,h.staffDash?.to.y,g.queue.length]
    const before=sample(),t=g.time,plan=incomingFire(g,h)
    const times=()=>incomingHits(g,h)?.map(hit=>Math.round((hit.at-t)*tickRate))??[]
    assert.deepEqual(times(),expected)
    assert.deepEqual(sample(),before)
    const actual=[]
    for(let i=1;i<=25;i++){
      if(i<=8)assert.deepEqual(times(),expected.filter(n=>n>=i))
      const hp=h.hp
      step()
      if(hp>h.hp)actual.push(i)
    }
    assert.deepEqual(actual,expected)
    close(h.max-h.hp,plan.hpLoss)
  }
})

test('Devara checks the moving lock before or after its dash step according to hero order',()=>{
  for(const early of [false,true]){
    const {g,u,h,step}=scene(537,2.3,167)
    if(early)g.heroes.reverse()
    g.attack(u,h)
    dashAcross(g,h,54.1)
    const forecast=incomingFire(g,h)
    assert.equal(forecast.hpLoss>0,early)
    step(6)
    close(h.max-h.hp,forecast.hpLoss)
  }
})

test('Flash uses its chosen landing while a moving neighbor changes Kaizer isolation',()=>{
  const {g,u,h,step}=scene(193,2,167)
  const ally=g.makeHero(hero(167),h.team,1)
  Object.assign(ally,{x:50,y:54,revealed:10})
  g.heroes.push(ally)
  g.units.push(ally)
  g.attack(u,h)
  const alone=incomingFire(g,h).hpLoss
  dashAcross(g,ally,49)
  const group=incomingFire(g,h).hpLoss
  close(group*1.5,alone)
  assert.equal(meleeLanding(g,h,{x:50,y:54}).clear,true)
  step(9)
  close(h.max-h.hp,group)
})

test('the first damaging spear pass grounds a rider for later passes while immunity preserves flight',()=>{
  for(const immune of [0,.3]){
    const {g,u,h,step}=scene(538,2,167)
    g.wave=Infinity
    g.playerActions=()=>{}
    Object.assign(u,{stacks:2,willUntil:5,baseSpeed:0})
    Object.assign(h,{spawn:{x:50,y:81},immune,recall:7})
    assert.ok(rideNimbus(h,0))
    const cloud=structuredClone(h.nimbus)
    g.attack(u,h)
    const forecast=incomingFire(g,h)
    assert.deepEqual(incomingHits(g,h).map(hit=>hit.at*tickRate),immune?[3]:[3,12,24])
    assert.equal(recallReadout(g,'Nimbus').state,immune?'active':'danger')
    assert.deepEqual(h.nimbus,cloud)
    step(25)
    close(h.max-h.hp,forecast.hpLoss)
    assert.equal(!!h.nimbus,!!immune)
  }
})

test('Nimbus warns about a crossing staff aimed at a soldier only if the rider will still be in the box',()=>{
  for(const crossing of [false,true]){
    const {g,u,h,step,body}=scene(167,4,167)
    g.wave=Infinity
    g.playerActions=()=>{}
    Object.assign(h,{y:crossing?52:49,spawn:{x:50,y:19},recall:7,shield:2000,shieldUntil:8})
    assert.ok(rideNimbus(h,0))
    u.empowered=2
    g.attack(u,body(50,50))
    const read=()=>recallReadout(g,'Nimbus')
    assert.equal(read().state,crossing?'danger':'active')
    if(crossing)assert.match(read().text,/Hit in 0\.3s/)
    g.settings.shotWarnings=false
    assert.equal(read().state,'active')
    g.settings.shotWarnings=true
    step(8)
    assert.equal(read().state,crossing?'danger':'active')
    if(crossing)assert.match(read().text,/Hit in 0\.1s/)
    step()
    assert.equal(h.hp,h.max)
    assert.equal(h.shield<2000,crossing)
    assert.equal(!!h.nimbus,!crossing)
  }
})

test('locked swings withdraw on loss of sight, escape, interruption and a new life',()=>{
  for(const change of ['stun','death','life','victim','hidden','brush','untargetable','cancel','range']){
    const {g,u,h,step}=scene(166)
    g.attack(u,h)
    assert.ok(incomingFire(g,h).damage)
    if(change==='stun')u.stun=2
    if(change==='death'){u.hp=0;u.deadUntil=8}
    if(change==='life')u.life++
    if(change==='victim')h.life++
    if(change==='hidden'){u.revealed=0;u.hiddenUntil=4}
    if(change==='brush'){h.revealed=0;h.hiddenUntil=4}
    if(change==='untargetable')h.untargetableUntil=.05
    if(change==='cancel'){
      assert.ok(g.cast(u,1))
      // Whirl cancels the swing but its own next hit remains visible.
      const hp=h.hp
      const hits=incomingHits(g,h)
      assert.equal(hits.length,1)
      assert.equal(hits[0].source,u.whirls[0])
      assert.equal(hits[0].at,.9)
      assert.equal(windsThreat(g,h).hit.source,u.whirls[0])
      step(9)
      assert.equal(h.hp,hp)
      continue
    }
    if(change==='range')h.x=u.x+u.range+1.21
    assert.equal(incomingFire(g,h).damage,0,change)
    assert.equal(windsThreat(g,h),undefined,change)
    step(9)
    if(change!=='hidden')assert.equal(h.hp,h.max,change)
  }
})

test('Purify during a staff charge removes the pending mark damage from Winds and the actual hit',async()=>{
  const {applyPurify}=await import('../web/purify.js')
  const {g,u,h,step}=scene(167,4)
  u.empowered=5
  const mark=h.mark={owner:u,damage:240,until:4,left:3}
  g.attack(u,h)
  const before=windsThreat(g,h).saved
  step(4)
  applyPurify(h,g.time,2)
  const after=windsThreat(g,h).saved
  assert.ok(before>after)
  step(5)
  close(h.max-h.hp,after)
  assert.equal(mark.left,3)
})

test('staff, Valiant Charge and Tempest predict contact from the landing and update when the target escapes',()=>{
  for(const id of [167,166,193]){
    const {g,u,h,step}=scene(id,6)
    u[id===166?'charge':'empowered']=5
    h.mark={owner:u,damage:120,until:4,left:2}
    g.attack(u,h)
    const plan=windsThreat(g,h)
    assert.ok(plan?.saved>0,id)
    h.x+=4
    assert.equal(windsThreat(g,h),undefined)
    h.x-=4
    for(let i=0;i<8;i++){
      assert.equal(windsThreat(g,h).hit.source,plan.hit.source)
      assert.equal(h.mark.left,2)
      step()
    }
    step()
    close(h.max-h.hp,plan.saved)
    assert.equal(h.mark.left,id===167?1:2)
    assert.equal(incomingFire(g,h).damage,0)
  }
})

test('Winds blocks the physical contact and prevents Valiant Charge silence and Holy Mark damage',()=>{
  for(const defend of [false,true]){
    const {g,u,h,step}=scene(166,6)
    u.charge=1
    h.holyMark={owner:u,until:4}
    g.attack(u,h)
    const fire=incomingFire(g,h)
    assert.equal(windsThreat(g,h).control,false)
    step(2)
    assert.equal(windsThreat(g,h).control,true)
    if(defend)assert.ok(g.cast(h,1))
    step(7)
    close(h.max-h.hp,defend?0:fire.hpLoss)
    assert.equal(h.silence>g.time,!defend)
  }
})

test('a blow falling beside a minion uses its locked direction and local crit meter',()=>{
  for(const id of [105,123,167,193,117]){
    const {g,u,h,step,body}=scene(id)
    const v=body(50,50)
    h.y=51
    u.bonus={crit:id===167?30:50}
    if(id===117)u.hammer=1
    g.attack(u,v)
    const shot=g.shots[0],charge=u.critCharge,seed=g.seed
    u.face={x:-1,y:0}
    const f=incomingFire(g,h)
    assert.ok(f.damage>0,id)
    assert.deepEqual(incomingFire(g,h),f)
    assert.equal(charge,u.critCharge)
    assert.equal(g.seed,seed)
    assert.ok(!shot.drainGroup)
    v.life++
    assert.equal(incomingFire(g,h).damage,0)
    v.life--
    h.y=55
    assert.equal(incomingFire(g,h).damage,0)
    h.y=51
    step(Math.round(f.last*tickRate))
    close(h.max-h.hp,f.hpLoss)
  }
})

test('Kaizer isolation follows visible neighbors at contact without changing the committed power',()=>{
  for(const empowered of [true,false]){
    const {g,u,h,step,body}=scene(193,empowered?6:2)
    if(empowered)u.empowered=3
    g.attack(u,h)
    const shot=u.tempestDash?.shot??g.shots[0]
    const power=shot.damage,alone=incomingFire(g,h)
    const other=body(50,51)
    const group=incomingFire(g,h)
    close(group.damage*1.5,alone.damage)
    assert.equal(shot.damage,power)
    const hide=g.concealed.bind(g)
    g.concealed=(e,...a)=>e===other||hide(e,...a)
    close(incomingFire(g,h).damage,alone.damage)
    g.concealed=hide
    step(10)
    close(h.max-h.hp,group.hpLoss)
  }
})

test('enchanted Lu Bu bypasses armor, mitigation and Winds while spending a real shield',()=>{
  for(const expires of [false,true]){
    const {g,u,h,step}=scene(123)
    Object.assign(h,{bonus:{armor:290},guardUntil:2,shield:42,shieldUntil:1})
    u.enchant=expires?.2:2
    g.attack(u,h)
    assert.equal(!!windsThreat(g,h),expires)
    assert.ok(g.cast(h,1))
    const f=incomingFire(g,h)
    close(f.hpLoss,expires?0:g.shots[0].damage-42)
    step(6)
    close(h.max-h.hp,f.hpLoss)
    assert.equal(h.shield,expires?42:0)
  }
})

test('cleave includes Fury only when the physical hit connects',()=>{
  const {g,u,h,step}=scene(129,5)
  u.empowered=u.fury=1
  g.attack(u,h)
  const f=incomingFire(g,h)
  close(f.damage,u.dianMotion.cleave.shot.damage+.02*h.max)
  h.y+=5
  assert.equal(incomingFire(g,h).damage,0)
  h.y-=5
  step(5)
  close(h.max-h.hp,f.hpLoss)
  assert.equal(incomingFire(g,h).damage,0)
})

test('enhanced Devara punch separates early magic damage from blockable physical damage',()=>{
  const {g,u,h,step}=scene(537)
  u.thunderHit=2
  g.attack(u,h)
  const plan=windsThreat(g,h)
  assert.equal(plan.saved,u.atk)
  assert.ok(plan.loss>0)
  assert.ok(g.cast(h,1))
  step(10)
  close(h.max-h.hp,85+85*(u.level-1)/14)
  assert.equal(Math.round(h.max-h.hp),plan.loss)
})

test('Ying flurries only count remaining contacts, including late entrants, without spending crit charge',()=>{
  for(const stacks of [1,2]){
    const {g,u,h,step}=scene(538)
    Object.assign(u,{willUntil:3,stacks,bonus:{crit:50}})
    g.attack(u,h)
    const f=incomingFire(g,h)
    assert.equal(incomingHits(g,h).length,stacks===1?4:3)
    assert.equal(u.critCharge||0,0)
    step(5)
    close(incomingFire(g,h).hpLoss,f.hpLoss-(h.max-h.hp))
    h.y+=4
    assert.equal(incomingFire(g,h).damage,0)
    step(10)
    h.y-=4
    const rest=incomingFire(g,h),hp=h.hp
    assert.ok(rest.damage>0)
    step(28)
    close(hp-h.hp,rest.hpLoss)
    assert.equal(incomingFire(g,h).damage,0)
  }
})

test('Shroud can catch Overcharge and Robo Smash, while a basic swing passes through',()=>{
  for(const type of ['slam','claw','basic']){
    const {g,u,h,step}=scene(114,2,167)
    if(type==='slam')u.slam=1
    if(type==='claw')assert.ok(g.cast(u,1,{x:1,y:0}))
    else g.attack(u,h)
    const spell=type!=='basic'
    assert.equal(!!shroudThreat(g,h),spell)
    h.y+=8
    assert.ok(!shroudThreat(g,h))
    h.y-=8
    assert.ok(g.cast(h,0))
    const fire=incomingFire(g,h)
    step(17)
    close(h.max-h.hp,fire.hpLoss)
    assert.equal(h.hp===h.max,spell)
    assert.equal(h.shield>0,spell)
  }
})

test('support bots can shield, heal or rewind an incoming staff strike before it lands',()=>{
  for(const skill of ['Rescue','Heal','Time Flux']){
    const g=new Match(hero(167))
    const u=g.player
    const [h,a]=g.heroes.filter(e=>e.team===1)
    Object.assign(u,{x:44,y:50,empowered:2,ranks:[1,1,1]})
    Object.assign(h,{x:50,y:50,hp:1800,max:4000})
    Object.assign(a,{hero:hero(skill==='Time Flux'?118:184),x:50,y:54,common:skill==='Heal'?'heal':'flash',
      gold:3000,nextShop:200,ranks:[1,1,1],mana:800,maxMana:800})
    if(skill==='Rescue')assert.ok(purchase(a,indexOf(1724)))
    assert.equal(teamAid(g,a),undefined)
    g.attack(u,h)
    const plan=teamAid(g,a)
    assert.equal(plan?.skill,skill)
    assert.equal(plan.target,h)
    g.bot(a,dt)
    if(skill==='Rescue')assert.equal(h.rescuer,a)
    if(skill==='Heal')assert.ok(h.hp>1800)
    if(skill==='Time Flux')assert.ok(h.flux)
  }
})

test('Practice attempts exactly one follow-up after recovery, keeps the repeat beat and skips invalid targets',()=>{
  for(const result of ['hit','hidden','stun','range']){
    const {g,u,h,step}=scene(166,6)
    assert.ok(startEnemyCast(g,0,true,false,true))
    step(30)
    assert.ok(g.practice.enemyCast.follow)
    assert.equal(u.attackAt,undefined)
    if(result==='hidden'){h.revealed=0;h.hiddenUntil=3}
    if(result==='range')h.x+=5
    if(result==='stun')u.stun=3
    step(7)
    assert.equal(g.practice.enemyCast.follow,false)
    assert.equal(g.practice.enemyCast.at,7)
    assert.equal(u.attackAt!=null,result==='hit')
    step(165)
    assert.equal(g.practice.recentHits.length,result==='hit'?1:0)
    step(8)
    assert.ok(g.practice.enemyCast.follow)
  }
})

test('Devara’s enhanced fist catches a second body even if the primary target is a minion',()=>{
  const {g,u,h,step,body}=scene(537)
  const v=body(50,50)
  h.y+=.5
  u.thunderHit=1
  g.attack(u,v)
  const f=incomingFire(g,h)
  assert.ok(f.hpLoss>u.atk)
  h.y+=5
  assert.equal(incomingFire(g,h).damage,0)
  h.y-=5
  step(12)
  close(h.max-h.hp,f.hpLoss)
})

test('a retreating bot needs time to recognize a lethal staff strike before committing Winds',()=>{
  for(const [difficulty,cast] of [['Easy',null],['Standard',6],['Hard',4]]){
    const g=new Match(hero(167),{auto:false},null,heroes,null,difficulty,null,hero(174))
    const [u,h]=g.heroes
    g.practice.ai=true
    g.defend=()=>{}
    g.time=20
    Object.assign(u,{x:44,y:50,empowered:22,revealed:30})
    Object.assign(h,{x:50,y:50,hp:500,nextShop:30,commonReady:40,retreat:true,lastFight:20})
    g.attack(u,h)
    for(let n=1;n<=9;n++){
      g.tick(dt)
      assert.equal(h.winds>g.time,!!cast&&n>=cast)
    }
    assert.equal(h.hp,cast?500:0)
  }
})

function wildfire(distance=11.5){
  const fight=scene(538,distance)
  Object.assign(fight.u,{stacks:3,willUntil:5,baseSpeed:0})
  return fight
}

test('Wildfire keeps its contact clock and crit order across launch',()=>{
  const {g,u,h,step,body}=wildfire()
  u.bonus={crit:50}
  body(u.x+2,u.y)
  h.hp=h.max*.7
  h.shield=75
  h.shieldUntil=2
  g.attack(u,h)
  step(12)
  const hp=h.hp
  const plan=incomingFire(g,h),guard=windsThreat(g,h)
  close(plan.last,1.3)
  assert.ok(plan.hpLoss>0)
  assert.equal(guard.saved,Math.round(plan.hpLoss))
  assert.equal(u.critCharge||0,0)
  assert.equal(h.shield,75)
  step(18)
  assert.equal(u.critCharge,50)
  u.stun=2
  u.y+=2
  close(incomingFire(g,h).hpLoss,plan.hpLoss)
  step(8)
  assert.equal(h.hp,hp)
  step()
  close(hp-h.hp,plan.hpLoss)
  assert.equal(u.critCharge,0)
  assert.equal(incomingFire(g,h).damage,0)
})

test('a launched Wildfire keeps its path but rechecks jungle and tower protection when Ying moves',()=>{
  const {g,u,h,step}=wildfire()
  g.attack(u,h)
  step(30)
  const protectedHit=incomingFire(g,h)
  const penalty=towerPenalty(g,u)
  assert.ok(penalty>0)
  assert.equal(invading(u,g.time),true)
  u.y+=4
  assert.equal(towerPenalty(g,u),penalty)
  assert.equal(invading(u,g.time),false)
  const clear=incomingFire(g,h)
  close(clear.hpLoss*(1-junglePenalty),protectedHit.hpLoss)
  u.y-=8
  assert.equal(towerPenalty(g,u),0)
  assert.equal(invading(u,g.time),false)
  const released=incomingFire(g,h)
  assert.equal(released.last,protectedHit.last)
  close(released.hpLoss*(1-penalty),clear.hpLoss)
  const before=h.hp
  step(9)
  close(before-h.hp,released.hpLoss)
})

test('Flash distinguishes landing inside Wildfire, escaping and an already spent hit',()=>{
  const {g,u,h,step}=wildfire(4)
  g.attack(u,h)
  step(27)
  const side={x:h.x,y:h.y+4}
  const clear=meleeLanding(g,h,side)
  assert.equal(clear.label,'Clears Wildfire')
  close(clear.at,1)
  h.recall=.95
  assert.equal(meleeLanding(g,h,side),undefined)
  h.recall=0
  h.y+=4
  const edge={x:h.x,y:u.y+1.7}
  assert.equal(meleeLanding(g,h,edge).label,'In Wildfire')
  assert.equal(meleeLanding(g,h,{...edge,y:edge.y+.001}),undefined)
  h.y=u.y
  step(3)
  assert.ok(h.hp<h.max)
  assert.equal(meleeLanding(g,h,{x:h.x+4,y:h.y}),undefined)
  assert.equal(incomingFire(g,h).damage,0)
})

test('Wildfire hides lost vision and invalid casts before release',()=>{
  for(const reason of ['stun','life','action','hidden']){
    const {g,u,h,step}=wildfire(5)
    g.attack(u,h)
    step(15)
    assert.ok(incomingFire(g,h).damage>0)
    if(reason==='stun')u.stun=2
    if(reason==='life')u.life++
    if(reason==='action')u.action='Spell1'
    if(reason==='hidden')Object.assign(u,{revealed:0,hiddenUntil:2})
    assert.equal(incomingFire(g,h).damage,0)
    assert.equal(meleeLanding(g,h,{x:h.x,y:h.y}),undefined)
    step(16)
    assert.equal(h.hp<h.max,reason==='hidden')
  }
})

test('Wildfire follows visible footwork until release and stops at the final scan',()=>{
  const {g,u,h,step}=wildfire(8)
  g.attack(u,h)
  u.observed={x:u.x,y:u.y,dx:0,dy:1,speed:3,life:u.life,at:g.time}
  const point={x:h.x,y:h.y+3}
  const hit=meleeLanding(g,h,point)
  assert.equal(hit.label,'In Wildfire')
  close(hit.at,34/30)
  u.observed.at=-1
  assert.equal(meleeLanding(g,h,point).label,'Clears Wildfire')
  step(29)
  u.y+=2.9
  step()
  u.y-=2.9
  close(meleeLanding(g,h,point).at,hit.at)
  h.y=point.y
  step(3)
  assert.equal(h.hp,h.max)
  step()
  assert.ok(h.hp<h.max)
  step(6)
  assert.equal(meleeLanding(g,h,point),undefined)
})

test('Ying can walk out of reach during a locked basic attack',()=>{
  const {g,u,h,step}=scene(538)
  u.baseSpeed=0
  g.attack(u,h)
  const shot=g.shots.find(s=>s.u===u&&s.meleeAt!=null)
  h.x=u.x+shot.reach+1.15
  assert.ok(incomingFire(g,h).damage>0)
  u.observed={x:u.x,y:u.y,dx:-1,dy:0,speed:3,at:g.time,life:u.life}
  assert.equal(incomingFire(g,h).damage,0)
  assert.equal(meleeLanding(g,h,h),undefined)
  while(g.time+1e-8<shot.meleeAt){step();u.x-=.1}
  assert.equal(h.hp,h.max)
})

test('late spear contacts keep crit order across passes without changing the live attack',()=>{
  for(const [stacks,offset,first,count] of [[1,2.9,5,4],[2,2,6,3]]){
    const {g,u,h,step,body}=scene(538)
    Object.assign(u,{stacks,willUntil:3,baseSpeed:0,bonus:{crit:50}})
    body(49,51)
    g.attack(u,h)
    h.y+=offset
    u.observed={x:u.x,y:u.y,dx:0,dy:1,speed:3,at:g.time,life:u.life}
    const hits=incomingHits(g,h),plan=incomingFire(g,h)
    assert.equal(hits.length,count)
    assert.equal(hits[0].at,first/tickRate)
    assert.equal(hits[0].power,1.85*hits[1].power)
    assert.equal(u.critCharge||0,0)
    assert.ok(hits.every(hit=>hit.source.seen.size===0))
    const hp=h.hp
    for(let n=1;n<=26;n++){
      const before=h.hp
      step()
      assert.equal(h.hp<before,hits.some(hit=>hit.at===g.time))
      u.y+=.1
    }
    close(hp-h.hp,plan.hpLoss)
  }
})

test('untargetability can end inside a spear pass but never reopens an expired one',()=>{
  for(const [stacks,until,remaining] of [[1,.3,3],[2,.4,2]]){
    const {g,u,h,step}=scene(538)
    Object.assign(u,{stacks,willUntil:3,baseSpeed:0})
    g.attack(u,h)
    h.untargetableUntil=until
    const hits=incomingHits(g,h)
    assert.equal(hits.length,remaining)
    assert.equal(hits[0].at,until)
    step(Math.round(until*tickRate)-1)
    assert.equal(h.hp,h.max)
    step()
    assert.ok(h.hp<h.max)
    assert.equal(incomingHits(g,h).length,remaining-1)
  }
})
