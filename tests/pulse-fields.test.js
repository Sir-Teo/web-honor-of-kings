import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {clearLine} from '../web/nav.js'
import {fieldWarning,fieldExit,evadeField} from '../web/field-danger.js'
import {fieldContact,remainingPulses} from '../web/pulse-fields.js'
import {incomingHits,incomingFire,teamAid} from '../web/team-aid.js'
import {shroudThreat,windsThreat} from '../web/defensive-skills.js'
import {changePracticeHero} from '../web/practice.js'

const hero=id=>heroes.find(h=>h.id===id)
const winter={id:152,slot:2,start:6,first:21,end:156,radius:5,count:10,kind:'winter'}
const gold={id:110,slot:0,start:9,first:24,end:84,radius:3,count:5,kind:'formation'}
function scene(spec,player=167,reverse=false){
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
  cast()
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
