import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {lubanActions} from '../web/assets/luban-actions.js'
import {blastLabel} from '../web/blast-danger.js'
import {groundWarning,spellLanding} from '../web/ground-danger.js'
import {landingGuide} from '../web/flash-danger.js'
import {flashLanding} from '../web/common.js'
import {evadeSpell} from '../web/bot-combat.js'
import {incomingHits} from '../web/team-aid.js'
import {tickRate} from '../web/match-clock.js'
import {rideNimbus} from '../web/wukong.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},west={x:-1,y:0}
const {grenade,air}=lubanActions
const frames=ms=>Math.ceil(ms*tickRate/1000)
function scene(slot,x=50,y=50){
  const g=new Match(hero(167),{autoAttack:false},null,heroes,null,'Standard',null,hero(112))
  const [u,a]=g.heroes
  Object.assign(a,{x:x-6,y,revealed:30})
  Object.assign(u,{x,y,common:'flash'})
  g.bot=g.defend=()=>{}
  const cast=(i=slot,distance=6)=>assert.ok(g.cast(a,i,{...east,distance}))
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  cast()
  return {g,u,a,cast,step}
}

for(const [slot,name,first,last,radius,power] of [
  [0,'Grenade',frames(grenade.release),frames(grenade.release+grenade.flight),grenade.radius/1000,624],
  [2,'Air Support',1,1+frames(air.delay),air.blast/1000,520]
]){
  test(name+' warns from the first visible mark until the last tick, with an inclusive boundary',()=>{
    for(const offset of [0,.001]){
      const {g,u,step}=scene(slot)
      step(first-1)
      assert.equal(groundWarning(g),undefined)
      step()
      const [zone]=g.warnings
      assert.equal(zone.radius,radius)
      u.x=zone.x+radius+offset
      step(last-first-1)
      const w=groundWarning(g)
      if(offset)assert.equal(w,undefined)
      else{
        assert.equal(w.at,last/tickRate)
        assert.equal(blastLabel(u,w),name)
        assert.equal(w.exit,undefined)
      }
      step()
      assert.equal(u.taken,offset?0:power)
      assert.equal(groundWarning(g),undefined)
    }
  })
  test(name+' updates on a turn and suppresses false entries while walking is unavailable',()=>{
    const {g,u,step}=scene(slot)
    step(first)
    u.x+=radius+.05
    g.input.move=west
    const before=[g.seed,u.x,u.y,u.hp,u.runDistance,g.warnings[0].seen.size]
    assert.equal(blastLabel(u,groundWarning(g)),name+' · Entering')
    for(const [obj,key,value] of [[u,'stun',2],[g.input,'attack',true],[u,'windup',true],[g,'botPlayer',true],
      [g,'replay',true],[g.settings,'shotWarnings',false],[g.input,'move',east]]){
      const old=obj[key]
      obj[key]=value
      assert.equal(groundWarning(g),undefined,key)
      obj[key]=old
    }
    assert.deepEqual([g.seed,u.x,u.y,u.hp,u.runDistance,g.warnings[0].seen.size],before)
    u.x-=.1
    g.input.move=east
    const clear=groundWarning(g)
    assert.equal(blastLabel(u,clear),name+' · Moving clear')
    assert.ok(clear.exit.x>0)
    step(last-first)
    assert.equal(u.taken,0)
  })
  test(name+' Flash risk uses the actual landing and does not claim a rescue before Recall',()=>{
    const {g,u,step}=scene(slot)
    step(first)
    u.recall=(last-1)/tickRate
    assert.equal(spellLanding(g,flashLanding(u,east)),undefined)
    u.recall=last/tickRate
    assert.equal(spellLanding(g,flashLanding(u,east)).label,'Clears '+name)
    u.recall=0
    u.x+=4
    step(last-first-1)
    const p=flashLanding(u,west)
    assert.equal(groundWarning(g),undefined)
    assert.ok(groundWarning(g,p).landingOnly)
    assert.deepEqual(landingGuide(g,p).labels,['In '+name+' · 0.03s'])
    assert.ok(g.useCommon(u,west))
    step()
    assert.equal(u.taken,power)
  })
  test(name+' separates damage, control, reveal and Shroud through the impact tick',()=>{
    for(const patch of [{shroud:2},{shroud:last/tickRate},{invulnerable:2},{immune:2},{immune:2,indomitable:2}]){
      const {g,u,step}=scene(slot)
      step(first)
      Object.assign(u,patch)
      const blocked=!!(u.shroud>last/tickRate||patch.invulnerable)
      const slow=!blocked&&!patch.indomitable,reveal=!slot&&!blocked
      const w=groundWarning(g)
      assert.equal(!!w,slow||reveal)
      assert.equal(!!spellLanding(g,flashLanding(u,east)),!!w)
      if(w&&patch.immune)assert.equal(blastLabel(u,w),name+(slot?' · Slow':' · Reveal'))
      if(!w)assert.equal(evadeSpell(g,u,1/tickRate),false)
      for(const k in patch)assert.equal(u[k],patch[k])
      step(last-first)
      assert.equal(u.taken,blocked||patch.immune?0:power)
      assert.equal(!!(slot?u.bombRate:u.grenadeRate),slow)
      assert.equal(u.revealed>g.time,reveal)
    }
  })
  if(process.env.ORDNANCE_ROUTES)test(name+' forecasts actual movement along banks and across open ground',()=>{
    const results=new Set()
    for(const [x,y] of [[50,50],[55,50],[57,48]])for(const offset of [0,1.4,2.4,2.9])for(let k=0;k<24;k++){
      const {g,u,step}=scene(slot,x,y)
      step(first)
      const [zone]=g.warnings,angle=k*Math.PI/12
      u.x+=offset*radius/2.5
      g.input.move={x:Math.cos(angle),y:Math.sin(angle)}
      const inside=dist(u,zone)<=radius
      const guide=groundWarning(g)
      const expected=!!guide&&dist(zone,guide.route)<=radius
      assert.equal(!!guide?.entering,!inside&&expected)
      // The airship marks the ground before dropping its shell.
      const draw=slot===2?frames(air.release):0
      if(draw)assert.equal(incomingHits(g,u),undefined)
      step(draw)
      assert.equal(incomingHits(g,u)?.[0].at,expected?last/tickRate:undefined)
      step(last-first-draw-1)
      if(guide)assert.ok(dist(guide.route,u)<1e-8)
      step()
      assert.equal(u.taken>0,expected)
      results.add(inside?(expected?'hit':'exit'):(expected?'enter':'miss'))
    }
    assert.equal(results.size,4)
  })
}

