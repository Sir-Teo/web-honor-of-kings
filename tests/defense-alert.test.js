import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {defenseFlight} from '../web/structures.js'
import {towerDanger} from '../web/tower-danger.js'
import {rideNimbus} from '../web/wukong.js'
import {battlefieldActions} from '../web/assets/battlefield-actions.js'
import {luBuActions} from '../web/assets/lu-bu-actions.js'
import {incomingHits,incomingFire,projectIncoming} from '../web/team-aid.js'
import {defenseAlert,fireSlot,remoteThreat} from '../web/defense-alert.js'
import {fountains} from '../web/assets/terrain/fountain.js'
import {purchase,indexOf} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {moonThreat} from '../web/defensive-skills.js'
import {impactCountdown} from '../web/match-clock.js'

function scene(hero=heroes[0]){
  const g=new Match(hero),u=g.player
  const d=g.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
  g.bot=()=>{}
  g.wave=Infinity
  g.time=60
  g.settings.autoAttack=false
  Object.assign(u,{x:d.x-6,y:d.y})
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  const flight=()=>defenseFlight(g.shots,u,g.time)
  step()
  return {g,d,u,step,flight}
}

test('stationary tower estimate matches the live impact tick throughout charge and flight',()=>{
  const {g,u,step,flight}=scene()
  const at=flight().at,hp=u.hp
  assert.equal(impactCountdown(at,g.time),'0.7s')
  assert.equal(impactCountdown(towerDanger(g).at,g.time),'1.0s')
  for(let i=0;i<21;i++){
    assert.equal(flight().at,at)
    assert.equal(incomingHits(g,u).find(hit=>hit.structure).at,at)
    assert.equal(u.hp,hp)
    step()
  }
  assert.equal(g.time,at)
  assert.ok(u.hp<hp)
  assert.equal(flight(),undefined)
  assert.equal(impactCountdown(towerDanger(g).at,g.time),'0.3s')
})

test('leaving the ring and losing the tower change the chain but keep the committed shot',()=>{
  const {g,d,u,step,flight}=scene()
  step(12)
  const initial=flight().at,hp=u.hp
  u.x=d.x-d.range-1
  step()
  assert.equal(towerDanger(g),undefined)
  assert.equal(d.focus,null)
  assert.ok(flight().at>initial)
  const at=flight().at
  d.hp=0
  const {impact}=defenseAlert(g)
  assert.equal(impact.label,'−513 HP')
  assert.equal(impact.remaining,hp-513)
  while(g.time<at){
    assert.equal(flight().at,at)
    assert.equal(u.hp,hp)
    step()
  }
  assert.equal(flight(),undefined)
  assert.equal(u.hp,impact.remaining)
})

test('the health preview spends each shield once across simultaneous shots and excludes later bolts',()=>{
  const {g,u,step}=scene()
  const tower=g.shots[0]
  const crystal={u:g.bases[1],x:u.x+2,y:u.y,speed:30,v:u,life:u.life,damage:180}
  Object.assign(u,{rescue:240,rescueUntil:g.time+.3})
  g.shots.push(crystal,{...crystal,damage:120})
  const hp=u.hp
  const before=defenseAlert(g)
  assert.equal(before.name,'Crystal')
  assert.equal(before.label,'3 shots incoming')
  assert.deepEqual(before.impact,{label:'−60 HP',remaining:hp-60,loss:60,lethal:false,count:2})
  assert.deepEqual(defenseAlert(g),before)
  assert.equal(u.rescue,240)
  assert.ok(g.shots[0]===tower)
  step(2)
  assert.equal(u.hp,before.impact.remaining)
  assert.equal(u.rescue,0)
  const next=defenseAlert(g)
  assert.equal(next.name,'Tower')
  assert.equal(next.impact.label,'−513 HP')
  step(19)
  assert.equal(u.hp,next.impact.remaining)
  assert.equal(defenseAlert(g),undefined)
})

function underFire(id,distance,gap=6,boost={}){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(166),{autoAttack:false},null,heroes,null,'Standard',null,hero(id))
  const [u,enemy]=g.heroes,d=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
  g.bot=()=>{}
  g.sample=()=>false
  g.wave=Infinity
  g.time=60
  Object.assign(u,{x:d.x-gap,y:d.y,revealed:80,shield:530,shieldUntil:60.75})
  Object.assign(enemy,{x:u.x-distance,y:u.y,revealed:80},boost)
  g.attack(enemy,u)
  const step=()=>g.tick(1/30)
  step()
  return {g,u,enemy,d,step}
}

test('a released hero projectile can spend the shield before a tower hit, with one timer per Volley',()=>{
  for(const id of [109,169,152]){
    const {g,u,enemy,step}=underFire(id,4,6,{multi:64,chastise:3,chastiseUntil:64})
    const shot=g.shots[0]
    assert.equal(defenseAlert(g).impact.label,'Shielded')
    assert.equal(defenseAlert(g).name,'Tower')
    while(shot.launch&&g.time<60.5)step()
    const snapshot=()=>[u.hp,u.shield,shot.x,shot.y,g.seed,...g.shots]
    const before=snapshot(),plan=defenseAlert(g)
    assert.deepEqual(defenseAlert(g),plan)
    assert.deepEqual(snapshot(),before)
    assert.equal(plan.label,'2 shots · Hero first')
    assert.equal(plan.impact.count,1)
    assert.equal(plan.impact.label,'Shielded')
    const [tower]=plan.followUps
    assert.equal(tower.name,'Tower')
    assert.ok(tower.impact.loss>0)
    assert.equal(defenseAlert(g,false).label,'Tower shot incoming')
    enemy.revealed=0
    enemy.hiddenUntil=70
    assert.equal(defenseAlert(g).label,'Tower shot incoming')
    enemy.revealed=80
    while(g.time<plan.at)step()
    assert.equal(shot.done,true)
    assert.equal(u.hp,plan.impact.remaining)
    assert.equal(defenseAlert(g).at,tower.at)
    while(g.time<tower.at)step()
    assert.ok(Math.abs(u.hp-tower.impact.remaining)<1e-6)
  }
})

