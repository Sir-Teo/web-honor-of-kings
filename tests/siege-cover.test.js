import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {crystalGuide} from '../web/attack-hints.js'
import {laneContacts} from '../web/lane-impact.js'
import {coverHealth,crystalFinish,siege,towerCharge,towerSpeed} from '../web/structures.js'
import {evadeDefense} from '../web/tower-escape.js'
import {towerDanger} from '../web/tower-danger.js'
import {activeCall,sendSignal} from '../web/signals.js'
import {fortifyStructure,attackTapWindow} from '../web/attack-speed.js'
import {cancelTeleport} from '../web/portal.js'

function movingCover(team,dir,gap,crystal=false){
  const g=new Match(heroes[0],{auto:false})
  const u=g.heroes.find(h=>h.team===team)
  const d=crystal?g.bases[1-team]:g.defenses.find(a=>a.team!==team&&a.tier===3&&a.lane===1)
  if(crystal)for(const v of g.defenses)if(v.team!==team&&v.kind==='tower')v.hp=0
  g.wave=Infinity
  g.time=60
  g.playerActions=()=>{}
  Object.assign(d,{x:55,y:47,next:62})
  Object.assign(u,{x:d.x-d.range+.1,y:47,next:100,speed:5})
  const m=Object.assign(g.add(team,'minion',{x:d.x-gap,y:47},450,20,1.2),{
    lane:1,step:5,skin:'warrior'+team,speed:3.5,moving:true,next:100
  })
  const attacker=g.heroes.find(v=>v.team===d.team)
  Object.assign(attacker,{x:m.x+dir*5,y:m.y,revealed:100})
  m.retaliation={attacker,life:attacker.life,until:g.time+2}
  d.focus=m
  g.bot=(v,dt)=>{if(v===m)Match.prototype.bot.call(g,v,dt)}
  const step=n=>{while(n-->0)g.tick(1/30)}
  const shot={u:d,v:m,life:m.life,x:d.x,y:m.y,speed:towerSpeed,damage:510,flyAt:g.time+towerCharge}
  g.shots.push(shot)
  return {g,d,u,m,step,shot}
}

// A half-second swing plus the walk out leaves 18 complete ticks.
// Hold the next shot until after the decision to isolate committed fire.
for(const team of [0,1])test('team '+team+' predicts moving cover through the last tick of a siege',()=>{
  for(const [dir,gap,leave] of [[-1,4,false],[1,5.5,true],[-1,8,true]]){
    const {g,d,u,m,step,shot}=movingCover(team,dir,gap)
    if(gap===8)shot.damage=10 // Survives, but walks out of the ring.
    const before={...m},bolt={...shot}
    assert.equal(siege(g,u,d),leave?'leave':null)
    assert.deepEqual({...m},before)
    assert.deepEqual(shot,bolt)
    g.player=u // Compare the bot order with the same hero's HUD.
    d.next=g.time+18/30
    assert.equal(!!towerDanger(g)?.cover,leave)
    step(18)
    assert.equal(d.focus,leave?u:m)
    assert.equal(m.hp>0,dir<0)
  }
})

function replacement(team,crystal,arrival){
  const {g,d,u,m,step}=movingCover(team,-1,crystal?8.4:8,crystal)
  g.shots.length=0
  const point={x:d.x-d.range-(arrival-.5)*m.speed/30,y:d.y}
  const b=Object.assign(g.add(team,'minion',point,3200,10,1.2),{
    lane:1,step:5,skin:m.skin,speed:m.speed,moving:true,next:100
  })
  const attacker=g.heroes.find(v=>v.team===d.team&&v!==m.retaliation.attacker)
  Object.assign(attacker,{x:b.x+5,y:b.y,revealed:100})
  b.retaliation={attacker,life:attacker.life,until:g.time+2}
  g.bot=(v,dt)=>{if(v===m||v===b)Match.prototype.bot.call(g,v,dt)}
  return {g,d,u,m,step,b}
}

