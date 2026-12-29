import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {clearLine} from '../web/nav.js'
import {fieldWarning,fieldExit,evadeField,pulseCaption} from '../web/field-danger.js'
import {groundWarning,groundProtected,spellLanding} from '../web/ground-danger.js'
import {flashLanding} from '../web/common.js'
import {fieldContact,remainingPulses} from '../web/pulse-fields.js'
import {incomingHits,incomingFire,teamAid} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {changePracticeHero} from '../web/practice.js'
import {rideNimbus} from '../web/wukong.js'

const hero=id=>heroes.find(h=>h.id===id)
const winter={id:152,slot:2,start:6,first:21,end:156,radius:5,count:10,kind:'winter'}
const gold={id:110,slot:0,start:9,first:24,end:84,radius:3,count:5,kind:'formation'}
function scene(spec,player=167,reverse=false,center=50){
  const [blue,red]=reverse?[spec.id,player]:[player,spec.id]
  const g=new Match(hero(blue),{auto:false},null,heroes,null,'Standard',null,hero(red))
  const [u,a]=reverse?[g.heroes[1],g.player]:g.heroes
  g.defend=()=>{}
  Object.assign(a,{x:44,y:50,revealed:30,shield:0})
  Object.assign(u,{x:50,y:50})
  const cast=(x=50)=>{
    a.cd[spec.slot]=0
    assert.ok(g.cast(a,spec.slot,{x:1,y:0,distance:x-a.x}))
  }
  cast(center)
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  return {g,u,a,step,cast}
}