test('mixed fire follows steering, Sprint and successive slows through the last tower contact',()=>{
  const boosted={multi:64,chastise:3,chastiseUntil:64,hits:2,nextBolt:64,thunderHit:5}
  const covered=new Set()
  for(const hero of heroes.filter(h=>h.ranged))for(const distance of [3,5,6.5]){
    for(const x of [-1,0,1])for(const sprint of [false,true])for(const boost of [undefined,boosted]){
      const {g,u,d,enemy,step}=underFire(hero.id,distance,6,boost)
      const released=()=>g.shots.some(s=>s.u===enemy&&s.v===u)&&!g.shots.some(s=>s.launch)
      while(g.time<60.4&&!released())step()
      // Piercing feathers and hits at point blank leave no homing shot.
      if(!released())continue
      covered.add(hero.id)
      if(sprint)Object.assign(u,{sprintUntil:69,boots:1426,lastFight:0})
      g.input.move.x=x
      const state=()=>[g.seed,u.x,u.lastFight,u.shield,u.frostEnd,u.dryadSlow,...g.shots.flatMap(s=>[s.x,s.y])]
      const before=state(),plan=defenseAlert(g)
      const forecast=[plan,...plan.followUps??[]]
      const aid=incomingHits(g,u)
      assert.deepEqual(state(),before)
      const label=[hero.name,distance,x,sprint,!!boost].join(' ')
      const tower=g.shots.find(s=>s.u===d)
      const last=forecast.at(-1).at
      assert.equal(aid?.find(hit=>hit.source===tower)?.at,last<=g.time+.9+1e-8?last:undefined,label)
      for(let i=0;!tower.done&&i<38;i++){
        const count=g.shots.length
        step()
        if(g.shots.length===count)continue
        const arrival=forecast.shift()
        assert.equal(arrival?.at,g.time,label)
        assert.ok(Math.abs(u.hp-arrival.impact.remaining)<1e-6,label)
      }
      assert.ok(tower.done&&!forecast.length,label)
    }
  }
  for(const id of [109,152,169,174,537])assert.ok(covered.has(id))
})

test('frost and Dryad slows can close an escape before the next tower lock unless resisted',()=>{
  for(const id of [152,174])for(const gap of [3,3.5,4,4.5,5,5.5,6,6.5,7])for(const resist of [false,true]){
    const {g,u,d,step}=underFire(id,6.5,gap,{hits:2,nextBolt:65,level:15})
    if(resist)u.indomitable=62
    while(g.time<60.4&&g.shots.some(s=>s.launch))step()
    g.input.move.x=-1
    const plan=defenseAlert(g),danger=towerDanger(g)
    assert.equal(towerDanger(g,null,null,plan)?.at,danger?.at)
    if(gap===6){
      assert.equal(!!danger?.d,!resist)
      assert.ok(!danger?.exit)
    }
    while(g.time<61.02)step()
    assert.equal(d.attackAt>61,!!danger?.d)
    if(danger?.d)assert.equal(d.attackAt,danger.at)
  }
})

test('a slow can keep a hero in range even when no tower shot is currently airborne',()=>{
  const {g,u,d,step}=underFire(152,6.5,6,{hits:2,level:15})
  g.shots=g.shots.filter(s=>s.u!==d)
  while(g.time<60.4&&g.shots.some(s=>s.launch))step()
  g.input.move.x=-1
  assert.equal(defenseAlert(g),undefined)
  const risk=towerDanger(g)
  assert.ok(risk?.d===d&&!risk.exit)
  while(g.time<risk.at)step()
  assert.equal(d.attackAt,risk.at)
  assert.ok(u.frostEnd>g.time)
})

test('mixed damage on a single tick counts each projectile once through physical immunity',()=>{
  for(const reverse of [false,true]){
    const {g,u,step}=scene()
    const tower=g.shots[0],enemy=g.heroes.find(h=>h.team!==u.team)
    Object.assign(enemy,{x:u.x+2,y:u.y,revealed:70})
    Object.assign(u,{immune:g.time+1,shield:80,shieldUntil:g.time+1})
    const magic={u:enemy,v:u,life:u.life,x:u.x+2,y:u.y,speed:30,damage:200,handX:0,ice:true}
    Object.assign(tower,{x:magic.x,y:magic.y,speed:30,flyAt:g.time})
    g.shots.push(magic)
    if(reverse)g.shots.reverse()
    const plan=defenseAlert(g)
    assert.equal(plan.label,'2 shots incoming')
    assert.equal(plan.impact.count,2)
    assert.ok(plan.impact.loss>0)
    assert.match(plan.impact.label,/HP$/)
    step(2)
    assert.equal(g.time,plan.at)
    assert.equal(u.hp,plan.impact.remaining)
  }
})

test('lane fire joins a defense alert only when visible, in flight and due by the final bolt',()=>{
  const {g,u}=scene(),tower=g.shots[0]
  const m=g.add(1,'minion',{x:u.x+2,y:u.y},500,100,5)
  const shot={u:m,v:u,life:u.life,x:m.x,y:m.y,speed:30,damage:100,laneType:'archer'}
  g.shots.push(shot)
  const read=()=>defenseAlert(g)?.label
  assert.equal(read(),'Tower shot incoming')
  shot.flightDistance=2
  assert.equal(read(),'2 shots · Minion first')
  for(const [key,value] of [['done',true],['life',u.life+1],['speed',1],['expires',g.time],['x',-100]]){
    const old=shot[key]
    shot[key]=value
    assert.equal(read(),'Tower shot incoming',key)
    shot[key]=old
  }
  u.untargetableUntil=g.time+.1
  assert.equal(read(),undefined)
  u.untargetableUntil=0
  tower.done=true
  assert.equal(read(),undefined)
})