test('a wounded replacement does not inherit the departing minion’s shot',()=>{
  for(const tick of [6,12]){
    const {g,d,u,m,step,b}=replacement(0,false,10)
    b.hp=300
    d.next=g.time+tick/30
    assert.equal(siege(g,u,d),tick===6?null:'leave')
    step(tick)
    assert.equal(g.shots.find(s=>s.u===d)?.v,tick===6?m:b)
    step(30)
    assert.equal(b.hp,tick===6?300:0)
  }
})

for(const crystal of [false,true])test((crystal?'crystal':'tower')+' cover changes hands at acquisition, even during recovery',()=>{
  for(const team of [0,1])for(const arrival of [7,12,13,17]){
    const {g,d,u,m,step,b}=replacement(team,crystal,arrival)
    // The first soldier leaves on tick 8. Lock on tick 12 and fire on 16.
    d.next=g.time+11.5/30
    d.busy=g.time+15.5/30
    const exposed=arrival>12
    assert.equal(siege(g,u,d),exposed?'leave':null)
    g.player=u
    const warning=towerDanger(g)
    assert.equal(!!warning,exposed)
    if(exposed)assert.ok(warning.cover&&warning.at===60+16/30)
    step(9)
    assert.ok(dist(m,d)>d.range)
    assert.equal(siege(g,u,d),exposed?'leave':null)
    if(arrival===12){
      // Do not initiate a dive during the gap between waves.
      u.x-=.2
      assert.equal(siege(g,u,d),'wait')
      u.x+=.2
    }
    step(3)
    assert.equal(d.focus,exposed?u:b)
    assert.equal(d.attackAt,undefined)
    step(4)
    assert.equal(d.focus,exposed?u:b)
    assert.equal(d.attackAt,60+16/30)
  }
})

test('an in-tick escape counts the pending walk without advancing the bolt twice',()=>{
  for(const [gap,leave] of [[7.05,true],[7.15,false]]){
    const {g,d,u,m,step}=movingCover(0,1,gap)
    assert.equal(siege(g,u,d),null)
    let escaped
    g.playerActions=()=>{
      escaped=evadeDefense(g,u,1/30)
      g.playerActions=()=>{}
    }
    step(1)
    assert.equal(escaped,leave)
    assert.equal(dist(u,d)>d.range,leave)
    step(18)
    assert.equal(m.hp===0,leave)
  }
})

function endgame(team=0,pick=heroes.find(h=>h.id===169)){
  const g=new Match(pick),base=g.bases[1-team]
  const u=team?g.heroes[5]:g.player
  g.player=g.heroes.find(h=>h.team===team&&h!==u)
  g.time=301
  g.wave=Infinity
  const act=g.bot.bind(g)
  g.bot=(h,dt)=>{if(h===u)act(h,dt)}
  for(const h of g.heroes)Object.assign(h,{x:50,y:50})
  for(const d of g.defenses)if(d.team!==team&&d.kind==='tower')d.hp=0
  const point=d=>({x:base.x+(team?1:-1)*d*Math.SQRT1_2,y:base.y-(team?1:-1)*d*Math.SQRT1_2})
  Object.assign(u,point(base.range-3.2),{cd:[500,500,500],commonReady:500,gold:0,nextShop:500,speed:4})
  const wave=(hp,d=8)=>{
    const m=g.add(team,'minion',point(d),hp,10,10)
    return Object.assign(m,{lane:1,skin:'archer1',next:500})
  }
  const step=(n=1)=>{while(n-->0&&g.winner==null)g.tick(1/30)}
  return {g,u,base,point,wave,step}
}

for(const team of [0,1])test('team '+team+' clears the crystal ring before its next shot, then returns with a new wave',()=>{
  const {g,u,base,wave,step}=endgame(team)
  const m=wave(350)
  base.next=g.time+.45
  base.focus=m
  assert.equal(siege(g,u,base),'leave')
  const start=dist(u,base)
  step()
  assert.ok(dist(u,base)>start&&m.hp)
  for(let i=1;i<54;i++){
    step()
    assert.notEqual(base.focus,u)
    assert.ok(!g.shots.some(s=>s.u===base&&s.v===u))
  }
  assert.equal(m.hp,0)
  assert.ok(dist(u,base)>base.range)
  const reinforcement=wave(5000)
  assert.equal(siege(g,u,base),null)
  step(90)
  assert.ok(reinforcement.hp&&base.hp<base.max)
})