for(const spec of [winter,gold]){
  const {kind,start,first,end,count,radius,slot}=spec
  test(kind+' matches every damage tick, never predicting the windup or harmless fade',()=>{
    const {g,u,a,step}=scene(spec)
    const ticks=Array.from({length:count},(_,i)=>first+15*i)
    let source
    for(let n=0;n<=end+2;n++){
      const warning=fieldWarning(g)
      const pending=n<start?[]:ticks.filter(t=>t>n)
      assert.equal(!!warning,!!pending.length,'warning on tick '+n)
      if(warning){
        const f=warning.fields[0]
        source??=f
        assert.equal(f,source)
        assert.equal(f.radius,radius)
        assert.equal(remainingPulses(u,f),pending.length)
        assert.equal(f.u,a)
      }
      const hits=incomingHits(g,u)??[]
      assert.deepEqual(hits.map(h=>h.at),pending.filter(t=>t<=n+27).map(t=>t/30))
      assert.ok(hits.every(h=>h.source===source&&h.slot===slot&&h.magic&&h.spell))
      const hp=u.hp
      step()
      assert.equal(hp>u.hp,ticks.includes(n+1))
    }
    // A hero who just took the last hit has no remaining threat,
    // while an entrant can still be hit until the last scan.
    step(spec===winter?10:5)
    assert.equal(g.pulseFields.length,0)
    assert.ok(g.fx.some(f=>f.kind===kind))
  })

  test(kind+' uses current position on the exact rim and the original cast damage after leveling',()=>{
    const {g,u,a,step}=scene(spec)
    step(first-10)
    a.ranks[slot]++
    a.magic=750
    u.x+=radius+.01
    assert.equal(incomingHits(g,u),undefined)
    assert.equal(fieldWarning(g),undefined)
    u.x=50+radius
    u.shield=70
    u.shieldUntil=(first+1)/30
    const hp=u.hp,fire=incomingFire(g,u)
    assert.ok(fire.hpLoss>0)
    assert.equal(incomingHits(g,u).length,2)
    assert.equal(u.shield,70)
    step(27)
    assert.equal(hp-u.hp,fire.hpLoss)
  })

  test(kind+' remains a visible ground hazard in brush without revealing hidden spell strength',()=>{
    const {g,u,a,step}=scene(spec)
    step(start)
    assert.ok(shroudThreat(g,u))
    g.concealed=h=>h===a
    assert.ok(fieldWarning(g)?.exit)
    assert.equal(shroudThreat(g,u),undefined)
    assert.equal(incomingHits(g,u),undefined)
    Object.assign(u,{x:88,y:85})
    assert.equal(fieldWarning(g),undefined)
  })

  test(kind+' blocks one impact with Shroud, then counts the next against the new shield',()=>{
    const {g,u,step}=scene(spec)
    step(first-9)
    assert.equal(shroudThreat(g,u).at,first/30)
    assert.ok(g.cast(u,0))
    const fire=incomingFire(g,u)
    assert.equal(fire.hpLoss,0)
    step(9)
    const shield=u.shield
    step(15)
    assert.ok(shield>u.shield)
    assert.equal(shield-u.shield,fire.damage)
    assert.equal(u.hp,u.max)
    const yu=scene(spec,174)
    yu.step(start)
    assert.equal(windsThreat(yu.g,yu.u),undefined)
  })

  test(kind+' retains its contacts across stun but cancels on defeat and Practice replacement',()=>{
    for(const swap of [false,true]){
      const {g,u,a,step}=scene(spec)
      step(start)
      a.stun=2
      step(first-start)
      assert.ok(u.hp<u.max)
      if(swap)assert.ok(changePracticeHero(g,hero(166),'flash',1))
      else g.hurt(u,a,100000,true,true)
      const hp=u.hp
      assert.equal(fieldWarning(g),undefined)
      assert.equal(incomingHits(g,u),undefined)
      step()
      assert.ok(!g.fx.some(f=>f.kind===kind))
      assert.equal(g.pulseFields.length,0)
      step(40)
      assert.equal(u.hp,hp)
    }
  })

  test(kind+' observes Recall, immunity expiry, training guards, user settings and replay state',()=>{
    const {g,u,step}=scene(spec)
    step(start)
    const f=g.pulseFields[0],at=first/30
    u.recall=at
    assert.equal(fieldContact(u,f),at)
    u.shroud=at+.1
    assert.equal(fieldWarning(g),undefined)
    u.recall=u.shroud=0
    u.invulnerable=at+.05
    assert.equal(fieldContact(u,f),(first+15)/30)
    u.invulnerable=10
    assert.equal(fieldWarning(g),undefined)
    u.invulnerable=0
    g.practice.guard.add(u)
    assert.equal(fieldWarning(g),undefined)
    g.practice.guard.clear()
    g.settings.shotWarnings=false
    assert.equal(fieldWarning(g),undefined)
    assert.ok(shroudThreat(g,u))
    g.settings.shotWarnings=true
    g.replay=true
    assert.equal(fieldWarning(g),undefined)
    g.replay=false
    u.stun=1
    assert.ok(!fieldWarning(g).exit)
    step(end-start-1)
    assert.ok(!fieldWarning(g).exit)
  })

  test(kind+' bots react to the visible field and resume pursuit without stepping back inside',()=>{
    const {g,u,step}=scene(spec,106,true)
    g.defenses=[]
    step(start)
    const field=g.pulseFields[0],goal={x:55,y:45}
    for(let i=0;i<5;i++){
      assert.equal(evadeField(g,u,1/30),false)
      step()
    }
    assert.ok(evadeField(g,u,1/30))
    let escaped=false
    for(let i=start+5;i<end-1;i++){
      step()
      if(!evadeField(g,u,1/30))g.walkTo(u,goal,1/30)
      const outside=dist(field,u)>radius
      if(escaped)assert.ok(outside,'returned to the damage circle')
      escaped||=outside
    }
    assert.ok(escaped)
    assert.ok(u.max-u.hp<count*field.power)
  })
}

test('Time Flux protects against repeated impacts and loses urgency as soon as the ally walks clear',()=>{
  const {g,u,step}=scene(winter,118)
  step(9)
  assert.equal(teamAid(g,u).skill,'Time Flux')
  u.y+=5.1
  assert.equal(teamAid(g,u),undefined)
})

test('a second field keeps its own clock and the suggested direction clears both',()=>{
  const {g,u,cast,step}=scene(gold)
  step(18)
  cast(52)
  step(10)
  const {fields,exit}=fieldWarning(g)
  assert.deepEqual(fields.map(f=>f.next),[1,0])
  assert.deepEqual(incomingHits(g,u).map(h=>h.at),[39/30,54/30,42/30])
  assert.ok(exit)
  const end={x:u.x+exit.d*exit.x,y:u.y+exit.d*exit.y}
  assert.ok(clearLine(u,end))
  assert.ok(fields.every(f=>dist(f,end)>f.radius))
  const hp=u.hp,fire=incomingFire(g,u)
  step(27)
  assert.equal(hp-u.hp,fire.hpLoss)
})

