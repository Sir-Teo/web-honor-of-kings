import {breakdown} from '../web/recap-ui.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {snapshot,restoreReport} from '../web/history.js'
import {indexOf,purchase} from '../web/equipment.js'
import {useActive} from '../web/active-items.js'
import {protectingWinds} from '../web/traits.js'
import {changePracticeHero} from '../web/practice.js'

function setup(){
  const g=new Match(heroes[0])
  g.bot=g.defend=()=>{};g.wave=Infinity
  return {g,p:g.player,e:g.heroes[5]}
}

test('Recap counts only lost health and separates tower damage from hero credit',()=>{
  const {g,p,e}=setup(),hp=p.hp
  p.shield=150
  g.hurt(e,p,100,false,true)
  g.hurt(e,p,100,false,true)
  g.hurt(e,p,200,true,false,false,'Spell')
  g.hurt(g.defenses.find(u=>u.team===1&&u.kind==='tower'),p,1e6)
  const {hits}=g.lastRecap
  assert.deepEqual(hits.map(h=>h.type),['true','magic','physical'])
  assert.equal(hits[0].amount,50)
  assert.equal(hits[1].cause,'Spell')
  assert.equal(hits[2].source,'Tower')
  assert.equal(g.combatLog.at(-1).killer,e.hero)
  assert.equal(hits.reduce((s,h)=>s+h.amount,0),hp)
})

test('only recorded recaps link newest-first damage and protection rows to their own contacts',()=>{
  const {g,p,e}=setup()
  p.shield=150
  g.hurt(e,p,100,false,true)
  g.hurt(e,p,100,false,true)
  g.hurt(e,p,200,true,false,false,'Spell')
  g.hurt(e,p,1e6)
  const event=g.combatLog.at(-1)
  assert.doesNotMatch(breakdown(g.lastRecap,event),/data-review/)
  const html=breakdown(g.lastRecap,event,true)
  assert.deepEqual([...html.matchAll(/data-review="(\d+)"/g)].map(m=>+m[1]),[1,0,2,1,0])
  assert.match(html,/aria-label="Review hit · Final hit · /)
})

test('Only the last ten seconds of this life count, with overlapping control counted once',()=>{
  const {g,p,e}=setup()
  g.hurt(e,p,100)
  g.time=10
  p.stun=11;p.silence=11.5
  g.tick(.25)
  g.hurt(e,p,100)
  for(let i=0;i<7;i++)g.tick(.25)
  g.hurt(e,p,1e6)
  const first=g.lastRecap
  assert.equal(first.hits.length,2)
  assert.equal(first.controlled,1.25)
  p.deadUntil=g.time;g.tick(.1)
  g.hurt(e,p,1e6)
  assert.equal(g.lastRecap.hits.length,1)
  assert.equal(g.lastRecap.controlled,0)
  assert.equal(first.hits.length,2)
})

test('the ten-second boundary includes a partial shield hit and its control for exactly 300 ticks',()=>{
  for(const ticks of [300,301]){
    const {g,p,e}=setup()
    // The two tick timestamps differ by just over ten seconds in binary.
    const start=1624/30
    g.time=start
    p.shield=25
    g.hurt(e,p,50,false,true)
    p.stun=start+.5
    for(let i=0;i<ticks;i++)g.tick(1/30)
    p.shield=10
    g.hurt(e,p,1e6,false,true)
    const expected=ticks===300?[start,g.time]:[g.time]
    const {hits,protection,controlled}=g.lastRecap
    assert.deepEqual(hits.map(h=>h.at),expected)
    assert.deepEqual(protection.map(h=>h.at),expected)
    assert.ok(Math.abs(controlled-(ticks===300?0.5:0))<1e-8)
    g.winner=1
    const record=JSON.parse(JSON.stringify(snapshot(g)))
    assert.deepEqual(restoreReport(record).combatLog[0].recap,g.lastRecap)
    if(ticks===301)continue
    const recap=record.combatLog[0].recap
    for(const entries of [recap.hits,recap.protection]){
      for(const at of [start-1e-6,-1,Infinity,NaN,g.time+1e-9]){
        entries[0].at=at
        assert.throws(()=>restoreReport(record))
      }
      // A tolerance at the window edge must not relax chronological order.
      entries[0].at=start
      entries.splice(1,0,{...entries[0],at:start-1e-9})
      assert.throws(()=>restoreReport(record))
      entries.splice(1,1)
    }
  }
})

test('History restores player hits, escapes labels and rejects unknown types',()=>{
  const {g,p,e}=setup()
  g.hurt(e,p,1e6)
  g.winner=1
  const record=JSON.parse(JSON.stringify(snapshot(g)))
  assert.deepEqual(restoreReport(record).combatLog[0].recap,g.lastRecap)
  const hit=record.combatLog[0].recap.hits[0]
  hit.source='<script>'
  assert.equal(restoreReport(record).combatLog[0].recap.hits[0].source,'&lt;script&gt;')
  const damage=hit.amount
  hit.amount=0
  assert.throws(()=>restoreReport(record))
  hit.amount=damage
  hit.type='bad'
  assert.throws(()=>restoreReport(record))
})

test('saved death recaps group repeated hits per source, cause and damage type',()=>{
  const {g,p,e}=setup()
  const skill=e.hero.skills[0][0]
  g.hurt(e,p,125,false,true,false,skill)
  g.hurt(e,p,175,false,true,false,skill)
  g.hurt(e,p,75,true,false,false,skill)
  g.hurt(g.heroes[6],p,1e6,false,true,false,skill)
  g.winner=1
  const event=restoreReport(JSON.parse(JSON.stringify(snapshot(g)))).combatLog[0]
  const html=breakdown(event.recap,event)
  assert.match(html,/<em>Killer · Final hit<\/em>/)
  assert.match(html,/<em>Assist<\/em>/)
  assert.equal(html.match(/class="recapAction"/g).length,3)
  assert.match(html,/2 hits<\/span><strong>300<\/strong>/)
  assert.equal(html.match(/1 hit<\/span>/g).length,2)
})

test('a critical Arrow Volley retains its launch label after the buff expires and in history',()=>{
  const pool=heroes.map(h=>h.id===169?heroes.find(o=>o.id===174):h.id===174?heroes.find(o=>o.id===169):h)
  const g=new Match(heroes[0],{},null,pool),p=g.player,e=g.heroes[5]
  assert.equal(e.hero.id,169)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:20,y:50,hp:10})
  Object.assign(e,{x:27,y:50,ranks:[1,1,1],bonus:{crit:100},multi:.01})
  g.attack(e,p)
  for(let i=0;i<30;i++)g.tick(1/30)
  const hit=g.lastRecap.hits[0]
  assert.ok(hit.at>e.multi)
  assert.equal(hit.cause,'Arrow Volley')
  assert.equal(hit.critical,true)
  g.winner=1
  const saved=restoreReport(JSON.parse(JSON.stringify(snapshot(g)))).combatLog[0].recap
  assert.deepEqual(saved,g.lastRecap)
  assert.match(breakdown(saved),/1 critical/)
  assert.match(breakdown(saved),/skills\/169-0.png/)
})