test('crystals get full damage against siege minions, while immunity and Disrupt can preserve cover',()=>{
  const {g,u,base,wave}=endgame()
  const m=wave(350)
  m.siege=m.vanguard=true
  base.focus=m
  base.next=g.time+.7
  const order=()=>siege(g,u,base)
  assert.equal(order(),'leave')
  m.immune=g.time+1.4
  assert.equal(order(),null)
  m.immune=0
  base.stun=g.time+2
  assert.equal(order(),null)
  base.stun=g.time+1
  assert.equal(order(),'leave')
  base.busy=g.time+2
  assert.equal(order(),null)
  base.stun=base.busy=0
  m.hp=m.max=800
  assert.equal(order(),null)
  fortifyStructure(base,g.time,3)
  assert.equal(order(),'leave')
  wave(50)
  assert.equal(order(),null)
})

test('a siege relies only on Teleports still protecting the last minion at impact',()=>{
  const {g,u,base,wave,step}=endgame()
  const a=g.player,b=g.heroes.find(h=>h.team===u.team&&h!==u&&h!==a)
  const m=wave(350,3.2)
  g.bot=()=>{}
  a.common=b.common='teleport'
  base.focus=m
  base.next=g.time+2
  assert.ok(g.useCommon(a,{destination:m}))
  step(15)
  assert.ok(g.useCommon(b,{destination:m}))
  step(30)
  // Both channels are live, but the first ends before the bolt lands.
  assert.equal(m.teleportGuards,2)
  assert.equal(siege(g,u,base),null)
  cancelTeleport(b)
  assert.equal(siege(g,u,base),'leave')
  step(24)
  assert.equal(m.hp,0)
})

test('a fractional tower cooldown moves the bolt past the last tick of Teleport protection',()=>{
  for(const deadline of [38,38.5]){
    const g=new Match(heroes[0]),u=g.player,ally=g.heroes[1]
    g.bot=()=>{}
    g.wave=Infinity
    const d=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
    const m=g.add(0,'minion',{x:d.x-6.1,y:d.y},470,0,10)
    Object.assign(u,{x:d.x-d.range+.5,y:d.y})
    Object.assign(d,{focus:m,next:deadline/30})
    ally.common='teleport'
    assert.ok(g.useCommon(ally,{destination:m}))
    const step=n=>{while(n-->0)g.tick(1/30)}
    step(24)
    const decision=siege(g,u,d)
    // The bolt needs 22 full ticks after firing on tick 38 or 39.
    step(36)
    assert.equal(d.attackAt,Math.ceil(deadline)/30)
    assert.equal(m.hp,m.max)
    step(1)
    assert.equal(m.hp===0,deadline===38.5)
    assert.equal(decision,m.hp?null:'leave')
  }
})

test('the last minion warning and the retreat decision see lethal crossfire on two covering troops',()=>{
  const {g,u,base,wave}=endgame()
  g.player=u
  const a=wave(450),b=wave(450,7)
  const tower=g.defenses.find(d=>d.team===1&&d.tier===1)
  base.next=g.time+.5
  base.focus=a
  const bolt=(v,gap)=>({u:tower,v,life:v.life,x:v.x+gap,y:v.y,speed:15,damage:500})
  // The high ground tower fell after committing its shots.
  const second=bolt(b,7.5)
  g.shots.push(bolt(a,3),second)
  assert.equal(coverHealth(g,b,base.next),-50)
  assert.equal(coverHealth(g,b,base.next-1/30),450)
  assert.equal(towerDanger(g)?.cover,true)
  assert.equal(siege(g,u,base),'leave')
  base.focus=null
  assert.equal(towerDanger(g)?.cover,true)
  second.x+=.1
  assert.equal(towerDanger(g),undefined)
  second.x-=.1
  second.life++
  assert.equal(towerDanger(g),undefined)
  second.life--
  b.invulnerable=g.time+1
  assert.equal(towerDanger(g),undefined)
  b.invulnerable=0
  const c=wave(3000)
  assert.equal(towerDanger(g),undefined)
  assert.equal(siege(g,u,base),null)
  assert.deepEqual([a.hp,b.hp,c.hp],[450,450,3000])
})