test('an exposed tower landing or a closed route cannot become an escape suggestion',()=>{
  const {g,u,step}=scene(gold)
  step(9)
  g.defenses=[]
  const fields=g.pulseFields,v=fieldExit(g,u,fields)
  const tower={team:1,hp:100,range:2,x:u.x+v.x*v.d,y:u.y+v.y*v.d}
  g.defenses.push(tower)
  const safe=fieldExit(g,u,fields)
  assert.ok(safe)
  assert.ok(dist(tower,{x:u.x+safe.x*safe.d,y:u.y+safe.y*safe.d})>tower.range)
  tower.range=10
  assert.equal(fieldExit(g,u,fields),undefined)
})

test('a bot approaching across the river bends around the field and reaches its goal',()=>{
  const {g,u,step}=scene(gold,106,true)
  g.defenses=[]
  Object.assign(u,{x:46,y:54})
  const goal={x:54,y:46},hp=u.hp
  step(9)
  for(let i=0;i<120;i++){
    g.walkTo(u,goal,1/30)
    step()
    if(g.pulseFields.length)assert.ok(dist(u,g.pulseFields[0])>gold.radius)
  }
  assert.equal(u.hp,hp)
  assert.ok(dist(u,goal)<.1)
})

for(const [spec,scanTicks] of [[winter,3],[gold,8]]){
  test(spec.kind+' predicts a late arrival and preserves the repeat timer across a short exit',()=>{
    const {g,u,step}=scene(spec)
    const hp=u.hp
    u.y+=6
    step(spec.first)
    assert.equal(u.hp,hp)
    u.y-=6
    const f=g.pulseFields[0],at=spec.first+scanTicks
    assert.equal(remainingPulses(u,f),spec.count)
    assert.equal(shroudThreat(g,u).at,at/30)
    const forecast=incomingFire(g,u)
    step(scanTicks-1)
    assert.equal(u.hp,hp)
    step()
    assert.equal(hp-u.hp,f.power)
    u.y+=6
    step(2)
    assert.equal(fieldWarning(g),undefined)
    u.y-=6
    assert.equal(shroudThreat(g,u).at,(at+15)/30)
    step(12)
    assert.equal(hp-u.hp,f.power)
    step()
    assert.equal(hp-u.hp,forecast.hpLoss)
  })

  test(spec.kind+' can catch a new target after the original target’s final hit',()=>{
    const {g,u,step}=scene(spec)
    step(spec.end)
    const f=g.pulseFields[0]
    assert.equal(remainingPulses(u,f),0)
    assert.equal(fieldWarning(g),undefined)
    const fresh=g.add(u.team,'minion',{x:50,y:50},10000,0,0)
    g.bot=()=>{}
    assert.equal(remainingPulses(fresh,f),1)
    const hp=u.hp
    step(scanTicks)
    assert.equal(fresh.max-fresh.hp,f.power)
    assert.equal(u.hp,hp)
  })
}

// The diagonal crosses open ground at both radii. The hero begins
// outside the ring and starts steering after its opening scan.
function approach(spec,gap=1.5,angle=Math.PI/3,turn=0,start=spec.first){
  const state=scene(spec)
  const {u,g,step}=state
  g.bot=()=>{}
  g.settings.autoAttack=false
  u.x=58
  step(start)
  u.x=50+(spec.radius+gap)*Math.cos(angle)
  u.y=50+(spec.radius+gap)*Math.sin(angle)
  g.input.move={x:-Math.cos(angle+turn),y:-Math.sin(angle+turn)}
  return state
}