test('Hurricane Hammer can turn an already lethal tower forecast into a surviving hit',()=>{
  const {g,u,step}=scene(heroes.find(h=>h.id===117))
  Object.assign(u,{hp:150,ranks:[1,1,1]})
  assert.equal(defenseAlert(g).impact.label,'Lethal')
  assert.ok(g.cast(u,2))
  const state=()=>[g.seed,g.time,u.hp,u.shield,u.spinBarrier,u.hurricane.count,u.hurricane.speed]
  const before=state()
  const {impact}=defenseAlert(g)
  assert.equal(impact.label,'−133 HP')
  assert.equal(impact.remaining,17)
  assert.equal(incomingFire(g,u).health,impact.remaining)
  assert.deepEqual(state(),before)
  step(21)
  assert.equal(u.hp,impact.remaining)
  assert.equal(u.shield,0)
})

test('simultaneous crystal shots spend spin before Earth refreshes, and the final turn still protects',()=>{
  for(const damage of [100,180]){
    const {g,d,u,step}=scene(heroes.find(h=>h.id===117))
    d.next=Infinity
    g.shots.length=0
    Object.assign(u,{shield:0,ranks:[1,1,1]})
    assert.ok(g.cast(u,2))
    step(84)
    assert.equal(u.shield,320)
    const bolt=(ticks,damage)=>g.shots.push({u:g.bases[1],v:u,life:u.life,x:u.x+ticks,y:u.y,speed:30,damage})
    // Earth refreshes after both shots on tick 90. Unspent spin drops
    // after tick 96, so the fourth arrival cannot use its remainder.
    bolt(6,damage)
    bolt(6,damage)
    bolt(7,40)
    bolt(12,40)
    bolt(13,340)
    const {impact,followUps}=defenseAlert(g)
    const fire=incomingFire(g,u)
    assert.equal(impact.count,2)
    assert.equal(impact.loss,damage===100?0:40)
    assert.deepEqual(followUps.map(f=>f.impact.loss),[0,0,damage===100?40:120])
    step(6)
    assert.equal(u.hp,impact.remaining)
    assert.equal(u.shield,damage===100?420:300)
    step(6)
    assert.equal(u.hurricane,null)
    assert.equal(u.shield,damage===100?300:220)
    step()
    assert.equal(u.hp,followUps.at(-1).impact.remaining)
    assert.equal(u.hp,fire.health)
  }
})

test('a mech pulse beats the first hammer shield but the same-tick crystal shot spends it',()=>{
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(117),{auto:false},null,heroes,null,'Standard',null,hero(114))
  const [u,mech]=g.heroes
  g.defend=()=>{}
  g.sample=()=>false
  Object.assign(mech,{x:50,y:50,revealed:20})
  Object.assign(u,{x:53.75,y:50})
  assert.ok(g.cast(mech,2))
  for(let i=0;i<6;i++)g.tick(1/30)
  u.shield=0
  assert.ok(g.cast(u,2))
  g.shots.push({u:g.bases[1],v:u,life:u.life,x:u.x+12,y:u.y,speed:30,damage:50})
  const simultaneous=incomingHits(g,u).filter(hit=>hit.at===.6)
  const events=projectIncoming(g,u,simultaneous)
  assert.deepEqual(events.map(e=>e.hpLoss),[380,0])
  for(let i=0;i<12;i++)g.tick(1/30)
  assert.equal(u.hp,events[1].hp)
  assert.equal(u.shield,30)
})

test('the first arrival respects mitigation, physical immunity and shield expiry at contact',()=>{
  for(const [protection,label] of [['guard','−410 HP'],['immune','Immune'],['shield','Shielded'],['expired','−513 HP']]){
    const {g,u,step,flight}=scene()
    const at=flight().at
    if(protection==='guard')u.guardUntil=at+1
    else if(protection==='immune')u.immune=at+.1
    else Object.assign(u,{rescue:700,rescueUntil:at+(protection==='expired'?0:.1)})
    const {impact}=defenseAlert(g)
    assert.equal(impact.label,label)
    step(21)
    assert.equal(u.hp,impact.remaining,protection)
  }
})

test('passive recovery before a bolt can prevent a defeat and stops at the first contact',()=>{
  const blade=heroes.find(h=>h.id===193)
  for(const mode of ['rested','tied','waiting','fighting','armor']){
    const {u,g,step}=scene(blade)
    const max=u.max
    Object.assign(u,{hp:500,combatUntil:mode==='fighting'?g.time+2:mode==='waiting'?0:g.time-(mode==='tied'?.3:.5),ranks:[0,1,1]})
    if(mode==='armor')Object.assign(u,{hp:max+700,max:max+750,armorHealth:750,armorUntil:g.time+.4})
    const before={hp:u.hp,max:u.max,armor:u.armorHealth,until:u.combatUntil}
    const {impact}=defenseAlert(g)
    assert.equal(impact.lethal,mode==='fighting'||mode==='waiting'||mode==='tied')
    if(mode==='armor')assert.equal(impact.remaining,max-513)
    assert.deepEqual({hp:u.hp,max:u.max,armor:u.armorHealth,until:u.combatUntil},before)
    step(21)
    assert.ok(Math.abs(impact.remaining-u.hp)<1e-6,mode)
    step(3)
    assert.ok(Math.abs(impact.remaining-u.hp)<1e-6,mode)
  }
})

test('lethal labels account for a ready death save on the exact landing tick without consuming it',()=>{
  for(const label of ['Destiny','Revive','Lethal']){
    const {g,u,step,flight}=scene()
    u.hp=200
    const at=flight().at
    u.weapons=new Set([1127])
    u.curtainReady=label==='Destiny'?at:at+.01
    u.defenseItems=new Set([1337])
    u.reviveReady=label==='Lethal'?at+.01:at
    const {impact}=defenseAlert(g)
    assert.equal(impact.label,label)
    assert.equal(impact.lethal,label==='Lethal')
    assert.equal(impact.remaining,label==='Destiny'?1:0)
    assert.equal(impact.loss,u.hp-impact.remaining)
    assert.ok(!u.revives&&!u.curtainAt)
    step(21)
    assert.equal(u.hp,impact.remaining)
    assert.equal(!!u.sanctuary,label==='Revive')
    assert.equal(!!u.curtainAt,label==='Destiny')
  }
})