test('a crystal exactly on the melee circle offers the finishing tap through recovery',()=>{
  const {g,u,base}=endgame(0,heroes.find(h=>h.id===166))
  g.player=u
  Object.assign(base,{x:12.8,y:50,hp:1,next:g.time+1,repairAt:g.time+5})
  Object.assign(u,{x:10,y:50,next:g.time+.1})
  assert.ok(g.canTapAttack(base))
  assert.ok(crystalFinish(g,u,.15,1)===base)
  base.x+=.001
  assert.equal(crystalFinish(g,u,.15,1),undefined)
})

test('every starting hero can finish an exposed crystal in one ready attack without minion cover',()=>{
  for(const pick of heroes){
    const {g,u,base,point,step}=endgame(0,pick)
    Object.assign(base,{hp:1,next:g.time+1,repairAt:g.time+5})
    Object.assign(u,point(g.attackReach(u)-.3))
    const charge=u.critCharge
    assert.equal(crystalFinish(g,u),base,pick.name)
    assert.equal(u.critCharge,charge)
    step(60)
    assert.equal(g.winner,u.team,pick.name)
  }
})

test('an unsafe or blocked finish leaves the bot free to respect Retreat',()=>{
  const {g,u,base,point,step}=endgame()
  Object.assign(base,{hp:1,repairAt:g.time+5,next:g.time+1})
  assert.equal(crystalFinish(g,u),base)
  for(const [unit,key,value] of [[u,'retreat',true],[u,'recall',305],[u,'stun',302],[u,'next',302],
    [base,'invulnerable',305],[base,'hp',u.atk],[base,'shield',500]]){
    const previous=unit[key]
    unit[key]=value
    assert.equal(crystalFinish(g,u),undefined,key)
    unit[key]=previous
  }
  Object.assign(u,point(g.attackReach(u)+.01))
  assert.equal(crystalFinish(g,u),undefined)
  Object.assign(u,point(g.attackReach(u)-.3))
  const gates=g.defenses.filter(d=>d.kind==='tower'&&d.tier===1&&d.team===base.team)
  for(const d of gates)d.hp=d.max
  assert.equal(crystalFinish(g,u),undefined)
  for(const d of gates)d.hp=0
  assert.ok(sendSignal(g,'retreat',u))
  assert.equal(activeCall(g,u)?.type,'retreat')
  step(45)
  assert.equal(g.winner,null)
  assert.ok(dist(u,base)>base.range)
})

// A side lane is open, but the mid high ground tower is still closer
// than the crystal. Use the real map positions and attack range.
function crossing(){
  const {g,u,base,point,step}=endgame()
  g.player=u
  g.bot=()=>{}
  g.settings.autoAttack=false
  g.settings.advanced=true
  const tower=g.defenses.find(d=>d.team===1&&d.tier===1&&d.lane===1)
  Object.assign(tower,{hp:tower.max,next:g.time+10})
  Object.assign(base,{hp:40,next:g.time+10,repairAt:g.time+10})
  Object.assign(u,point(7))
  assert.ok(dist(u,tower)<dist(u,base)&&dist(u,base)<g.attackReach())
  const press=()=>{
    Object.assign(g.input,{attack:true,attackMode:'tower',attackPressed:true})
    step()
    Object.assign(g.input,{attack:false,attackMode:null})
  }
  return {g,u,base,tower,step,press,point}
}

for(const delay of [0,.15,attackTapWindow])test('a Tower press with '+delay+'s recovery finishes the crystal past a nearer tower',()=>{
  const {g,u,base,tower,step,press}=crossing()
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:u.x+1,y:u.y})
  assert.ok(g.lockHero(enemy))
  assert.equal(g.attackTarget(),enemy)
  g.input.hover=enemy
  g.settings.lastHitHints=false
  u.next=g.time+delay
  assert.equal(g.auxiliaryTarget('tower'),base)
  press()
  assert.equal(g.input.focus,base)
  if(delay){
    assert.equal(g.input.bufferedAttack.target,base)
    g.input.hover=tower
  }
  assert.equal(g.lockedHero(),enemy)
  step(60)
  assert.equal(g.winner,0)
  assert.equal(tower.hp,tower.max)
  assert.equal(enemy.hp,enemy.max)
})