for(const spec of [winter,gold]){
  const {kind,first,count,start}=spec
  test(kind+' warns before crossing, then tracks the individual repeat clock',()=>{
    const {g,u,step}=approach(spec)
    const [f]=g.pulseFields
    const before=[u.x,u.y,u.runDistance,u.hp,g.seed,f.next,f.visits.get(u)]
    const {pulses:[hit],fields,exit}=fieldWarning(g)
    assert.ok(hit.entering&&!exit&&!fields.length)
    assert.equal(hit.at,(first+15)/30)
    assert.equal(shroudThreat(g,u).at,hit.at)
    assert.equal(incomingHits(g,u)[0].at,hit.at)
    assert.equal(hit.left,count-1)
    assert.match(pulseCaption(hit,g.time),/ · Entering · 0\.5s$/)
    assert.deepEqual([u.x,u.y,u.runDistance,u.hp,g.seed,f.next,f.visits.get(u)],before)
    step(14)
    assert.ok(dist(hit.route,u)<1e-8)
    assert.equal(u.hp,u.max)
    assert.equal(fieldWarning(g).pulses[0].at,hit.at)
    step()
    assert.ok(u.hp<u.max)
    const repeat=fieldWarning(g).pulses[0]
    assert.equal(repeat.at,(first+30)/30)
    assert.equal(repeat.left,count-2)
    assert.match(pulseCaption(repeat,g.time),/pulses left · 0\.5s$/)
  })

  test(kind+' responds to turns, stops and lost control without revealing hidden fields',()=>{
    const {g,u,a}=approach(spec)
    for(const [obj,k,v] of [[g.input,'move',{x:0,y:0}],[g.input,'move',{x:.5,y:Math.sqrt(.75)}],
      [g.input,'attack',true],[u,'stun',3],[u,'windup',true],[u,'recall',3],[u,'teleportGuards',1],
      [g.settings,'shotWarnings',false],[g,'replay',true],[g,'botPlayer',true],[g,'winner',0]]){
      const old=obj[k]
      obj[k]=v
      assert.equal(fieldWarning(g),undefined,k)
      obj[k]=old
    }
    assert.equal(fieldWarning(g,true),undefined)
    g.concealed=h=>h===a
    assert.ok(fieldWarning(g).pulses[0].entering)
    const [zone]=g.pulseFields
    zone.show=g.time+.01
    assert.equal(fieldWarning(g),undefined)
    zone.show=g.time
    zone.x=93
    assert.equal(fieldWarning(g),undefined)
  })

  test(kind+' distinguishes a clean exit, an immune visit and a skipped scan',()=>{
    const {g,u,step}=approach(spec,-.5,Math.PI/3,Math.PI,start)
    const {pulses:[leaving],exit}=fieldWarning(g)
    assert.ok(leaving.leaving&&!exit)
    assert.equal(shroudThreat(g,u),undefined)
    assert.equal(incomingHits(g,u),undefined)
    assert.match(pulseCaption(leaving,g.time),/Moving clear · 0\.5s$/)
    step(15)
    assert.equal(u.hp,u.max)
    assert.equal(fieldWarning(g),undefined)
    for(const key of ['invulnerable','untargetableUntil']){
      const {g,u,step}=approach(spec,.15,Math.PI/3,0,start+3)
      u[key]=(first+1)/30
      const pulse=fieldWarning(g).pulses[0]
      const wait=key==='invulnerable'?15:spec===winter?3:8
      assert.equal(pulse.at,(first+wait)/30)
      step(first+wait-start-4)
      assert.equal(u.hp,u.max)
      step()
      assert.ok(u.hp<u.max)
    }
  })

  if(process.env.PULSE_SWEEP)test(kind+' entry point and contact tick across 720 walking routes',()=>{
    let hits=0
    for(const frame of [start,first,first+7])for(let i=0;i<24;i++)
      for(const gap of [.1,.7,1.5,2.6,3.5])for(const turn of [0,.6,-.9,1.7]){
        const {g,u,step}=approach(spec,gap,i*Math.PI/12,turn,frame)
        const hit=fieldWarning(g)?.pulses[0]
        assert.equal(incomingHits(g,u)?.[0].at,hit?.at)
        let actual,point
        for(let n=0;n<27;n++){
          point={x:u.x,y:u.y}
          step()
          if(u.hp<u.max){actual=g.time;hits++;break}
        }
        assert.equal(hit?.at,actual,JSON.stringify({frame,i,gap,turn}))
        if(hit)assert.ok(hit.entering&&dist(hit.route,point)<1e-8)
      }
    assert.ok(hits>0&&hits<720)
  })
}

test('clearing one formation still shows the next formation on the same path',()=>{
  const {g,u,a,cast,step}=scene(gold,167,false,47)
  g.bot=()=>{}
  g.settings.autoAttack=false
  u.x=49.8
  step(18)
  a.x=48
  cast(54)
  step(10)
  const [first]=g.pulseFields
  g.input.move={x:1,y:0}
  const {pulses,fields}=fieldWarning(g)
  assert.deepEqual(fields,[first])
  assert.deepEqual(pulses.map(h=>[h.entering,h.leaving,h.at]),[[true,false,42/30],[false,true,39/30]])
  const hp=u.hp
  step(13)
  assert.equal(u.hp,hp)
  step()
  assert.ok(u.hp<hp)
})