test('Valiant Charge keeps the critical meter for the next basic attack',()=>{
  const g=new Match(heroes[1]),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50})
  Object.assign(e,{hero:heroes[0],x:51,y:50,charge:3,ranks:[1,0,0],critCharge:85,bonus:{crit:20}})
  g.attack(e,p)
  g.tick(.3)
  assert.equal(g.incoming[0].cause,'Valiant Charge')
  assert.ok(!g.incoming[0].critical)
  assert.equal(e.critCharge,85)
  g.tick(1)
  g.attack(e,p)
  g.tick(.2)
  assert.equal(g.incoming[1].cause,'Basic attack')
  assert.equal(g.incoming[1].critical,true)
  assert.equal(e.critCharge,5)
})

test('the damage ring uses the three APK colors and rounds equal shares to 100%',()=>{
  const hits=['physical','magic','true'].map((type,at)=>({at,type,amount:30,source:'Tower',cause:'Attack'}))
  const html=breakdown({hits,controlled:0})
  assert.match(html,/conic-gradient\(#ec8953 [^)]*#aa4da7 [^)]*#cfe9f7 /)
  assert.deepEqual([...html.matchAll(/<strong>(\d+)%<\/strong>/g)].map(m=>+m[1]),[33,34,33])
  assert.match(html,/3 hits · 90 damage/)
})

test('the shield breakdown records actual debits in order and keeps HP loss separate',()=>{
  const {g,p,e}=setup()
  Object.assign(p,{veil:20,veilReady:20,defenseItems:new Set([1335]),stormUntil:4,stormShield:30,
    rescueUntil:4,rescue:40,lightUntil:4,lightShield:50,bloodUntil:4,furyShield:60,
    iceUntil:4,iceBarrier:70,manaShieldUntil:4,manaShield:80,shield:90})
  const hp=p.hp
  g.hurt(e,p,65,true)
  assert.equal(p.hp,hp)
  const first={veil:20,storm:30,rescue:40-p.rescue}
  assert.ok(first.rescue>0&&first.rescue<40)
  const second={rescue:p.rescue,light:50,fury:60,ice:70,mana:80,shield:90}
  g.hurt(e,p,500,false,true,false,'Execute')
  const lost=hp-p.hp
  assert.ok(Math.abs(lost+Object.values(second).reduce((a,b)=>a+b)-500)<1e-8)
  g.hurt(e,p,1e6,false,true)
  const {hits,protection}=g.lastRecap
  assert.equal(hits.length,2)
  assert.equal(protection.length,2)
  assert.deepEqual(protection[0].layers,first)
  assert.equal(protection[0].lost,undefined)
  assert.deepEqual(protection[1].layers,second)
  assert.equal(protection[1].lost,hits[0].amount)
  assert.equal(hits[0].cause,protection[1].cause)
  assert.equal(p.taken,hp)
  const html=breakdown(g.lastRecap)
  assert.match(html,/<strong>440<\/strong> absorbed/)
  assert.match(html,/Mist Veil/)
  assert.match(html,/2 hits ·/)
})

test('a lethal save, absorbed damage and blocked contacts keep their separate meanings',()=>{
  const {g,p,e}=setup()
  p.gold=9000
  assert.ok(purchase(p,indexOf(1127)))
  assert.ok(purchase(p,indexOf(1239)))
  assert.ok(useActive(g,p))
  g.hurt(e,p,1e6,false,true)
  g.time=2
  protectingWinds(g,p)
  g.hurt(e,p,1e6)
  p.shield=25
  g.hurt(e,p,1e6,false,true)
  assert.equal(p.hp,1)
  g.hurt(e,p,1e6,true)
  g.time=5
  g.hurt(e,p,1e6,false,true)
  const {hits,protection}=g.lastRecap
  assert.deepEqual(protection.map(h=>h.result),['moon','winds','destiny','curtain'])
  assert.deepEqual(protection[2].layers,{shield:25})
  assert.deepEqual(g.fx.filter(f=>f.key==='absorb').map(f=>f.amount),[25])
  assert.equal(protection[2].lost,hits[0].amount)
  assert.equal(hits.length,2)
  assert.equal(hits[1].amount,1)
  const html=breakdown(g.lastRecap)
  assert.match(html,/Destiny · Saved at 1 HP/)
  assert.match(html,/3<\/strong> blocked/)
  assert.match(html,/Fight duration<strong>5.0s/)
  assert.doesNotMatch(html,/1,000,000/)
  g.winner=1
  const report=restoreReport(JSON.parse(JSON.stringify(snapshot(g))))
  assert.deepEqual(report.combatLog[0].recap,g.lastRecap)
})

test('an intercepted skill retains its source and a later strike consumes the Shroud shield',()=>{
  const g=new Match(heroes.find(h=>h.id===167)),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:54,y:50,hero:heroes[1],mana:640,ranks:[1,1,1]})
  assert.ok(g.cast(p,0))
  assert.ok(g.cast(e,1,{x:-1,y:0}))
  g.tick(.43)
  assert.ok(p.shield>0)
  assert.deepEqual(g.fx.filter(f=>f.kind==='number'&&f.target===p).map(f=>f.key),['immune'])
  assert.equal(g.protectionLog[0].result,'shroud')
  assert.equal(g.protectionLog[0].cause,e.hero.skills[1][0])
  assert.equal(g.protectionLog[0].source,e.hero.name)
  g.time=1
  g.hurt(e,p,40,false,true)
  assert.deepEqual(g.protectionLog.at(-1).layers,{shield:40})
})