test('a deliberate Tower press keeps the pointed structure even when the cursor leaves before release',()=>{
  const {g,u,base,tower,press,step}=crossing()
  g.input.hover=tower
  u.next=g.time+.15
  press()
  assert.equal(g.input.bufferedAttack.target,tower)
  g.input.hover=base
  step(60)
  assert.equal(g.winner,null)
  assert.equal(base.hp,40)
  assert.ok(tower.hp<tower.max)
})

test('Tower keeps nearest priority outside a finish and prefers a vulnerable structure over a protected one',()=>{
  const {g,tower,base,point,u}=crossing()
  const choose=()=>g.auxiliaryTarget('tower')
  base.hp=base.max
  assert.equal(choose(),tower)
  tower.invulnerable=g.time+1
  assert.equal(choose(),base)
  g.input.hover=tower
  assert.equal(choose(),tower)
  g.input.hover=null
  base.teleportGuards=1
  assert.equal(choose(),tower)
  tower.invulnerable=0
  base.hp=40
  Object.assign(u,point(6))
  assert.equal(choose(),tower)
  base.teleportGuards=0
  g.practice={guard:new Set([base])}
  assert.equal(choose(),tower)
  assert.equal(crystalFinish(g,u),undefined)
  g.practice.guard.clear()
  assert.equal(choose(),base)
})

test('a reserved finish budgets for expiring range, expiring damage and repairs before the first ready tick',()=>{
  const {g,u,base,tower,point}=crossing()
  const choose=()=>g.auxiliaryTarget('tower')
  u.next=g.time+.15
  Object.assign(u,point(u.range+.5),{daybreakUntil:g.time+.16})
  assert.equal(choose(),tower)
  u.daybreakUntil=g.time+.17
  assert.equal(choose(),base)
  assert.equal(crystalFinish(g,u),undefined)
  // Repairs after contact cannot save the crystal.
  base.repairAt=g.time+1.1
  assert.equal(choose(),base)
  base.repairAt=g.time
  assert.equal(choose(),tower)
  base.repairAt=g.time+5
  base.hp=u.atk*.46*.75
  u.rageUntil=g.time+.16
  assert.equal(choose(),tower)
  u.rageUntil=g.time+.17
  assert.equal(choose(),tower) // Buff survives windup but not the flight.
  u.rageUntil=g.time+1
  assert.equal(choose(),base)
  u.daybreakUntil=g.time+1
  u.next=g.time+.151
  assert.equal(g.auxiliaryTarget('tower',g.attackReach(),0),tower)
  assert.equal(choose(),base)
  u.next=g.time+attackTapWindow+.001
  assert.equal(choose(),tower)
})

test('the crystal cue follows the actual Tower tap and only appears for an uncommitted swing',()=>{
  for(const delay of [0,1/30,.18,attackTapWindow,attackTapWindow+.001]){
    const {g,u,base,tower,press,step}=crossing()
    u.next=g.time+delay
    const expected=delay<=1/30?'Final hit ready':delay<=attackTapWindow?'Queue final hit':undefined
    assert.equal(crystalGuide(g)?.label,expected)
    g.input.hover=tower
    assert.equal(crystalGuide(g),undefined)
    g.input.hover=null
    press()
    assert.equal(g.input.focus,expected?base:tower)
    // An early rejected tap can enter the queue window on the next draw.
    assert.equal(crystalGuide(g)?.label,expected?undefined:'Queue final hit')
    step(50)
    assert.equal(g.winner===0,!!expected)
    assert.equal(tower.hp,tower.max)
  }
})