test('fountain shots use normal physical defense and can be lethal after mitigation',()=>{
  const g=new Match(heroes.find(h=>h.id===109)),u=g.player
  g.wave=Infinity
  g.defend=g.bot=()=>{}
  g.settings.autoAttack=false
  Object.assign(u,fountains[1].slots[1],{hp:12000,max:12000,baseDefense:{armor:300}})
  for(const h of g.heroes)if(h.team)Object.assign(h,{x:50,y:50})
  g.tick(1/30)
  const forecast=defenseAlert(g)
  assert.equal(forecast.name,'Fountain')
  assert.ok(forecast.impact.loss>0&&forecast.impact.loss<10000)
  while(g.time<forecast.at)g.tick(1/30)
  assert.equal(u.hp,forecast.impact.remaining)
  for(let i=0;i<30&&!g.shots.length;i++)g.tick(1/30)
  assert.equal(defenseAlert(g).impact.label,'Lethal')
})

test('the defensive item prompt and damage badge agree before and after guarding a fountain shot',()=>{
  const g=new Match(heroes.find(h=>h.id===109),{autoAttack:false}),u=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  u.gold=10000
  assert.ok(purchase(u,indexOf(1239)))
  Object.assign(u,fountains[1].slots[1])
  for(const h of g.heroes)if(h.team)Object.assign(h,{x:50,y:50})
  g.tick(1/30)
  const forecast=defenseAlert(g),hp=u.hp
  assert.equal(forecast.impact.label,'Lethal')
  assert.equal(moonThreat(g,u)?.at,forecast.at)
  assert.ok(useActive(g,u))
  assert.equal(defenseAlert(g).impact.label,'Immune')
  assert.equal(moonThreat(g,u),undefined)
  while(g.time<forecast.at)g.tick(1/30)
  assert.equal(u.hp,hp)
})

test('replays, spectators and basic alerts never infer future health from a recorded bolt',()=>{
  const {g,u,flight}=scene()
  const basic=defenseAlert(g,false)
  assert.equal(basic.at,undefined)
  assert.equal(basic.impact,undefined)
  assert.equal(basic.label,flight().label)
  for(const key of ['replay','botPlayer']){
    g[key]=true
    assert.equal(defenseAlert(g).impact,undefined)
    g[key]=false
  }
  u.recall=flight().at-.1
  assert.equal(defenseAlert(g).impact,undefined)
  u.recall=flight().at
  assert.equal(defenseAlert(g).impact.loss,513)
  u.life++
  assert.equal(defenseAlert(g),undefined)
})

test('the earliest bolt sets the countdown regardless of registration order or source',()=>{
  const {g,u,flight}=scene()
  const shot=g.shots.find(s=>s.v===u)
  const extra=(kind,gap)=>({u:{kind,team:1},life:u.life,v:u,x:u.x+gap,y:u.y,speed:30})
  const crystal=extra('base',6),spring=extra('fountain',1)
  g.shots.push(crystal,spring,extra('hero',1),{...shot,done:true},{...shot,life:0},
    {...shot,v:g.heroes[1]},{...shot,u:g.bases[0]})
  assert.deepEqual(flight(),{at:1802/30,name:'Fountain',label:'3 shots incoming'})
  g.shots.reverse()
  assert.equal(flight().name,'Fountain')
  spring.done=true
  assert.deepEqual(flight(),{at:1807/30,name:'Crystal',label:'2 shots incoming'})
  crystal.done=true
  assert.equal(flight().label,'Tower shot incoming')
  u.life++
  assert.equal(flight(),undefined)
})

test('an alert points back from a free part of the safe area even on short phones',()=>{
  const safe={left:35,right:720,top:8,bottom:301}
  const map={left:35,right:165,top:8,bottom:138}
  const dock={left:350,right:720,top:192,bottom:301}
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
  for(const [px,py] of [[-500,120],[950,500],[400,-200],[400,600]]){
    const box=fireSlot(px,py,safe,[map,dock],[])
    assert.ok(box.left>=safe.left&&box.right<=safe.right&&box.top>=safe.top&&box.bottom<=safe.bottom)
    assert.ok(!overlaps(box,map)&&!overlaps(box,dock))
  }
  const next=fireSlot(450,-200,safe,[],[])
  assert.ok(!overlaps(next,fireSlot(450,-200,safe,[],[next])))
  assert.equal(fireSlot(0,0,safe,[safe],[]),undefined)
})

test('a charged tower shot can catch Nimbus or expire on the way to the landed rider',()=>{
  for(const [gap,remaining] of [[-6,3],[-6,7],[6,7]]){
    const {g,u,d,step,flight}=scene(heroes.find(h=>h.id===167))
    const [bolt]=g.shots
    for(const other of g.defenses)if(other!==d)other.hp=0
    assert.equal(bolt.speed,battlefieldActions.tower.speed/1000)
    assert.ok(Math.abs(bolt.flyAt-g.time-battlefieldActions.tower.charge/1000)<1e-8)
    d.hp=0
    const r=Math.hypot(d.x-u.spawn.x,d.y-u.spawn.y)
    Object.assign(u,{x:d.x+(d.x-u.spawn.x)*gap/r,y:d.y+(d.y-u.spawn.y)*gap/r,recall:g.time+remaining})
    assert.ok(rideNimbus(u,g.time))
    const state=()=>[g.time,g.seed,bolt.x,bolt.y,bolt.towerPath.length,u.x,u.y,u.nimbus.safe.x,u.nimbus.safe.y]
    const before=state(),warning=defenseAlert(g),hp=u.hp
    assert.deepEqual(state(),before)
    if(remaining===3){
      assert.equal(warning,undefined)
      assert.equal(defenseAlert(g,false),undefined)
      assert.equal(incomingHits(g,u)?.find(hit=>hit.structure),undefined)
      while(g.time<bolt.expires){
        assert.ok(g.shots.includes(bolt))
        assert.equal(flight(),undefined)
        step()
      }
      assert.ok(u.landedAt&&u.landedAt<bolt.expires)
      assert.ok(!g.shots.includes(bolt))
      step(4)
      assert.equal(u.hp,hp)
      continue
    }
    const {at,impact}=warning
    assert.ok(at<u.recall&&at<=bolt.expires&&impact)
    assert.equal(Math.round((at-g.time)*30),gap<0?38:16)
    while(g.time<at){
      if(at<=g.time+.9)assert.equal(incomingHits(g,u)?.find(hit=>hit.structure)?.at,at)
      assert.equal(flight()?.at,at)
      assert.equal(u.hp,hp)
      step()
    }
    assert.ok(!u.landedAt)
    assert.equal(flight(),undefined)
    assert.ok(u.hp<hp)
    assert.equal(u.hp,impact.remaining)
  }
})

