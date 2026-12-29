import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {healAim,queuedHealAim} from '../web/heal-aim.js'
import {shape} from '../web/aim.js'
import {requestSkill} from '../web/skill-buffer.js'
import {teamEvents} from '../web/song-flow.js'
import {advanceTime} from '../web/match-clock.js'
import {rideNimbus} from '../web/wukong.js'
import {snapshot,restoreReport} from '../web/history.js'

test('Ally healing counts health actually restored to friendly heroes and survives history reloads',()=>{
  const g=new Match(heroes.find(h=>h.id===184)),[p,a,b]=g.heroes
  g.bot=g.defend=()=>{};g.wave=Infinity
  for(const u of [p,a,b])Object.assign(u,{x:50,y:50})
  p.hp-=500;a.hp-=10;b.hp-=500;b.wounded=3
  const m=g.add(0,'minion',{x:50,y:50},500,0,0)
  m.hp=80
  g.cast(p,0)
  g.tick(.1)
  assert.equal(p.healing,10+30)
  assert.equal(m.hp,110)
  g.useCommon(p)
  assert.ok(Math.abs(p.healing-40-.075*b.max)<1e-8)
  g.winner=0
  const report=snapshot(g)
  assert.equal(restoreReport(report).player.healing,p.healing)
  delete report.heroes[0].healing
  assert.equal(restoreReport(report).player.healing,0)
})

test('Heal aim follows the exact range, penalties, Bloodline and missing HP of the actual cast',()=>{
  const g=new Match(heroes.find(h=>h.id===184)),[p,a,b,c,d]=g.heroes
  for(const [i,h] of [p,a,b,c,d].entries())
    Object.assign(h,{x:50+3*i,y:50,hp:1000,max:4000})
  p.hp=3900
  b.defenseItems=new Set([1334])
  c.wounded=1
  const aim=()=>healAim(g,shape(p.hero,3,'heal'))
  const before=g.heroes.map(h=>h.hp)
  const plan=aim()
  assert.equal(plan.name,'Heal')
  assert.deepEqual(plan.targets.map(h=>h.amount),[100,600,810,300])
  assert.deepEqual(before,g.heroes.map(h=>h.hp))
  g.input.cancel=true
  assert.equal(aim(),undefined)
  g.input.cancel=false
  assert.ok(g.useCommon(p))
  assert.deepEqual(g.heroes.slice(0,5).map((u,i)=>Math.round(u.hp-before[i])),[100,600,810,300,0])
})

test('Hymn and Tune keep full-health recipients, switch by HP fraction and clear on a failed aim',()=>{
  const g=new Match(heroes.find(h=>h.id===184)),[p,a,b]=g.heroes
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(a,{x:54,y:50,hp:2000,max:4000})
  Object.assign(b,{x:55,y:50,hp:2100,max:5000})
  const aim=i=>healAim(g,shape(p.hero,i))
  assert.deepEqual(aim(0).targets.map(row=>row.amount),[0,60])
  assert.equal(aim(2).targets[0].target===b,true)
  b.x=55.001
  assert.equal(aim(2).targets[0].target===a,true)
  assert.equal(aim(1),undefined)
  g.input.castError='No mana'
  assert.equal(aim(0),undefined)
})

function openingPulse(id,d,leadAim,caster=184){
  const pick=id=>heroes.find(h=>h.id===id)
  const g=new Match(pick(caster),{autoAttack:false,leadAim}),p=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  const ally=Object.assign(g.makeHero(pick(id),p.team,1),{
    x:p.x+d,y:p.y,hp:500,max:4000,ranks:[1,1,1],nextShop:100
  })
  g.heroes.push(ally)
  g.units.push(ally)
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,p,ally,step}
}

