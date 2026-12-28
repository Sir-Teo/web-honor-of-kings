import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {defenseFlight} from '../web/structures.js'
import {towerDanger} from '../web/tower-danger.js'
import {rideNimbus} from '../web/wukong.js'
import {battlefieldActions} from '../web/assets/battlefield-actions.js'
import {incomingHits} from '../web/team-aid.js'
import {defenseAlert,fireSlot} from '../web/defense-alert.js'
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
  assert.equal(impact.label,'−512 HP')
  assert.equal(impact.remaining,hp-512)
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
  assert.equal(next.impact.label,'−512 HP')
  step(19)
  assert.equal(u.hp,next.impact.remaining)
  assert.equal(defenseAlert(g),undefined)
})

test('the first arrival respects mitigation, physical immunity and shield expiry at contact',()=>{
  for(const [protection,label] of [['guard','−410 HP'],['immune','Immune'],['shield','Shielded'],['expired','−512 HP']]){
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
  for(const mode of ['rested','fighting','armor']){
    const {u,g,step}=scene(blade)
    const max=u.max
    Object.assign(u,{hp:500,combatUntil:mode==='fighting'?g.time+2:0,ranks:[0,1,1]})
    if(mode==='armor')Object.assign(u,{hp:max+700,max:max+750,armorHealth:750,armorUntil:g.time+.4})
    const before={hp:u.hp,max:u.max,armor:u.armorHealth,until:u.combatUntil}
    const {impact}=defenseAlert(g)
    assert.equal(impact.lethal,mode==='fighting')
    if(mode==='armor')assert.equal(impact.remaining,max-512)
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
  assert.equal(defenseAlert(g).impact.loss,512)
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

test('a charged tower shot follows Nimbus until contact or all the way home',()=>{
  for(const gap of [-6,6]){
    const {g,u,d,step,flight}=scene(heroes.find(h=>h.id===167))
    const [bolt]=g.shots
    for(const other of g.defenses)if(other!==d)other.hp=0
    assert.equal(bolt.speed,battlefieldActions.tower.speed/1000)
    assert.ok(Math.abs(bolt.flyAt-g.time-battlefieldActions.tower.charge/1000)<1e-8)
    d.hp=0
    const r=Math.hypot(d.x-u.spawn.x,d.y-u.spawn.y)
    Object.assign(u,{x:d.x+(d.x-u.spawn.x)*gap/r,y:d.y+(d.y-u.spawn.y)*gap/r,recall:g.time+5})
    assert.ok(rideNimbus(u,g.time-.5))
    const state=()=>[g.time,g.seed,bolt.x,bolt.y,bolt.towerPath.length,u.x,u.y,u.nimbus.safe.x,u.nimbus.safe.y]
    const before=state(),{at,impact}=defenseAlert(g),hp=u.hp
    assert.deepEqual(state(),before)
    const caught=gap>0
    assert.equal(at<u.recall,caught)
    assert.equal(!!impact,caught)
    assert.equal(incomingHits(g,u)?.find(hit=>hit.structure)?.at,caught?at:undefined)
    assert.ok(at<g.time+7)
    while(g.time<at){
      assert.equal(flight()?.at,at)
      assert.equal(u.hp,hp)
      step()
    }
    assert.equal(!!u.landedAt,!caught)
    assert.equal(flight(),undefined)
    assert.ok(u.hp<hp)
    if(caught)assert.equal(u.hp,impact.remaining)
  }
})

test('a crystal still tracks the rider after Nimbus breaks its lock',()=>{
  const {g,u,step,flight}=scene(heroes.find(h=>h.id===167))
  const base=g.bases[1]
  for(const d of g.defenses)if(d.kind==='tower')d.hp=0
  g.shots.length=0
  Object.assign(u,{x:base.x-7,y:base.y+5,recall:g.time+5})
  assert.ok(rideNimbus(u,g.time-.65))
  const warning=towerDanger(g)
  assert.ok(warning?.d===base)
  step()
  assert.equal(base.attackAt,warning.at)
  assert.equal(towerDanger(g),undefined)
  const {at,name}=flight(),hp=u.hp
  assert.equal(name,'Crystal')
  assert.ok(at>u.recall&&at<g.time+6)
  while(g.time<at){
    assert.equal(flight()?.at,at)
    assert.equal(u.hp,hp)
    step()
  }
  assert.ok(u.landedAt&&u.hp<hp)
  assert.equal(flight(),undefined)
})