test('protection starts the control clock, expires after ten seconds and resets between lives',()=>{
  const {g,p,e}=setup()
  p.shield=600
  g.hurt(e,p,50,false,true)
  g.time=1
  g.hurt(e,p,60,false,true)
  p.stun=1.25
  g.tick(.25)
  g.time=11
  p.shield=0
  g.hurt(e,p,1e6)
  const first=g.lastRecap
  assert.equal(first.protection.length,1)
  assert.equal(first.protection[0].at,1)
  assert.equal(first.controlled,.25)
  p.deadUntil=g.time
  g.tick(.1)
  g.hurt(e,p,1e6)
  assert.equal(g.lastRecap.protection,undefined)
  assert.equal(first.protection.length,1)
  assert.doesNotMatch(breakdown(g.lastRecap),/recapProtection/)
})

test('changing practice hero drops old protections and guard mode never counts as immunity',()=>{
  const g=new Match(heroes[0],{},null,heroes,null,'Standard',null,heroes[1])
  const [p,e]=g.heroes
  p.shield=100
  g.hurt(e,p,50,false,true)
  assert.equal(g.protectionLog.length,1)
  g.practice.guard.add(p)
  g.hurt(e,p,50,false,true)
  assert.equal(g.protectionLog.length,1)
  assert.ok(changePracticeHero(g,heroes[2],'flash'))
  assert.deepEqual(g.protectionLog,[])
})