test('queued songs select allies after the dash step on the opening pulse, even with Lead off',()=>{
  for(const lead of [false,true])for(const slot of [0,2])for(const mode of ['in','out','interrupted']){
    const enter=mode!=='out',inside=mode==='in'
    const {g,p,ally,step}=openingPulse(193,(slot?5:4)+(enter?1:-1),lead)
    assert.ok(g.cast(ally,1,{x:enter?-1:1,y:0}))
    if(mode==='interrupted')ally.stun=.4
    p.stun=5/30
    ally.wounded=6/30
    const before=[ally.x,ally.hp,ally.tempestDash,p.mana,g.queue.length]
    const aim=()=>healAim(g,shape(p.hero,slot)).targets
    const targets=aim()
    assert.equal(targets.find(row=>row.target===ally)?.amount,inside?(slot?90:60):undefined)
    assert.ok(!targets.some(row=>row.target===p&&'point' in row))
    if(slot)assert.equal(targets[0].target,inside?ally:p)
    assert.deepEqual([ally.x,ally.hp,ally.tempestDash,p.mana,g.queue.length],before)
    assert.ok(requestSkill(g,slot))
    assert.ok(g.input.bufferedSkill)
    step(5)
    if(slot&&!enter)assert.ok(ally.x-p.x<5)
    const [first]=teamEvents(g,p.team,p.team,6/30)
    assert.equal(first.targets.includes(ally),inside)
    step(1)
    if(inside)assert.deepEqual(targets.find(row=>row.target===ally).point,{x:ally.x,y:ally.y})
    if(slot)assert.equal(p.recipient,targets[0].target)
    assert.equal(Math.round(p.healing??0),inside?(slot?90:60):0)
  }
})

test('steering through silence moves the opening song ring and Hymn speeds up its final step',()=>{
  for(const slot of [0,2])for(const heading of [-1,1]){
    const {g,p,ally,step}=openingPulse(169,(slot?5:4)+heading*.27,false)
    p.silence=2/30
    g.input.move.x=heading
    const x=p.x,targets=healAim(g,shape(p.hero,slot)).targets
    const expects=heading>0?!slot:!!slot
    assert.equal(targets.some(row=>row.target===ally),expects)
    assert.equal(p.x,x)
    assert.ok(!p.songEnd)
    assert.ok(requestSkill(g,slot))
    step(2)
    const self=targets.find(row=>row.target===p)
    if(self)assert.deepEqual(self.point,{x:p.x,y:p.y})
    step(1)
    assert.equal(!!(slot?p.recipient===ally:ally.hymnPulse),expects)
  }
})

test('a queued Tune can protect a teammate mid-leap at the airborne position',()=>{
  for(const enter of [false,true]){
    const {g,p,ally,step}=openingPulse(123,enter?7:3,false)
    assert.ok(g.cast(ally,2,{x:enter?-1:1,y:0,distance:4}))
    step(16)
    p.stun=advanceTime(g.time,5/30)
    const target=healAim(g,shape(p.hero,2)).targets[0].target
    assert.equal(target,enter?ally:p)
    assert.ok(requestSkill(g,2))
    step(6)
    assert.ok(ally.untargetableUntil>g.time)
    assert.equal(p.recipient,target)
    assert.ok(target.wardEnd>g.time)
  }
})

test('Hymn reaches a Nimbus rider before the pulse tick’s flight step',()=>{
  for(const ticks of [3,4]){
    const {g,p,ally,step}=openingPulse(167,8,false)
    Object.assign(ally,{recall:5,spawn:{x:0,y:50}})
    assert.ok(rideNimbus(ally,-.65))
    const before=structuredClone(ally.nimbus)
    p.stun=ticks/30
    const row=healAim(g,shape(p.hero,0)).targets.find(r=>r.target===ally)
    assert.equal(!!row,ticks===4)
    assert.deepEqual(ally.nimbus,before)
    assert.ok(requestSkill(g,0))
    step(ticks)
    if(row)assert.deepEqual(row.point,{x:ally.x,y:ally.y})
    const [first]=teamEvents(g,p.team,p.team,(ticks+1)/30)
    assert.equal(first.targets.includes(ally),!!row)
    step(1)
    assert.equal(!!ally.hymnPulse,!!row)
  }
})