test('leaving the first circle cannot hide another blast in the path',()=>{
  const {g,a,u,cast,step}=scene(0)
  step(4)
  a.cd[0]=0
  a.x++
  cast(0,9)
  step(3)
  u.x+=1.4
  g.input.move=east
  assert.equal(blastLabel(u,groundWarning(g)),'Grenade · Entering')
  u.x+=.3
  assert.equal(groundWarning(g).zone,g.warnings[1])
  step(11)
  assert.equal(u.taken,0)
  step(4)
  assert.equal(u.taken,624)
})

test('a visible earlier grenade can spend Shroud at a different location from the second hit',()=>{
  for(const flash of [false,true]){
    const {g,u,a,cast,step}=scene(0)
    step(8)
    a.cd[0]=0
    cast(0,8)
    step(3)
    u.shroud=2
    const p=flashLanding(u,east)
    assert.equal(groundWarning(g).zone,g.warnings[1])
    // Flash skips the first hit. The second one now meets a fresh block.
    assert.equal(spellLanding(g,p),undefined)
    a.hiddenUntil=4
    a.revealed=0
    assert.ok(g.concealed(a,u.team))
    assert.equal(groundWarning(g).zone,g.warnings[1])
    assert.equal(u.shroud,2)
    if(flash)assert.ok(g.useCommon(u,east))
    step(15)
    assert.equal(u.shroud,0)
    assert.equal(!!u.grenadeRate,!flash)
  }
})

test('Air Support can guard against the grenade until the exact end of Shroud immunity',()=>{
  for(const delay of [9,10]){
    const {g,u,cast,step}=scene(2)
    step(delay)
    cast(0)
    step(3)
    u.shroud=2
    const w=groundWarning(g)
    assert.equal(w?.name,delay===9?undefined:'Grenade')
    step(22-delay-3)
    assert.equal(u.shroud,0)
    const shield=u.shield
    step(delay+18-22)
    assert.equal(!!u.grenadeRate,delay===10)
    assert.equal(shield-u.shield,delay===9?0:624)
  }
})

test('Shroud is spent at the earlier bomb position along the walk, even before reaching the grenade',()=>{
  for(const enter of [true,false]){
    const {g,u,cast,step}=scene(2)
    step(10)
    cast(0)
    step(3)
    u.shroud=2
    u.x+=enter?1.95:.6
    g.input.move=enter?west:east
    const w=groundWarning(g)
    assert.equal(w?.name,enter?'Grenade':undefined)
    step(9)
    assert.equal(u.shroud,enter?0:2)
    step(6)
    assert.equal(!!u.grenadeRate,enter)
  }
})

for(const [slot,name,first,last,power] of [
  [0,'Grenade',frames(grenade.release),frames(grenade.release+grenade.flight),624],
  [2,'Air Support',1,1+frames(air.delay),520]
]){
  test(name+' follows Nimbus into and out of danger and rechecks an immediate Flash',()=>{
    for(const entering of [true,false]){
      const {g,u,step}=scene(slot)
      step(first)
      const {x,y}=g.warnings[0]
      const d=entering?32*5/tickRate:0,r=Math.hypot(x-u.spawn.x,y-u.spawn.y)
      Object.assign(u,{x:x+(x-u.spawn.x)*d/r,y:y+(y-u.spawn.y)*d/r,recall:5})
      assert.ok(rideNimbus(u,(last-6)/tickRate-.65))
      step(6)
      const state=()=>[u.x,u.y,u.recall,u.nimbus.safe.x,u.nimbus.safe.y,g.seed]
      const before=state(),warning=groundWarning(g)
      assert.equal(blastLabel(u,warning),name+(entering?' · Entering':' · Moving clear'))
      assert.equal(warning.at,last/tickRate)
      assert.equal(warning.exit,undefined)
      assert.equal(incomingHits(g,u)?.[0].power,entering?power:undefined)
      const away=flashLanding(u,east)
      if(entering)assert.equal(spellLanding(g,away)?.label,'Clears '+name)
      else assert.equal(spellLanding(g,away),undefined)
      assert.deepEqual(state(),before)
      step(last-first-7)
      assert.equal(u.taken,0)
      assert.deepEqual([u.x,u.y],[warning.route.x,warning.route.y])
      step()
      assert.equal(u.taken,entering?power:0)
      assert.equal(!!u.nimbus,!entering)
    }
  })
}