test('expired contacts cannot extend a warning, inflate the count or spend a shield',()=>{
  const {g,u,d,flight}=scene()
  const [bolt]=g.shots,at=flight().at
  Object.assign(u,{shield:80,shieldUntil:g.time+1})
  const late={...bolt,expires:at-1/30}
  const crystal={...bolt,u:g.bases[d.team],expires:at}
  g.shots=[late,crystal]
  for(const warning of [defenseAlert(g),flight(),defenseAlert(g,false)]){
    assert.equal(warning.label,'Crystal shot incoming')
  }
  const {impact}=defenseAlert(g)
  assert.equal(impact.count,1)
  g.shots=[crystal]
  assert.deepEqual(defenseAlert(g).impact,impact)
  g.shots=[late]
  assert.equal(defenseAlert(g),undefined)
  assert.equal(flight(),undefined)
})

test('a crystal tracks Nimbus until the bolt expires without predicting a hit',()=>{
  const {g,u,step,flight}=scene(heroes.find(h=>h.id===167))
  const base=g.bases[1]
  for(const d of g.defenses)if(d.kind==='tower')d.hp=0
  g.shots.length=0
  Object.assign(u,{x:base.x-7,y:base.y+5,recall:g.time+2})
  assert.ok(rideNimbus(u,g.time))
  const warning=towerDanger(g)
  assert.ok(warning?.d===base)
  step()
  assert.equal(base.attackAt,warning.at)
  assert.equal(towerDanger(g),undefined)
  const shot=g.shots.find(s=>s.u===base),hp=u.hp
  assert.equal(shot.expires,g.time+4.95)
  g.defend=()=>{}
  for(let i=0;i<149;i++){
    assert.equal(flight(),undefined)
    assert.ok(!shot.done)
    step()
  }
  assert.ok(shot.done&&u.landedAt)
  assert.equal(u.hp,hp)
})

test('the incoming countdown tracks a held heading through the APK charge, release and last flight step',()=>{
  for(const [x,y] of [[1,0],[-1,0],[0,1],[-Math.SQRT1_2,Math.SQRT1_2]]){
    const {g,u,d,step}=scene(),bolt=g.shots[0]
    d.hp=0
    g.input.move={x,y}
    Object.assign(u,{rescue:700,rescueUntil:g.time+.65})
    const snapshot=()=>[g.time,u.x,u.y,u.rescue,u.runDistance,bolt.x,bolt.y,bolt.towerPath.length,g.seed]
    const before=snapshot(),expected=defenseAlert(g)
    assert.deepEqual(snapshot(),before)
    assert.equal(bolt.speed,battlefieldActions.tower.speed/1000)
    assert.equal(expected.impact.label,x===1?'Shielded':'−513 HP')
    for(let i=0;i<40&&!bolt.done;i++){
      const {at,impact}=defenseAlert(g)
      assert.equal(at,expected.at)
      assert.equal(impact.label,expected.impact.label)
      if(at<=g.time+.9+1e-8)assert.equal(incomingHits(g,u).find(h=>h.source===bolt).at,at)
      step()
    }
    assert.ok(bolt.done)
    assert.equal(g.time,expected.at)
    assert.equal(u.hp,expected.impact.remaining)
  }
})

test('a shielded hit slows Sprint, Divine Wind or Kaizer before a later bolt checks shield expiry',()=>{
  for(const mode of ['sprint','wind','blade'])for(const immune of [false,true]){
    const {g,u,d,step}=scene(heroes.find(h=>h.id===(mode==='blade'?193:166)))
    const t=g.time,bolt=g.shots[0],fast=mode==='sprint'?15:16
    Object.assign(u,{x:d.x-5.5,hp:310,shield:800,shieldUntil:t+(fast+.5)/30,immune:immune?t+.1:0})
    if(mode==='blade')u.ranks[1]=6
    else u.boots=1426
    if(mode==='sprint')u.sprintUntil=t+5
    g.input.move.x=1
    g.shots.push({u:g.bases[1],x:u.x+2,y:u.y,speed:30,v:u,life:u.life,damage:180})
    const before=[u.x,u.lastFight,u.shield,u.combatUntil,bolt.x,g.seed]
    const alert=defenseAlert(g),later=alert.followUps[0]
    assert.equal(alert.impact.label,immune?'Immune':'Shielded')
    assert.equal(later.impact.label,immune?'Shielded':'Lethal')
    assert.equal(Math.round((later.at-t)*30),immune?fast:fast+1)
    assert.equal(incomingHits(g,u).find(h=>h.source===bolt).at,later.at)
    assert.deepEqual([u.x,u.lastFight,u.shield,u.combatUntil,bolt.x,g.seed],before)
    step(2)
    assert.equal(defenseAlert(g).at,later.at)
    while(g.time<later.at){assert.ok(!bolt.done);step()}
    assert.ok(bolt.done)
    assert.equal(u.hp,later.impact.remaining)
  }
})