for(const [id,name] of [[166,'Charge'],[167,'staff'],[537,'Thunderblaze']])
test('queued Hymn, Tune and Time Flux check '+name+' on their own activation tick',()=>{
  for(const slot of [0,1,2])for(const mode of ['in','out','interrupted'])for(const lead of [true,false]){
    const flux=slot===1,enter=mode!=='out',covered=mode==='in'
    const radius=flux?8:slot?5:4
    const {g,p,ally,step}=openingPulse(id,radius+(enter?.55:-.55),lead,flux?118:184)
    // Keep each attack on the same clear strip of the river.
    if(flux){p.x-=3;ally.x-=3}
    const x=enter?-1:1
    if(id===537)assert.ok(g.cast(ally,0,{x,y:0}))
    else{
      if(id===166)ally.charge=4
      else ally.empowered=4
      g.attack(ally,g.add(1,'minion',{x:ally.x+3*x,y:ally.y},5000,1,1))
      assert.ok(ally.staffDash||ally.chargeDash)
    }
    p.silence=5/30
    const aim=()=>healAim(g,shape(p.hero,slot)).targets.find(r=>r.target===ally)
    const before=[ally.x,ally.y,ally.hp,p.mana,g.queue.length]
    assert.equal(!!aim(),enter,name+" "+slot+" "+mode)
    if(mode==='interrupted')ally.stun=.5
    const row=aim()
    assert.equal(!!row,covered)
    assert.deepEqual([ally.x,ally.y,ally.hp,p.mana,g.queue.length],before)
    assert.ok(requestSkill(g,slot))
    const queued=()=>queuedHealAim(g).targets.find(r=>r.target===ally)
    assert.deepEqual(queued(),row)
    step(3)
    assert.equal(!!queued(),covered)
    step(2)
    assert.equal(queuedHealAim(g),undefined)
    if(flux)assert.equal(!!ally.flux,covered)
    else{
      const [first]=teamEvents(g,p.team,p.team,6/30)
      assert.equal(first.targets.includes(ally),covered)
      step(1)
      if(slot)assert.equal(p.recipient,covered?ally:p)
      assert.equal(p.healing??0,row?.amount??0)
    }
    if(covered){
      assert.ok(Math.abs(ally.x-row.point.x)<1e-7)
      assert.ok(Math.abs(ally.y-row.point.y)<1e-7)
    }
  }
})

test('queued support updates eligibility without spending a cast or reviving a stale request',()=>{
  for(const slot of [0,1,2]){
    const {g,p,ally,step}=openingPulse(169,3,false,slot===1?118:184)
    p.stun=.2
    assert.ok(requestSkill(g,slot))
    const q=g.input.bufferedSkill,until=q.until,mana=p.mana
    const covered=()=>queuedHealAim(g)?.targets.some(r=>r.target===ally)
    assert.equal(covered(),true)
    ally.x+=10
    assert.equal(covered(),false)
    ally.x-=10
    assert.equal(covered(),true)
    g.input.preview={x:1,y:0}
    assert.equal(queuedHealAim(g),undefined)
    g.input.preview=null
    g.input.cancel=true
    assert.equal(queuedHealAim(g),undefined)
    g.input.cancel=false
    q.until=.1
    assert.equal(queuedHealAim(g),undefined)
    q.until=until
    q.life--
    assert.equal(queuedHealAim(g),undefined)
    q.life++
    assert.equal(p.mana,mana)
    assert.equal(g.input.bufferedSkill,q)
    assert.equal(covered(),true)
    p.stun=1
    assert.equal(queuedHealAim(g),undefined)
    step(1)
    assert.ok(!g.input.bufferedSkill)
    assert.equal(p.cd[slot],0)
  }
})