test('a visible formation spends Shroud on the walking or Flash route before a grenade',()=>{
  for(const flash of [false,true])for(const enter of [false,true])for(const gap of [5,6]){
    const {g,u,a,step}=scene(gold)
    g.bot=()=>{}
    g.settings.autoAttack=false
    const b=g.makeHero(hero(112),1,1)
    Object.assign(b,{x:47,y:50,revealed:30,ranks:[1,1,1]})
    g.heroes.push(b)
    g.units.push(b)
    step(6+gap)
    assert.ok(g.cast(b,0,{x:1,y:0,distance:6}))
    step(3)
    u.common='flash'
    u.shroud=2
    const dx=enter?-1:1
    u.x=53-dx*(flash?2:.5)
    const [ring]=g.pulseFields,[blast]=g.warnings
    const move={x:dx,y:0},landing=flash&&flashLanding(u,move)
    const exposed=enter&&gap===6
    if(!flash)g.input.move=move
    for(const hidden of [false,true]){
      a.hiddenUntil=hidden?5:0
      a.revealed=0
      assert.equal(g.concealed(a,u.team),hidden)
      if(flash){
        assert.ok(dist(landing,blast)<blast.radius)
        assert.equal(groundProtected(g,u,blast,(24+gap)/30,landing),!exposed)
      }else assert.equal(groundWarning(g)?.name,exposed?'Grenade':undefined)
    }
    assert.equal(u.shroud,2)
    assert.equal(ring.visits.has(u),false)
    if(flash)assert.ok(g.useCommon(u,move))
    step(15-gap)
    assert.equal(u.shroud===0,enter)
    step(gap)
    assert.equal(!!u.grenadeRate,exposed)
  }
})

for(const spec of [winter,gold]){
  test(spec.kind+' checks a Nimbus crossing on the pulse tick before suggesting Flash',()=>{
    for(const entering of [false,true]){
      const {g,u,step}=scene(spec)
      step(spec.start)
      const {x,y}=g.pulseFields[0]
      const d=entering?32*7/30:0,r=Math.hypot(x-u.spawn.x,y-u.spawn.y)
      Object.assign(u,{x:x+(x-u.spawn.x)*d/r,y:y+(y-u.spawn.y)*d/r,recall:5})
      assert.ok(rideNimbus(u,(spec.first-8)/30-.65))
      const hp=u.hp,{pulses:[warning],exit}=fieldWarning(g)
      assert.equal(exit,null)
      assert.equal(warning.entering,entering)
      assert.equal(warning.leaving,!entering)
      assert.equal(warning.at,spec.first/30)
      assert.equal(incomingHits(g,u)?.[0].at,entering?warning.at:undefined)
      const point=flashLanding(u,{x:1,y:0}),flash=spellLanding(g,point)
      if(entering)assert.equal(flash?.clear,true)
      else if(dist(point,{x,y})<=spec.radius)assert.match(flash.label,/0\.5s$/)
      else assert.equal(flash,undefined)
      step(spec.first-spec.start-1)
      assert.equal(u.hp,hp)
      assert.ok(dist(u,warning.route)<1e-8)
      step()
      assert.equal(u.hp<hp,entering)
      assert.equal(!!u.nimbus,!entering)
    }
  })
}