test('the crystal cue respects the basic-only target, input previews, protection and a buff lost on the press tick',()=>{
  const {g,u,base,tower,point}=crossing()
  for(const key of ['preview','aiming','bufferedSkill','movePreview','cancel']){
    g.input[key]={}
    assert.equal(crystalGuide(g),undefined,key)
    g.input[key]=null
  }
  Object.assign(u,point(u.range+.4),{daybreakUntil:g.time+.02})
  assert.equal(crystalGuide(g),undefined)
  assert.equal(g.auxiliaryTarget('tower'),tower)
  Object.assign(u,point(7))
  const foe=Object.assign(g.heroes[5],{x:u.x+1,y:u.y,revealed:400})
  assert.ok(g.lockHero(foe))
  const lock=g.input.lock
  assert.equal(crystalGuide(g).base,base)
  g.settings.advanced=false
  assert.equal(crystalGuide(g),undefined)
  assert.equal(g.input.lock,lock)
  g.lockHero(null)
  g.input.hover=base
  assert.equal(crystalGuide(g).base,base)
  base.shield=100
  assert.equal(crystalGuide(g),undefined)
})

test('steering off the edge changes the queue prompt without changing the lock or issuing a command',()=>{
  for(const release of [true,false]){
    const {g,u,base,point,press,step}=crossing()
    Object.assign(u,point(g.attackReach()-.1),{next:g.time+.16})
    g.input.move={x:-Math.SQRT1_2,y:Math.SQRT1_2}
    const cue=crystalGuide(g)
    assert.equal(cue.base,base)
    assert.equal(cue.risk,'Stop to stay in range')
    assert.ok(!g.input.bufferedAttack)
    if(release){
      g.input.move={x:0,y:0}
      assert.equal(crystalGuide(g).label,'Queue final hit')
    }
    press()
    step(40)
    assert.equal(g.winner===0,release)
  }
})

test('repair, attack speed and structure-specific attacks agree at both sides of the first-contact threshold',()=>{
  for(const [id,bonus] of [[169,{}],[110,{}],[117,{hammer:310}],[174,{nextBolt:310}],[537,{thunderHit:310}]]){
    for(const speed of [0,160])for(const offset of [-.5,.5]){
      const {g,u,base,point,step}=endgame(0,heroes.find(h=>h.id===id))
      g.bot=g.defend=()=>{}
      g.player=u
      Object.assign(g.settings,{advanced:true,autoAttack:false})
      Object.assign(u,point(g.attackReach()-.28),bonus,{next:g.time+5/30})
      u.bonus.speed=speed
      const ticks=laneContacts(g,u,base,dist(u,base),u.next).at[0]
      // The first impact resolves before the repair at the end of its tick.
      const gain=55*(5+ticks-1)/30
      const power=id===110?(120+u.atk+.35*u.magic)/2:u.atk
      Object.assign(base,{hp:.45*power*.75-gain+offset,repairAt:g.time})
      const context=[id,speed,offset].join(' ')
      assert.ok(base.hp>0,context)
      assert.equal(!!crystalGuide(g),offset<0,context)
      Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'tower'})
      step()
      Object.assign(g.input,{attack:false,attackMode:null})
      step(5+ticks-2)
      assert.equal(g.winner,null,context)
      assert.ok(Math.abs(base.hp-(.45*power*.75+offset))<1e-6,context)
      step()
      assert.equal(g.winner===0,offset<0,context)
      assert.ok(Math.abs(base.hp-Math.max(0,offset))<1e-6,context)
    }
  }
})

test('crystal finish counts the correct kind of penetration against the exposed base',()=>{
  for(const id of [169,110])for(const magic of [false,true]){
    const {g,u,base,point,step}=endgame(0,heroes.find(h=>h.id===id))
    g.bot=g.defend=()=>{}
    g.player=u
    g.settings.autoAttack=false
    Object.assign(u,point(5))
    u.bonus[magic?'magicPierce':'physicalPierce']=200
    const power=id===110?(120+u.atk+.35*u.magic)/2:u.atk
    Object.assign(base,{hp:.4*power,repairAt:g.time+5})
    const lethal=magic===(id===110)
    assert.equal(!!crystalFinish(g,u),lethal)
    g.attack(u,base)
    step(40)
    assert.equal(g.winner===0,lethal)
  }
})