test('the next lock and escape arrow use combat speed from the first shielded hit',()=>{
  for(const gap of [3.5,4])for(const immunity of [0,.1,.2]){
    const {g,u,d,step}=scene(heroes.find(h=>h.id===166))
    Object.assign(u,{x:d.x-gap,sprintUntil:g.time+5,boots:1426,shield:800,shieldUntil:g.time+2,
      immune:g.time+immunity})
    g.shots.push({u:g.bases[1],x:u.x+2,y:u.y,speed:30,v:u,life:u.life,damage:180})
    // The crystal hits in two ticks at rest and three when fleeing.
    // At exactly 0.1s the protection has expired on the escape path.
    const escapes=immunity>.1||gap===4
    assert.equal(!!towerDanger(g).exit,escapes)
    g.input.move.x=-1
    const risk=towerDanger(g)
    assert.equal(!!risk,!escapes)
    assert.ok(!risk?.exit)
    step(30)
    assert.equal(d.chain,escapes?0:2)
    assert.equal(d.focus===u,!escapes)
    if(risk)assert.equal(d.attackAt,risk.at)
  }
})

test('turning between ticks changes the earliest defense and which shield the first hit spends',()=>{
  const {g,u,d,step}=scene()
  const shot=(source,x,damage)=>({u:source,v:u,life:u.life,x:u.x+x,y:u.y,speed:30,damage})
  const left=shot(d,-5,120),right=shot(g.bases[1],5,300)
  g.shots=[left,right]
  Object.assign(u,{rescue:150,rescueUntil:g.time+.5})
  const still=defenseAlert(g)
  assert.equal(still.impact.count,2)
  assert.equal(still.impact.loss,270)
  g.input.move.x=-1
  const away=defenseAlert(g)
  assert.equal(away.name,'Tower')
  assert.equal(away.impact.label,'Shielded')
  g.input.move.x=1
  const toward=defenseAlert(g)
  assert.equal(toward.name,'Crystal')
  assert.equal(toward.label,'2 shots incoming')
  assert.equal(toward.impact.count,1)
  assert.equal(toward.impact.loss,150)
  assert.equal(u.rescue,150)
  step(5)
  assert.equal(u.hp,toward.impact.remaining)
  assert.ok(right.done&&!left.done)
  assert.equal(defenseAlert(g).name,'Tower')
})

test('a completed flick contributes one step and cannot move a hero before the impact tick',()=>{
  const {g,u,step}=scene()
  const stationary=defenseAlert(g)
  const flick=g.input.flick={x:-1,y:0}
  const expected=defenseAlert(g)
  assert.equal(Math.round((expected.at-stationary.at)*30),1)
  assert.equal(g.input.flick,flick)
  g.input.move=flick
  delete g.input.flick
  assert.ok(defenseAlert(g).at>expected.at)
  step()
  g.input.move={x:0,y:0}
  assert.equal(defenseAlert(g).at,expected.at)
  step(20)
  g.input.move.x=1
  assert.equal(defenseAlert(g).at,expected.at)
  step()
  assert.equal(u.hp,expected.impact.remaining)
})

test('movement forecasts respect a partial stun and never infer control during a replay or held attack',()=>{
  const {g,u,step,flight}=scene()
  const stationary=flight().at
  g.input.move.x=1
  for(const [obj,key] of [[g,'botPlayer'],[g,'replay'],[g.input,'attack']]){
    obj[key]=true
    assert.equal(defenseAlert(g).at,stationary)
    obj[key]=false
  }
  const free=defenseAlert(g).at
  u.stun=g.time+.31
  const held=defenseAlert(g)
  assert.ok(free<held.at&&held.at<stationary)
  for(let i=0;i<30&&g.shots.length;i++)step()
  assert.equal(g.time,held.at)
  assert.equal(u.hp,held.impact.remaining)
})

function crossfire(){
  const match=scene(heroes.find(h=>h.id===142))
  const {g,u}=match
  Object.assign(u,{hp:310,shield:200,shieldUntil:g.time+1})
  const crystal={u:g.bases[1],x:u.x+2,y:u.y,speed:30,v:u,life:u.life,damage:180}
  g.shots.push(crystal)
  return {...match,crystal}
}

test('a shielded first shot warns of a later lethal tower bolt or death save before either lands',()=>{
  for(const outcome of ['Lethal','Destiny','Revive']){
    const {g,u,d,step}=crossfire()
    const tower=g.shots[0]
    const at=g.time+(battlefieldActions.tower.charge/1000+6/tower.speed)
    if(outcome==='Destiny')Object.assign(u,{weapons:new Set([1127]),curtainReady:at})
    if(outcome==='Revive')Object.assign(u,{defenseItems:new Set([1337]),reviveReady:at})
    d.hp=0
    const state=()=>[u.hp,u.shield,u.curtainAt,u.revives,g.time,g.shots.length,tower.x,tower.y,g.seed]
    const before=state()
    const alert=defenseAlert(g)
    assert.deepEqual(state(),before)
    assert.equal(alert.name,'Crystal')
    assert.equal(alert.impact.label,'Shielded')
    assert.equal(alert.impact.remaining,310)
    assert.equal(alert.followUps.length,1)
    assert.equal(alert.critical,alert.followUps[0])
    assert.equal(alert.critical.name,'Tower')
    assert.ok(Math.abs(alert.critical.at-at)<1e-8)
    assert.equal(alert.critical.impact.label,outcome)
    assert.equal(alert.critical.impact.lethal,outcome==='Lethal')
    assert.equal(alert.critical.impact.remaining,outcome==='Destiny'?1:0)
    step(2)
    assert.equal(u.shield,20)
    assert.deepEqual(defenseAlert(g).impact,alert.critical.impact)
    step(19)
    assert.equal(u.hp,alert.critical.impact.remaining)
    assert.equal(!!u.sanctuary,outcome==='Revive')
    assert.equal(!!u.curtainAt,outcome==='Destiny')
  }
})

test('later volleys share shields in arrival order and an immune opening does not spend them',()=>{
  for(const immune of [true,false]){
    const {g,u,crystal,step}=crossfire()
    u.hp=1200
    if(immune)u.immune=g.time+.1
    const extra={...crystal,x:u.x+4,damage:100}
    g.shots.push(extra,{...extra,damage:125})
    const alert=defenseAlert(g)
    assert.equal(alert.impact.label,immune?'Immune':'Shielded')
    assert.equal(alert.critical,undefined)
    const [pair,final]=alert.followUps
    assert.equal(pair.impact.count,2)
    assert.equal(pair.impact.loss,immune?25:205)
    step(4)
    assert.equal(u.hp,pair.impact.remaining)
    assert.deepEqual(defenseAlert(g).impact,final.impact)
    step(17)
    assert.equal(u.hp,final.impact.remaining)
  }
})