for(const spec of [winter,gold,{id:166,slot:2,start:27,kind:'seal'}]){
  test(spec.kind+' checks the first occupied scan and repeat timer through either Tempest dash',()=>{
    for(const follow of [false,true])for(const enter of [true,false]){
      const {g,u,a,step}=scene(spec,193)
      g.bot=()=>{}
      g.settings.autoAttack=false
      step(spec.start)
      const f=g.pulseFields[0]
      // For Excalibur the initial launch has already consumed a visit.
      // A missed scan must not postpone the next eligible burn.
      const last=f.visits.get(u)
      if(spec.id===166)assert.equal(last.count,1)
      Object.assign(u,{x:f.x,y:f.y+f.radius+(enter?3.5:-1),hp:u.max,ranks:[1,1,1]})
      const v={x:0,y:enter?-1:1}
      if(follow){
        u.empowered=g.time+4
        g.attack(u,null,v)
      }else assert.ok(g.cast(u,1,v))
      assert.ok(u.tempestDash)
      const state=()=>[u.x,u.y,u.hp,u.tempestDash.end,f.next,last?.next,g.time,g.seed]
      const before=state(),warning=fieldWarning(g),[pulse]=warning.pulses
      assert.equal(warning.pulses.length,1)
      assert.equal(pulse.entering,enter)
      assert.equal(pulse.leaving,!enter)
      assert.ok(!warning.exit)
      assert.match(pulseCaption(pulse,g.time),enter?/ · Entering · /:/ · Moving clear · /)
      const fire=incomingFire(g,u)
      assert.equal(fire.hpLoss>0,enter)
      if(enter){
        assert.equal(fire.last,pulse.at)
        assert.equal(fieldWarning(g,true),undefined)
        const concealed=g.concealed
        g.concealed=e=>e===a
        assert.equal(fieldWarning(g).pulses[0].at,pulse.at)
        assert.equal(incomingFire(g,u).damage,0)
        g.concealed=concealed
      }
      assert.deepEqual(state(),before)
      const hp=u.hp
      step(Math.round((pulse.at-g.time)*30)-1)
      assert.equal(u.hp,hp)
      assert.equal(f.visits.get(u),last)
      step()
      assert.equal(g.time,pulse.at)
      assert.ok(dist(u,pulse.route)<1e-8)
      assert.equal(u.hp,hp-fire.hpLoss)
      if(!enter){
        assert.equal(f.visits.get(u),last)
        assert.equal(fieldWarning(g),undefined)
        continue
      }
      const next=fieldContact(u,f)
      assert.equal(Math.round((next-g.time)*30),spec.id===166?27:15)
      assert.equal(remainingPulses(u,f),pulse.left-1)
      assert.equal(incomingHits(g,u).find(h=>h.source===f).at,next)
    }
  })
}

test('Thunderblaze can reach or clear a field before the next eligible pulse',()=>{
  for(const spec of [winter,gold,{id:166,slot:2,start:27,kind:'seal'}])for(const enter of [true,false]){
    const {g,u,step}=scene(spec,537)
    g.bot=()=>{}
    g.settings.autoAttack=false
    step(spec.start)
    const f=g.pulseFields[0]
    Object.assign(u,{x:f.x,y:f.y+f.radius+(enter?1:-1),hp:u.max})
    assert.ok(g.cast(u,0,{x:0,y:enter?-1:1}))
    const [pulse]=fieldWarning(g).pulses
    assert.equal(pulse.entering,enter)
    assert.equal(pulse.leaving,!enter)
    assert.match(pulseCaption(pulse,g.time),enter?/Entering/:/Moving clear/)
    const hit=incomingHits(g,u)?.find(h=>h.source===f)
    assert.equal(hit?.at,enter?pulse.at:undefined)
    const shield=u.shield
    step(Math.round((pulse.at-g.time)*30)-1)
    assert.equal(u.shield,shield)
    step()
    assert.ok(dist(u,pulse.route)<1e-8)
    assert.equal(u.shield<shield,enter)
  }
})

test('Furious Advance follows the vault into or out of the next field pulse',()=>{
  for(const spec of [winter,gold,{id:166,slot:2,start:27}])for(const enter of [true,false]){
    const {g,u,step}=scene(spec)
    g.bot=()=>{}
    g.settings.autoAttack=false
    step(spec.start)
    const f=g.pulseFields[0],v={x:0,y:enter?-1:1}
    Object.assign(u,{x:f.x,y:f.y+f.radius+(enter?3:-1),ranks:[1,1,1]})
    g.add(1,'minion',{x:u.x,y:u.y+1.7*v.y},5000,0,1)
    assert.ok(g.cast(u,1,v))
    const [pulse]=fieldWarning(g).pulses
    assert.equal(pulse.entering,enter)
    assert.equal(pulse.leaving,!enter)
    const hit=incomingHits(g,u)?.find(h=>h.source===f)
    assert.equal(hit?.at,enter?pulse.at:undefined)
    const before=u.taken
    step(Math.round((pulse.at-g.time)*30)-1)
    assert.equal(u.taken,before)
    // Field contact samples the vault before the airborne movement pass.
    assert.ok(dist(u,pulse.route)<1e-8)
    step()
    assert.equal(u.taken>before,enter)
  }
})