test('moving during recovery shifts the firing position across the last repair tick',()=>{
  for(const heading of [-1,1]){
    const {g,u,base,tower,press,step}=crossing()
    g.defend=()=>{}
    // Hou Yi releases at 200 ms. At seven units his arrow contacts
    // after 15 ticks, one earlier while advancing or later on retreat.
    Object.assign(base,{hp:39.9-u.atk*.45*.25,repairAt:g.time})
    u.next=g.time+5/30
    g.input.move={x:heading*Math.SQRT1_2,y:-heading*Math.SQRT1_2}
    const x=u.x,y=u.y
    assert.equal(crystalGuide(g)?.label,heading>0?'Queue final hit':undefined)
    assert.equal(g.auxiliaryTarget('tower'),heading>0?base:tower)
    assert.deepEqual([u.x,u.y],[x,y])
    press()
    assert.equal(g.input.bufferedAttack.target,heading>0?base:tower)
    step(17)
    assert.equal(g.winner,null)
    step(1)
    assert.equal(g.winner===0,heading>0)
    step(12)
    if(heading<0)assert.ok(tower.hp<tower.max)
  }
})

test('Overcharge can finish above the displayed attack without spending the slam in the preview',()=>{
  const {g,u,base,point,step}=endgame(0,heroes.find(h=>h.id===114))
  g.player=u
  g.bot=g.defend=()=>{}
  Object.assign(g.settings,{advanced:true,autoAttack:false})
  Object.assign(u,point(1.5),{ranks:[1,1,0],slam:g.time+2})
  Object.assign(base,{hp:u.atk+12,repairAt:g.time+5})
  assert.equal(crystalGuide(g).label,'Final hit ready')
  assert.equal(u.slam,g.time+2)
  Object.assign(g.input,{attack:true,attackPressed:true,attackMode:'tower'})
  step()
  Object.assign(g.input,{attack:false,attackMode:null})
  step(25)
  assert.equal(g.winner,0)
})

test('the crystal cue anticipates stun expiry only on the Tower press tick',()=>{
  for(const delay of [1,2]){
    const {g,u,base,press}=crossing()
    u.next=g.time+.1
    u.stun=g.time+delay/30
    assert.equal(crystalFinish(g,u,.15),undefined)
    assert.equal(crystalGuide(g)?.label,delay===1?'Queue final hit':undefined)
    press()
    assert.equal(g.input.bufferedAttack?.target===base,delay===1)
  }
})

test('a queued blow removes the last tower cover even after its projectile disappears',()=>{
  for(const team of [0,1]){
    const {g,d,u,m,shot,step}=movingCover(team,-1,4)
    const a=m.retaliation.attacker
    Object.assign(a,{defenseItems:new Set([1534]),nextShop:Infinity})
    Object.assign(shot,{u:a,x:m.x+1,speed:30,handX:0,flyAt:g.time,damage:20})
    m.hp=60
    g.player=u
    d.next=g.time+3/30
    assert.ok(coverHealth(g,m,g.time+1/30)>0)
    assert.ok(coverHealth(g,m,g.time+2/30)<=0)
    assert.equal(towerDanger(g)?.cover,true)
    step(1)
    assert.ok(m.hp>0&&!g.shots.includes(shot))
    assert.equal(towerDanger(g)?.cover,true)
    step(2)
    assert.equal(m.hp,0)
    assert.equal(d.focus,u)
  }
})

test('a Crimson pulse can cost the last minion its tower lock through physical immunity',()=>{
  for(const team of [0,1])for(const protectedTick of [true,false]){
    const {g,d,u,m,shot,step}=movingCover(team,-1,4)
    g.shots.splice(g.shots.indexOf(shot),1)
    g.player=u
    d.next=g.time+3/30
    m.hp=20
    m.burn={owner:m.retaliation.attacker,next:d.next,left:1}
    m.immune=g.time+1
    if(protectedTick)m.invulnerable=g.time+1
    assert.equal(coverHealth(g,m,d.next-1/30),20)
    assert.equal(coverHealth(g,m,d.next),protectedTick?20:0)
    assert.equal(!!towerDanger(g)?.cover,!protectedTick)
    assert.equal(m.burn.left,1)
    step(3)
    assert.equal(m.hp,protectedTick?20:0)
    assert.equal(d.focus,protectedTick?m:u)
  }
})