test('old reports remain readable and protection history rejects forged effects and times',()=>{
  const {g,p,e}=setup()
  p.shield=25
  g.hurt(e,p,25,false,true)
  g.time=1
  g.hurt(e,p,1e6)
  g.winner=1
  const record=JSON.parse(JSON.stringify(snapshot(g)))
  const recap=record.combatLog[0].recap
  const entry=recap.protection[0]
  for(const bad of [{result:'constructor'},{layers:{other:1}},{layers:{}},{layers:{shield:-1}},
    {layers:{shield:Infinity}},{at:2},{lost:-20},{result:'moon'},{result:'<script>'}]){
    recap.protection=[{...entry,...bad}]
    assert.throws(()=>restoreReport(record))
  }
  recap.protection=[{...entry,source:'<script>',cause:'<img>'}]
  const html=breakdown(restoreReport(record).combatLog[0].recap)
  assert.match(html,/&lt;script&gt;/)
  assert.match(html,/&lt;img&gt;/)
  delete recap.protection
  assert.doesNotMatch(breakdown(restoreReport(record).combatLog[0].recap),/recapProtection/)
})

test('Hurricane Hammer is consumed before the passive even when both shields share a bar',()=>{
  const g=new Match(heroes.find(h=>h.id===117)),p=g.player,e=g.heroes[5]
  Object.assign(p,{shield:600,spinBarrier:250})
  g.hurt(e,p,150,false,true)
  assert.equal(p.spinBarrier,100)
  g.hurt(e,p,125,false,true)
  assert.equal(p.shield,325)
  g.hurt(e,p,1e6,false,true)
  const {protection}=g.lastRecap
  assert.deepEqual(protection.map(h=>h.layers),[{spin:150},{spin:100,shield:25},{shield:325}])
  g.winner=1
  const event=restoreReport(JSON.parse(JSON.stringify(snapshot(g)))).combatLog[0]
  const html=breakdown(event.recap,event)
  assert.match(html,/Hurricane Hammer <strong>100/)
  assert.match(html,/Petrifying Strike <strong>25/)
  assert.match(html,/600<\/strong> absorbed/)
})

test('the recap identifies individual skill shields and uses a shared label for mixed pools',()=>{
  for(const [id,expected] of [[105,'Magma Slam'],[114,'Overcharge!'],[142,'Blazing Brilliance'],
      [152,'Frozen Heart'],[167,'Protective Shroud'],[537,'Hero shield']]){
    const g=new Match(heroes.find(h=>h.id===id)),p=g.player
    p.shield=300
    g.hurt(g.heroes[5],p,1e6,false,true)
    assert.ok(breakdown(g.lastRecap,g.combatLog.at(-1)).includes(expected+' <strong>300'),expected)
  }
})

test('saved hit labels retain their equipment icons without a live inventory',()=>{
  const {g,p,e}=setup()
  const hits=[['Frost Shock',1336],['Frostscar',13310],['Conflagration',1331],['Blood Fury',1350],
    ['Spark',1135],['Chain lightning',1135],['Torment',1235],['Daybreak',1156],['Echo',1233]]
  for(const [name] of hits)g.hurt(e,p,10,false,true,false,name)
  g.hurt(e,p,1e6,false,true,false,'Weapon damage')
  g.winner=1
  const event=restoreReport(JSON.parse(JSON.stringify(snapshot(g)))).combatLog[0]
  const html=breakdown(event.recap,event)
  for(const [name,id] of hits)assert.ok(html.includes('src="assets/items/'+id+'.png" alt=""><span>'+name+'<'),name)
  assert.equal(html.match(/src="assets\/items\//g).length,hits.length)
})