test('an uncertain arrival cannot leak a later forecast or hide an earlier reliable one',()=>{
  const {g,u,crystal}=crossfire()
  const tower=g.shots[0]
  const check=()=>{
    const alert=defenseAlert(g)
    assert.equal(alert.impact.label,'Shielded')
    assert.equal(alert.critical,undefined)
    assert.equal(alert.followUps,undefined)
  }
  g.shots.push({...tower,damage:undefined})
  check()
  g.shots.pop()
  u.recall=g.time+.3
  assert.equal(defenseAlert(g).critical.impact.label,'Lethal')
  u.immune=g.time+.1
  assert.equal(defenseAlert(g).followUps,undefined)
  u.recall=u.immune=0
  g.shots.push({...crystal,damage:undefined})
  assert.equal(defenseAlert(g).impact,undefined)
  g.shots.pop()
  assert.equal(defenseAlert(g,false).critical,undefined)
  g.replay=true
  assert.equal(defenseAlert(g).followUps,undefined)
})

test('an immune arrival shows a queued heal without interrupting the following pulses',()=>{
  const {g,u,step}=crossfire()
  u.immune=g.time+.1
  assert.ok(g.recover(u))
  const {impact,followUps}=defenseAlert(g)
  assert.equal(impact.label,'Immune')
  assert.equal(impact.loss,0)
  step(2)
  assert.equal(u.hp,impact.remaining)
  assert.ok(u.hp>310&&u.recoverUntil>g.time)
  assert.equal(u.shield,200)
  step(19)
  assert.equal(u.hp,followUps[0].impact.remaining)
  assert.equal(u.recoverUntil,0)
})

test('Lu Bu loses defense shots on the APK takeoff tick, even on an exact tie',()=>{
  for(const delay of [0,2,3,4]){
    const {g,u,step,d}=scene(heroes.find(h=>h.id===123))
    Object.assign(u,{ranks:[1,1,1],hp:300})
    step(delay)
    const arrival=defenseAlert(g).at
    assert.equal(defenseAlert(g).impact.label,'Lethal')
    assert.ok(g.cast(u,2,{x:-1,y:0,distance:6}))
    const lift=g.time+luBuActions.leap.windup/1000
    const bolt=g.shots[0],hit=delay===4
    const forecast=defenseAlert(g)
    assert.equal(forecast.dodged,hit?undefined:1)
    assert.equal(forecast.impact?.label,hit?'Lethal':undefined)
    assert.equal(defenseAlert(g,false).label,'Tower shot incoming')
    assert.equal(!!incomingHits(g,u)?.some(h=>h.source===bolt),hit)
    assert.equal(towerDanger(g),undefined)
    assert.equal(d.focus,u)
    assert.ok(Math.abs(forecast.at-(hit?arrival:lift))<1e-8)
    if(delay===3)assert.equal(forecast.at,arrival)
    while(g.time<forecast.at){
      assert.equal(defenseAlert(g).at,forecast.at)
      assert.ok(!bolt.done&&u.hp===300)
      step()
    }
    assert.ok(bolt.done)
    assert.equal(u.hp,hit?0:300)
    assert.equal(defenseAlert(g),undefined)
    assert.equal(d.focus,null)
  }
})

test('only surviving the earlier volley earns the takeoff dodge, including a bolt due after landing',()=>{
  for(const survives of [false,true]){
    const {g,u,step}=scene(heroes.find(h=>h.id===123))
    Object.assign(u,{ranks:[1,1,1],hp:100,shield:survives?200:0,shieldUntil:g.time+.5})
    const crystal={u:g.bases[1],v:u,life:u.life,x:u.x+2,y:u.y,speed:30,damage:150}
    g.shots.push(crystal,{...crystal,speed:1})
    assert.ok(g.cast(u,2,{x:-1,y:0,distance:6}))
    const alert=defenseAlert(g)
    assert.equal(alert.label,'Crystal shot incoming')
    assert.equal(alert.impact.label,survives?'Shielded':'Lethal')
    assert.equal(alert.takeoff?.dodged,survives?2:undefined)
    assert.ok(!alert.critical)
    assert.deepEqual(incomingHits(g,u).map(hit=>hit.source),[crystal])
    step(2)
    assert.equal(u.hp,alert.impact.remaining)
    if(survives){
      assert.deepEqual(defenseAlert(g),alert.takeoff)
      step(16)
      assert.equal(g.shots.length,0)
      assert.equal(u.hp,100)
    }
  }
})

test('a landing starts a fresh tower chain at the destination unless a minion takes the lock first',()=>{
  for(const mode of ['inside','outside','covered']){
    const {g,u,d,step}=scene(heroes.find(h=>h.id===123))
    u.ranks=[1,1,1]
    assert.ok(g.cast(u,2,{x:mode==='outside'?-1:1,y:0,distance:4}))
    const land=g.time+luBuActions.leap.landing/1000
    step(18)
    assert.equal(d.focus,null)
    assert.equal(d.chain,0)
    if(mode==='covered')g.add(0,'minion',{x:d.x-2,y:d.y},10000,20,10)
    const risk=towerDanger(g)
    if(mode==='inside'){
      assert.ok(risk.d===d)
      assert.deepEqual(risk.route,u.halberd.to)
      assert.equal(risk.at,land)
      assert.ok(!risk.locked)
    }else assert.equal(risk,undefined)
    step(26)
    assert.ok(d.focus!==u)
    step()
    assert.equal(g.time,land)
    assert.equal(d.focus===u,mode==='inside')
    assert.equal(d.chain,mode==='inside'?1:0)
    if(mode==='inside')assert.equal(d.attackAt,risk.at)
  }
})

test('Souleater pays for its conversion before tower damage on the same tick',()=>{
  for(const delay of [8,9,10]){
    const {g,u,d,step}=scene(heroes.find(h=>h.id===123)),e=g.heroes[5]
    g.shots.length=0
    Object.assign(d,{focus:null,next:0,busy:0,chain:0,stun:g.time+delay/30})
    Object.assign(u,{hp:180,ranks:[1,1,1]})
    Object.assign(e,{x:u.x-3,y:u.y})
    assert.ok(g.cast(u,1,{x:-1,y:0}))
    Object.assign(e,e.spawn)
    step(delay)
    const {impact,at}=defenseAlert(g)
    assert.equal(u.shield,350)
    assert.equal(impact.remaining,delay<9?17:0)
    assert.equal(impact.lethal,delay>=9)
    if(delay===9)assert.equal(at,u.soulNext)
    step(21)
    assert.equal(g.time,at)
    assert.equal(u.hp,impact.remaining)
  }
})

test('a remote hero keeps the earliest threat and a committed bolt takes priority',()=>{
  const pit={entering:true,name:'Roar',at:1.3,count:4}
  const tower={d:{kind:'tower'},cover:true,at:1.4}
  const warning=remoteThreat(null,tower,1,pit)
  assert.equal(warning.detail,'Roar ×4 · 0.3s')
  assert.equal(warning.badge,'Entering')
  assert.equal(remoteThreat(null,tower,1,{...pit,at:1.5}).badge,'Last minion')
  assert.equal(remoteThreat(null,null,1,{...pit,entering:false,flash:'Inside'}),undefined)
  const slam={inside:true,at:1.1,name:'Pit slam',count:1}
  assert.equal(remoteThreat(null,null,1,slam).detail,'Pit slam · 0.10s')
  assert.equal(remoteThreat(null,null,1,slam).badge,'In range')
  const bolt={name:'Crystal',at:1.7,impact:{label:'Lethal',lethal:true}}
  const danger=remoteThreat({critical:bolt},tower,1,slam)
  assert.equal(danger.detail,'Crystal shot ~0.7s')
  assert.equal(danger.badge,'Lethal')
})

test('released tower and crystal bolts follow Blade Tempest before checking shield expiry',()=>{
  for(const crystal of [false,true])for(const follow of [false,true])for(const x of [-1,1]){
    const g=new Match(heroes.find(h=>h.id===193),{autoAttack:false})
    const u=g.player,d=crystal?g.bases[1]:g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
    g.bot=()=>{}
    g.wave=Infinity
    g.time=60
    Object.assign(d,{x:54,y:48})
    Object.assign(u,{x:48,y:48,ranks:[1,1,1],shield:2000,shieldUntil:60+(crystal?16:23)/30})
    g.tick(1/30)
    const bolt=g.shots.find(s=>s.u===d&&s.v===u)
    assert.ok(bolt)
    if(follow){
      u.empowered=g.time+4
      g.attack(u,null,{x,y:0})
    }else assert.ok(g.cast(u,1,{x,y:0}))
    assert.ok(u.tempestDash)
    const expected=defenseAlert(g)
    assert.equal(expected.impact.label==='Shielded',x===1)
    assert.equal(defenseFlight(g.shots,u,g.time).at,expected.at)
    // The held retreat resumes after landing. Even out of range,
    // the original bolt remains live and can outlast a shield.
    if(!crystal&&x===-1)g.input.move.x=-1
    const before=[u.x,u.y,u.shield,u.tempestDash.end,bolt.x,bolt.y,g.seed]
    const alert=defenseAlert(g)
    assert.deepEqual([u.x,u.y,u.shield,u.tempestDash.end,bolt.x,bolt.y,g.seed],before)
    if(g.input.move.x)assert.ok(alert.at>expected.at)
    for(let i=0;i<45&&!bolt.done;i++){
      assert.equal(defenseAlert(g).at,alert.at)
      const aid=incomingHits(g,u)?.find(h=>h.source===bolt)
      assert.equal(aid?.at,alert.at<=g.time+.9+1e-8?alert.at:undefined)
      g.tick(1/30)
    }
    assert.ok(bolt.done)
    assert.equal(g.time,alert.at)
    assert.equal(u.hp,alert.impact.remaining)
  }
})

test('an interrupted Blade Tempest no longer moves the incoming tower contact',()=>{
  const {g,u,step}=scene(heroes.find(h=>h.id===193))
  const still=defenseAlert(g).at
  u.ranks[1]=1
  assert.ok(g.cast(u,1,{x:-1,y:0}))
  assert.ok(defenseAlert(g).at>still)
  u.stun=g.time+1
  assert.equal(defenseAlert(g).at,still)
  assert.equal(incomingHits(g,u).find(h=>h.structure).at,still)
  step(21)
  assert.ok(!u.tempestDash&&u.hp<u.max)
})

test('Crimson slows a retreat once per projectile even when Hou Yi fires three shafts',()=>{
  for(const count of [1,3])for(const resist of [false,true]){
    for(const gap of [5.8,6,6.2,6.4,6.6]){
      const {g,u,d,step}=underFire(169,6.5,gap,{multi:count===3?64:0,crimson:64})
      if(resist)u.indomitable=62
      while(g.time<60.4&&g.shots.some(s=>s.launch))step()
      g.input.move.x=-1
      const bolt=g.shots.find(s=>s.u===d)
      const plan=defenseAlert(g),danger=towerDanger(g,null,null,plan)
      assert.equal(plan.slows?.length??0,resist?0:1)
      assert.equal(u.chillStacks,undefined)
      const at=incomingHits(g,u)?.find(hit=>hit.source===bolt)?.at
      while(!bolt.done&&g.time<61.02)step()
      assert.equal(g.time,plan.followUps.at(-1).at)
      assert.equal(g.time,at)
      assert.equal(u.chillStacks,resist?undefined:1)
      while(g.time<61.02)step()
      assert.equal(d.attackAt>61,!!danger?.d)
    }
  }
})
