import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {flashShot,shotContact,shotWarning} from '../web/shot-danger.js'
import {flashLanding} from '../web/common.js'
import {rideNimbus} from '../web/wukong.js'
import {incomingFire} from '../web/team-aid.js'
import {advanceTime,tickRate} from '../web/match-clock.js'

function lane(id,mode='direct',bot=false,distance=19){
  const g=new Match(heroes.find(h=>h.id===id))
  const source=g.player,u=g.heroes[5],ally=g.heroes[6],rocket=id===112
  g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  g.time=80
  const y=mode==='splash'?(rocket?52:53):51
  Object.assign(source,{x:50-distance,y:50,ranks:[1,1,1]})
  Object.assign(u,{x:50,y,speed:4,max:5000,hp:5000})
  if(mode!=='direct')Object.assign(ally,{x:mode==='blocked'?44:rocket?51.5:50,y:50,max:5000,hp:5000})
  let actions=0
  g.bot=(v,dt)=>{if(bot&&v===u&&evadeProjectile(g,v,dt))actions++}
  assert.ok(g.cast(source,rocket?1:2,{x:1,y:0}))
  const shot=(rocket?g.rockets:g.sunArrows)[0]
  source.hiddenUntil=100
  if(!bot)g.player=u
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/tickRate)}
  const release=()=>step(rocket?6:9)
  const approach=()=>{
    release()
    for(let i=0;i<25&&shot.x<40;i++)step(1)
    assert.ok(shot.x>=40)
  }
  return {g,source,u,ally,shot,step,release,approach,actions:()=>actions}
}

function crossing(id,x,y){
  const scene=lane(id),{g,u,approach}=scene
  approach()
  Object.assign(u,{hero:heroes.find(h=>h.id===167),x,y,recall:g.time+5})
  // The launch animation has just finished. The first eligible
  // projectile sweep still samples the rider at the launch point.
  assert.ok(rideNimbus(u,g.time-.65))
  return scene
}

for(const id of [112,169]){
  test(id+' catches a Nimbus crossing on its actual tick without advancing the live flight',()=>{
    const {g,u,shot,step}=crossing(id,...(id===112?[42,52]:[38,57]))
    const state=()=>[u.x,u.y,u.recall,u.nimbus.safe.x,u.nimbus.safe.y,shot.travel,g.time,g.seed]
    const before=state(),hit=shotWarning(g)
    assert.ok(hit?.first===u)
    assert.ok(Math.abs(hit.point.y-u.y)>.5)
    assert.equal(shotWarning(g).at,hit.at)
    assert.deepEqual(state(),before)
    const hp=u.hp
    step(Math.round((hit.at-g.time)*tickRate)-1)
    assert.equal(u.hp,hp)
    assert.deepEqual([u.x,u.y],[hit.point.x,hit.point.y])
    step(1)
    assert.ok(u.hp<hp&&!u.nimbus&&!u.recall)
    assert.equal(g.time,hit.at)
  })

  test(id+' lets a rider clear the path and still accounts for Flash interrupting flight',()=>{
    const {g,u,shot,step}=crossing(id,44,49)
    const hp=u.hp
    assert.equal(shotWarning(g),undefined)
    assert.equal(shotContact(g,shot,id===112),undefined)
    const point={x:48,y:50}
    assert.equal(flashShot(g,point)?.clear,false)
    step(20)
    assert.equal(u.hp,hp)
    assert.ok(u.nimbus)
  })
}

for(const id of [169,112]){
  const name=id===169?'arrow':'cannon'
  test('Flash can enter the '+name+' path during Recall or clear it, using only current vision',()=>{
    const {g,u,source,shot,approach,step}=lane(id)
    approach()
    const danger=shotWarning(g)
    assert.ok(g.concealed(source,u.team))
    const away=flashLanding(u,{x:0,y:1})
    assert.deepEqual(flashShot(g,away),{clear:true,label:'Clears '+name,at:danger.at})
    u.y=54
    u.common='flash'
    u.recall=g.time+1/tickRate
    const point=flashLanding(u,{x:0,y:-1})
    assert.equal(shotWarning(g),undefined)
    const before=[u.x,u.y,u.recall,shot.x,shot.y,shot.travel,g.input.order]
    const hit=flashShot(g,point)
    assert.deepEqual(hit,{clear:false,label:'In '+name+' path',at:danger.at})
    assert.deepEqual([u.x,u.y,u.recall,shot.x,shot.y,shot.travel,g.input.order],before)
    assert.ok(g.useCommon(u,point.face))
    assert.ok(!u.recall)
    const hp=u.hp
    for(let i=0;i<30&&u.hp===hp;i++)step(1)
    assert.equal(g.time,hit.at)
    assert.ok(u.hp<hp)
  })

  test('leaving the front of the '+name+' line can turn a direct hit into an ally splash',()=>{
    const {g,u,ally,shot,approach,step}=lane(id)
    approach()
    Object.assign(ally,{x:53.5,y:50,max:5000,hp:5000})
    const original=shotWarning(g)
    assert.equal(original.first,u)
    const point=flashLanding(u,{x:1,y:0})
    const hit=flashShot(g,point)
    assert.equal(hit.clear,false)
    assert.equal(hit.label,id===169?'Arrow splash':'Cannon splash')
    assert.ok(hit.at>original.at)
    u.common='flash'
    assert.ok(g.useCommon(u,point.face))
    assert.equal(shotContact(g,shot,id===112).first,ally)
    const hp=u.hp
    for(let i=0;i<30&&u.hp===hp;i++)step(1)
    assert.equal(g.time,hit.at)
    assert.ok(u.hp<hp&&ally.hp<ally.max)
    assert.ok(!u.stun)
  })

  test('a recalling ally blocks the '+name+' through the return tick',()=>{
    for(const tied of [false,true]){
      const {g,u,ally,shot,approach,step}=lane(id,'blocked')
      approach()
      ally.x=46
      const contact=shotContact(g,shot,id===112)
      assert.equal(contact.first,ally)
      ally.recall=advanceTime(contact.at,tied?0:-1/tickRate)
      // A tied impact interrupts Recall, leaving the ally in the path
      // of the follow-up shot too.
      if(tied)(id===169?g.sunArrows:g.rockets).push({...shot,x:shot.x-2})
      u.y=54
      u.common='flash'
      const point=flashLanding(u,{x:0,y:-1})
      const hit=flashShot(g,point)
      assert.ok(g.useCommon(u,point.face))
      for(let i=0;i<30&&(g.rockets.length||g.sunArrows.length);i++)step(1)
      assert.equal(ally.hp<ally.max,tied)
      assert.equal(u.hp<u.max,!tied)
      if(tied)assert.equal(hit,undefined)
      else assert.deepEqual(hit,{clear:false,label:'In '+name+' path',at:g.time})
    }
  })

  test(name+' Flash landing checks blockers and protection at contact without spending Shroud',()=>{
    const {g,u,ally,approach,step}=lane(id,'blocked')
    approach()
    u.y=54
    const point=flashLanding(u,{x:0,y:-1})
    ally.invulnerable=g.time+1/tickRate
    assert.equal(flashShot(g,point),undefined)
    ally.invulnerable=g.time+1
    const hit=flashShot(g,point)
    assert.equal(hit.clear,false)
    u.invulnerable=hit.at
    assert.deepEqual(flashShot(g,point),hit)
    u.invulnerable=0
    for(const key of ['invulnerable','untargetableUntil','shroud','teleportGuards']){
      u[key]=hit.at+1
      assert.equal(flashShot(g,point),undefined,key)
      assert.equal(u[key],hit.at+1)
      u[key]=0
    }
    u.immune=u.indomitable=hit.at+1
    assert.equal(flashShot(g,point),undefined)
    if(id===169)u.indomitable=0
    else u.hp-=100
    assert.deepEqual(flashShot(g,point),hit)
    const hp=u.hp
    u.common='flash'
    assert.ok(g.useCommon(u,point.face))
    while(g.time<hit.at)step(1)
    if(id===169)assert.ok(u.hp===hp&&u.stun>g.time)
    else assert.ok(u.hp<hp)
  })

  test(id+' warns from the visible projectile without exposing a hidden shooter',()=>{
    const {g,u,shot,source,release,step}=lane(id)
    assert.ok(shot.drawing)
    g.scout(u,{x:31,y:50},6,1)
    assert.equal(shotWarning(g),undefined)
    release()
    assert.ok(g.concealed(source,u.team))
    assert.equal(!!shotWarning(g),id===112) // the arrow is over 0.9s away
    g.scouts=[]
    assert.equal(shotWarning(g),undefined)
    for(let i=0;i<25&&shot.x<40;i++)step(1)
    const hit=shotWarning(g)
    assert.equal(hit.first,u)
    assert.equal(hit.shot,shot)
    assert.ok(g.concealed(source,u.team))
    // The geometric cue never needs to read hidden attack bonuses.
    assert.equal(incomingFire(g,u).damage,0)
    const before=u.hp
    for(let i=0;i<35&&u.hp===before;i++)step(1)
    assert.equal(g.time,hit.at)
    assert.ok(u.hp<before)
    assert.equal(shotWarning(g),undefined)
  })

  test(id+' splash follows the first interception and agrees with the live hit and team aid',()=>{
    const {g,u,ally,source,approach,step}=lane(id,'splash')
    approach()
    source.revealed=g.time+5
    const hit=shotWarning(g)
    assert.equal(hit.first,ally)
    assert.equal(hit.center.x,50)
    assert.equal(hit.center.y,50)
    const fire=incomingFire(g,u)
    assert.equal(fire.last,hit.at)
    assert.ok(fire.hpLoss>0)
    u.y=50+hit.radius+.01
    assert.equal(shotWarning(g),undefined)
    assert.equal(incomingFire(g,u).damage,0)
    u.y=50+hit.radius
    assert.equal(shotWarning(g).first,ally)
    const initial=u.hp
    for(let i=0;i<35&&u.hp===initial;i++)step(1)
    assert.equal(g.time,hit.at)
    assert.equal(u.hp,initial-fire.hpLoss)
    assert.ok(!u.stun&&ally.hp<ally.max)
    if(id===169)assert.ok(ally.stun>g.time)
  })

  test(id+' a distant blocker makes the line safe until they step aside',()=>{
    const {g,u,ally,approach}=lane(id,'blocked')
    approach()
    assert.equal(shotWarning(g),undefined)
    ally.y+=3
    assert.equal(shotWarning(g).first,u)
    ally.y-=3
    ally.invulnerable=g.time+1
    assert.equal(shotWarning(g).first,u)
    ally.invulnerable=0
    assert.equal(shotWarning(g),undefined)
  })

  test(name+' warnings keep a recalling blocker until the end of the impact tick',()=>{
    for(const tied of [false,true]){
      const {g,u,ally,shot,source,step,approach}=lane(id,'blocked')
      approach()
      ally.x=46
      const at=shotContact(g,shot,id===112).at
      ally.recall=advanceTime(at,tied?0:-1/tickRate)
      const state=()=>[g.seed,shot.x,shot.y,shot.travel,ally.x,ally.y,ally.recall,ally.hp,u.hp]
      const before=state(),warning=shotWarning(g)
      assert.equal(!!warning,!tied)
      assert.equal(shotContact(g,shot,id===112).first,tied?ally:u)
      assert.deepEqual(state(),before)
      assert.ok(g.concealed(source,u.team))
      assert.equal(incomingFire(g,u).damage,0)
      source.revealed=g.time+3
      const fire=incomingFire(g,u)
      assert.equal(fire.hpLoss>0,!tied)
      if(!tied)assert.equal(fire.last,warning.at)
      step(Math.round(((tied?at:warning.at)-g.time)*tickRate))
      assert.equal(ally.hp<ally.max,tied)
      assert.equal(u.hp,u.max-fire.hpLoss)
    }
  })

  test(name+' warns at immunity expiry while the projectile still overlaps the hero',()=>{
    for(const offset of [0,1,6]){
      const {g,u,source,shot,step,approach}=lane(id)
      approach()
      const at=advanceTime(shotWarning(g).at,offset/tickRate)
      u.invulnerable=at
      const warning=shotWarning(g)
      assert.equal(!!warning,offset<6)
      if(warning){
        assert.equal(warning.first,u)
        assert.equal(warning.at,at)
        assert.equal(warning.shot,shot)
      }
      source.revealed=g.time+3
      const fire=incomingFire(g,u)
      if(warning)assert.equal(fire.last,at)
      step(Math.round((at-g.time)*tickRate)-1)
      assert.equal(u.hp,u.max)
      step(1)
      assert.equal(u.hp<u.max,!!warning)
      assert.equal(u.hp,u.max-fire.hpLoss)
    }
  })

  test(name+' respects a blocker whose protection ends inside the box or after it passes',()=>{
    for(const offset of [0,1,5]){
      const {g,u,ally,shot,approach,step}=lane(id,'blocked')
      approach()
      ally.x=46
      const at=shotContact(g,shot,id===112).at
      ally.invulnerable=advanceTime(at,offset/tickRate)
      const contact=shotContact(g,shot,id===112)
      assert.equal(contact.first,offset===5?u:ally)
      assert.equal(!!shotWarning(g),offset===5)
      step(Math.round((contact.at-g.time)*tickRate))
      assert.equal(u.hp<u.max,offset===5)
      assert.equal(ally.hp<ally.max,offset!==5)
    }
  })

  test(name+' evasion distinguishes a departing blocker from protection that lasts through the hit',()=>{
    for(const state of ['departing','blocking','expiring','protected']){
      const blocked=state==='departing'||state==='blocking'
      const {g,u,ally,shot,step,release,actions}=lane(id,blocked?'blocked':'direct',true)
      g.scout(u,{x:36,y:50},7,2)
      release()
      const {at}=shotContact(g,shot,id===112)
      if(state==='departing')ally.recall=advanceTime(at,-1/tickRate)
      else if(state==='blocking')ally.invulnerable=at
      else u.invulnerable=advanceTime(at,state==='protected'?1:0)
      step(48)
      const dodge=state==='departing'||state==='expiring'
      assert.equal(actions()>0,dodge,state)
      assert.equal(u.y>51,dodge,state)
      assert.equal(u.hp,u.max,state)
      if(blocked)assert.equal(ally.hp<ally.max,!dodge,state)
    }
  })

  test(id+' bots avoid an intercepted blast but stay put behind distant cover',()=>{
    for(const mode of ['blocked','splash','direct']){
      const {g,u,ally,step,actions}=lane(id,mode,true)
      const y=u.y
      g.scout(u,{x:36,y:50},7,2)
      step(60)
      assert.equal(u.hp,u.max)
      if(mode!=='direct')assert.ok(ally.hp<ally.max)
      if(mode==='blocked'){
        assert.equal(actions(),0)
        assert.equal(u.y,y)
      }else assert.ok(actions()>0&&u.y>y)
    }
  })
}

test('Flash prioritizes a landing hazard over an earlier escape and consumes only simulated Shroud',()=>{
  const {g,u,shot,approach}=lane(169)
  approach()
  shot.x=47
  const point=flashLanding(u,{x:0,y:1})
  const cannon={...shot,kind:'rocket',x:41,y:point.y,travel:0}
  g.rockets.push(cannon)
  const escape=shotWarning(g)
  const landing=flashShot(g,point)
  assert.ok(landing.at>escape.at)
  assert.equal(landing.label,'In cannon path')
  shot.y=point.y
  assert.equal(flashShot(g,point).label,'In arrow path')
  u.shroud=g.time+1
  assert.deepEqual(flashShot(g,point),landing)
  assert.equal(u.shroud,g.time+1)
  assert.equal(u.invulnerable>g.time,false)
  cannon.x=47
  assert.equal(flashShot(g,point),undefined)
})

test('Flash cannot scout projectiles or bypass guards and the HUD setting is local to the player',()=>{
  const {g,u,shot,source,approach}=lane(169)
  approach()
  const point=flashLanding(u,{x:-1,y:0})
  const hit=flashShot(g,point)
  assert.equal(hit.label,'In arrow path')
  for(const [obj,key,value] of [[g,'replay',true],[g,'winner',1],[g,'botPlayer',true],[u,'hp',0],
    [shot,'drawing',true],[shot,'x',37],[shot.u,'retired',true],[shot.u,'team',u.team],
    [g,'practice',{guard:new Set([u])}]]){
    const initial=obj[key]
    obj[key]=value
    assert.equal(flashShot(g,point),undefined,key)
    obj[key]=initial
  }
  g.settings.shotWarnings=false
  assert.equal(flashShot(g,point),undefined)
  g.player=source
  assert.deepEqual(flashShot(g,point,u),hit)
  shot.x=37
  assert.equal(flashShot(g,point,u),undefined)
})

test('warning priorities use impact time and respect team, life, vision and settings',()=>{
  const {g,u,shot,approach}=lane(169)
  approach()
  const cannon={...shot,kind:'rocket',x:shot.x-1}
  g.rockets=[cannon]
  assert.equal(shotWarning(g).shot,cannon)
  cannon.u=u
  const hit=shotWarning(g)
  assert.equal(hit.shot,shot)
  u.recall=hit.at
  assert.equal(shotWarning(g).shot,shot)
  u.recall-=1/tickRate
  assert.equal(shotWarning(g),undefined)
  u.recall=0
  for(const [obj,key,value] of [[g.settings,'shotWarnings',false],[g,'replay',true],[g,'winner',1],
    [u,'hp',0],[u,'invulnerable',hit.at+1],[u,'untargetableUntil',hit.at+1],[shot.u,'retired',true]]){
    const initial=obj[key]
    obj[key]=value
    assert.equal(shotWarning(g),undefined,key)
    obj[key]=initial
  }
  assert.equal(shotWarning(g).shot,shot)
})

test('a cannon landing on the same tick as a phoenix takes warning priority',()=>{
  const {g,u,shot,approach}=lane(169)
  approach()
  shot.x=48.2
  const cannon={...shot,kind:'rocket',x:47,travel:0}
  g.rockets.push(cannon)
  const a=shotContact(g,shot,false),b=shotContact(g,cannon,true)
  assert.ok(a.wait<b.wait)
  assert.equal(a.at,b.at)
  assert.equal(shotWarning(g).shot,cannon)
  u.invulnerable=b.at
  assert.equal(shotWarning(g).shot,cannon)
})

test('a Nimbus rider can enter splash range of a teammate intercepting the arrow',()=>{
  const {g,u,ally,step}=crossing(169,38,57)
  Object.assign(ally,{x:48.5,y:50})
  const hit=shotWarning(g)
  assert.ok(hit?.first===ally)
  assert.ok(Math.hypot(u.x-ally.x,u.y-ally.y)>hit.radius)
  const hp=u.hp
  step(Math.round((hit.at-g.time)*tickRate)-1)
  assert.equal(u.hp,hp)
  step(1)
  assert.ok(u.hp<hp&&!u.nimbus)
})

for(const id of [112,169]){
  for(const splash of [false,true]){
    test(id+' predicts a walk into '+(splash?'an intercepted blast':'a direct hit')+' and updates on a turn before the next tick',()=>{
      const {g,u,source,shot,ally,step,approach}=lane(id,splash?'splash':'direct')
      approach()
      delete g.playerActions
      g.settings.autoAttack=false
      u.y=splash?(id===112?52.8:53.8):52
      const safe={x:u.x,y:u.y+3}
      assert.ok(!shotWarning(g)&&!flashShot(g,safe))
      g.input.move.y=-1
      const state=()=>[u.x,u.y,u.hp,shot.x,shot.y,shot.travel,g.seed,g.time]
      const before=state(),hit=shotWarning(g)
      assert.equal(hit.first,splash?ally:u)
      assert.ok(hit.walker.y<u.y)
      assert.equal(incomingFire(g,u).damage,0)
      assert.deepEqual(flashShot(g,safe),{clear:true,label:id===112?'Clears cannon':'Clears arrow',at:hit.at})
      assert.deepEqual(state(),before)
      source.revealed=g.time+5
      const fire=incomingFire(g,u)
      assert.equal(fire.last,hit.at)
      assert.ok(fire.hpLoss>0)
      g.input.move.y=1
      assert.ok(!shotWarning(g)&&!flashShot(g,safe))
      assert.equal(incomingFire(g,u).damage,0)
      g.input.move.y=-1
      const hp=u.hp
      step(Math.round((hit.at-g.time)*tickRate)-1)
      assert.equal(u.hp,hp)
      assert.deepEqual([u.x,u.y],[hit.walker.x,hit.walker.y])
      step(1)
      assert.equal(g.time,hit.at)
      assert.equal(u.hp,hp-fire.hpLoss)
      assert.equal(!!u.stun,id===169&&!splash)
    })
  }
}

test('one flick can dodge the edge but a late turn cannot cancel a hit on the next tick',()=>{
  for(const id of [112,169]){
    const {g,u,step,approach}=lane(id)
    approach()
    delete g.playerActions
    g.settings.autoAttack=false
    const edge=50+shotWarning(g).shape.radius
    u.y=edge-.05
    assert.ok(shotWarning(g))
    g.input.flick={x:0,y:1}
    assert.ok(!shotWarning(g))
    u.y=edge-.25
    const hit=shotWarning(g)
    assert.ok(hit)
    g.input.move=g.input.flick
    delete g.input.flick
    assert.ok(!shotWarning(g))
    step(1)
    g.input.move.y=0
    assert.equal(shotWarning(g).at,hit.at)
    step(Math.round((hit.at-g.time)*tickRate)-1)
    g.input.move.y=1
    assert.equal(shotWarning(g).at,hit.at)
    const hp=u.hp
    step(1)
    assert.ok(u.hp<hp)
  }
})

test('held attack, stun and bot control suppress a speculative sidestep',()=>{
  const {g,u,shot,approach}=lane(169)
  approach()
  const hit=shotWarning(g)
  g.input.move.y=1
  assert.ok(!shotWarning(g))
  // The same function also serves bots and portals without access
  // to the local player's planned walk.
  assert.equal(shotContact(g,shot,false).at,hit.at)
  for(const [object,key,value] of [[g.input,'attack',true],[g,'botPlayer',true],[u,'stun',hit.at]]){
    object[key]=value
    assert.equal(shotWarning(g).at,hit.at)
    object[key]=0
    assert.ok(!shotWarning(g))
  }
})

for(const id of [112,169]){
  test(id+' bots can start a direct or splash dodge while a slow is about to wear off',()=>{
    for(const mode of ['direct','splash']){
      const {g,u,ally,step,release,actions}=lane(id,mode,true,16)
      const side=mode==='direct'?(id===112?.7:.3):(id===112?1.7:2.1)
      u.y=50+side
      g.scout(u,{x:36,y:50},8,2)
      release()
      u.slow=g.time+5/tickRate+(id===112?.15:.25)
      step(4)
      assert.equal(actions(),0)
      for(let i=0;i<10&&!actions();i++)step(1)
      assert.ok(u.y>50+side&&g.time<u.slow)
      step(40)
      assert.equal(u.hp,u.max)
      if(mode==='splash')assert.ok(ally.hp<ally.max)
    }
  })

  test(id+' bots sidestep only if Sprint lasts long enough to clear the shot',()=>{
    for(const lasts of [false,true]){
      const {g,u,step,release,actions}=lane(id,'direct',true,16)
      u.y=50
      g.scout(u,{x:36,y:50},8,2)
      release()
      u.sprintUntil=g.time+(lasts?2:5/tickRate+(id===112?.05:.25))
      step(45)
      assert.equal(actions()>0,lasts)
      assert.equal(u.hp===u.max,lasts)
    }
  })
}

function startTempest(g,hero,y,follow=false){
  Object.assign(hero,{hero:heroes.find(h=>h.id===193),ranks:[1,1,1]})
  const dir={x:0,y}
  if(follow){
    hero.empowered=g.time+4
    g.attack(hero,null,dir)
  }else assert.ok(g.cast(hero,1,dir))
  assert.ok(hero.tempestDash)
}

for(const id of [112,169]){
  const rocket=id===112,name=rocket?'cannon':'arrow'

  test(name+' contact follows Blade Tempest and its empowered dash without moving a Flash landing',()=>{
    for(const follow of [false,true])for(const enter of [false,true]){
      const {g,u,source,shot,approach,step}=lane(id)
      approach()
      u.y=enter?53.5:50
      startTempest(g,u,enter?-1:1,follow)
      const fixed={x:50,y:enter?57:50}
      const state=()=>[u.x,u.y,u.hp,u.tempestDash.end,shot.x,shot.y,shot.travel,g.time,g.seed]
      const before=state(),hit=shotWarning(g),flash=flashShot(g,fixed)
      const landing=shotContact(g,shot,rocket,u,()=>fixed)
      assert.equal(hit?.first,enter?u:undefined)
      assert.equal(landing?.first,enter?undefined:u)
      assert.deepEqual(flash,enter?{clear:true,at:hit.at,label:'Clears '+name}:
        {clear:false,at:landing.at,label:'In '+name+' path'})
      assert.equal(incomingFire(g,u).damage,0)
      assert.deepEqual(state(),before)
      source.revealed=g.time+5
      const hp=u.hp,fire=incomingFire(g,u)
      if(enter){
        assert.equal(fire.last,hit.at)
        step(Math.round((hit.at-g.time)*tickRate)-1)
        assert.equal(u.hp,hp)
        step(1)
        assert.equal(g.time,hit.at)
        assert.deepEqual([u.x,u.y],[hit.point.x,hit.point.y])
        assert.ok(u.hp<hp)
      }else step(27)
      assert.equal(u.hp,hp-fire.hpLoss)
    }
  })

  test(name+' splash uses both the dashing interceptor and the defender at contact',()=>{
    for(const intercept of [true,false]){
      const {g,u,ally,source,approach,step}=lane(id,'splash')
      approach()
      const hero=intercept?ally:u
      hero.y=intercept?53.5:55
      startTempest(g,hero,-1)
      source.revealed=g.time+5
      const hit=shotWarning(g),fire=incomingFire(g,u)
      assert.equal(hit.first,ally)
      assert.equal(fire.last,hit.at)
      assert.deepEqual(flashShot(g,{x:50,y:57}),{clear:true,label:'Clears '+name,at:hit.at})
      if(intercept)assert.deepEqual(flashShot(g,u),{clear:false,at:hit.at,label:rocket?'Cannon splash':'Arrow splash'})
      const hp=u.hp
      step(Math.round((hit.at-g.time)*tickRate))
      assert.ok(ally.hp<ally.max&&u.hp<hp&&!u.stun)
      assert.equal(u.hp,hp-fire.hpLoss)
      assert.equal(hero.y,hit.positions.find(h=>h.unit===hero).y)
    }
  })

  test('an allied dash can block the '+name+' unless interrupted',()=>{
    for(const interrupt of [false,true]){
      const {g,u,ally,shot,source,approach,step}=lane(id)
      approach()
      source.revealed=g.time+5
      Object.assign(ally,{x:46.5,y:53.5})
      u.y=50
      startTempest(g,ally,-1)
      if(interrupt)ally.stun=g.time+1
      const hit=shotContact(g,shot,rocket)
      assert.equal(hit.first,interrupt?u:ally)
      assert.equal(!!shotWarning(g),interrupt)
      assert.equal(!!flashShot(g,{x:50,y:56}),interrupt)
      assert.equal(incomingFire(g,u).damage>0,interrupt)
      const hp=u.hp,cover=ally.hp
      step(Math.round((hit.at-g.time)*tickRate))
      assert.equal(u.hp<hp,interrupt)
      assert.equal(ally.hp<cover,!interrupt)
    }
  })
}

function startCrossing(g,h,id,enter){
  Object.assign(h,{hero:heroes.find(e=>e.id===id),ranks:[1,1,1]})
  const dir={x:0,y:enter?-1:1}
  if(id===537){
    assert.ok(g.cast(h,0,dir))
    return
  }
  const target=g.add(1-h.team,'minion',{x:h.x,y:h.y+4*dir.y},5000,1,1)
  if(id===167)h.empowered=g.time+4
  else h.charge=g.time+4
  g.attack(h,target)
  assert.ok(h.staffDash||h.chargeDash)
  return target
}

function advanceAcross(g,u,enter){
  Object.assign(u,{hero:heroes.find(h=>h.id===167),ranks:[1,1,1],y:enter?53.4:50})
  const y=enter?-1:1
  const minion=g.add(1-u.team,'minion',{x:u.x,y:u.y+1.7*y},5000,0,1)
  assert.ok(g.cast(u,1,{x:0,y}))
  return minion
}

for(const id of [112,169]){
  const rocket=id===112,name=rocket?'cannon':'arrow'

  test(name+' samples Furious Advance and the airborne step separately, keeping Flash fixed',()=>{
    const {g,u,shot,source,approach,step}=lane(id)
    approach()
    advanceAcross(g,u,true)
    const hit=shotWarning(g)
    assert.equal(hit.first,u)
    assert.deepEqual(flashShot(g,{x:u.x,y:u.y}),{clear:true,label:'Clears '+name,at:hit.at})
    assert.equal(incomingFire(g,u).damage,0)
    source.revealed=g.time+5
    const hp=u.hp,fire=incomingFire(g,u)
    assert.equal(fire.last,hit.at)
    step(3)
    assert.ok(u.leap)
    assert.equal(shotContact(g,shot,rocket).at,hit.at)
    step(Math.round((hit.at-g.time)*tickRate)-1)
    assert.equal(u.hp,hp)
    assert.equal(u.y,hit.point.y)
    step(1)
    assert.equal(u.hp,hp-fire.hpLoss)
    assert.ok(u.hp<hp)
  })

  test(name+' splash follows a vaulting ally unless the approach is interrupted',()=>{
    for(const stopped of [false,true]){
      const {g,u,ally,source,shot,approach,step}=lane(id,'splash')
      approach()
      source.revealed=g.time+5
      advanceAcross(g,ally,true)
      if(stopped)ally.stun=g.time+1
      const hit=shotWarning(g),hp=u.hp
      assert.equal(shotContact(g,shot,rocket)?.first,stopped?undefined:ally)
      assert.equal(!!hit,!stopped)
      assert.equal(!!flashShot(g,{x:50,y:58}),!stopped)
      const fire=incomingFire(g,u)
      if(hit)assert.equal(fire.last,hit.at)
      step(hit?Math.round((hit.at-g.time)*tickRate):27)
      assert.equal(u.hp<hp,!stopped)
      assert.equal(u.hp,hp-fire.hpLoss)
    }
  })

  test(name+' warns on Thunderblaze entry, keeps Flash fixed and respects the actual shield',()=>{
    for(const enter of [true,false]){
      const {g,u,source,shot,approach,step}=lane(id)
      approach()
      u.y=enter?53.4:50
      startCrossing(g,u,537,enter)
      const fixed={x:u.x,y:u.y}
      const before=[u.x,u.y,u.shield,shot.travel,g.seed]
      const hit=shotWarning(g),land=shotContact(g,shot,rocket,u,()=>fixed)
      assert.equal(!!hit,enter)
      assert.equal(!!land,!enter)
      assert.deepEqual(flashShot(g,fixed),enter?{clear:true,label:'Clears '+name,at:hit.at}:
        {clear:false,label:'In '+name+' path',at:land.at})
      assert.equal(incomingFire(g,u).damage,0)
      assert.deepEqual([u.x,u.y,u.shield,shot.travel,g.seed],before)
      source.revealed=g.time+5
      const hp=u.hp,fire=incomingFire(g,u)
      if(hit){
        assert.equal(fire.last,hit.at)
        assert.equal(hit.first,u)
        step(Math.round((hit.at-g.time)*tickRate)-1)
        assert.equal(u.hp,hp)
        assert.equal(u.shield,before[2])
        step(1)
        assert.equal(u.shield,0)
      }else step(27)
      assert.equal(u.hp,hp-fire.hpLoss)
    }
  })

  test(name+' accounts for a charging blocker losing its target before contact',()=>{
    for(const lost of [false,true]){
      const {g,u,ally,source,shot,approach,step}=lane(id)
      approach()
      source.revealed=g.time+5
      Object.assign(ally,{x:46.5,y:53.4})
      u.y=50
      const target=startCrossing(g,ally,166,true)
      if(lost)target.hp=0
      const contact=shotContact(g,shot,rocket)
      assert.equal(contact.first,lost?u:ally)
      assert.equal(!!shotWarning(g),lost)
      assert.equal(incomingFire(g,u).damage>0,lost)
      assert.equal(!!flashShot(g,{x:50,y:56}),lost)
      const hp=u.hp,cover=ally.hp
      step(Math.round((contact.at-g.time)*tickRate))
      assert.equal(u.hp<hp,lost)
      assert.equal(ally.hp<cover,!lost)
    }
  })

  test(name+' splash samples a moving staff interceptor or a dashing bystander at detonation',()=>{
    for(const intercept of [true,false]){
      const {g,u,ally,source,approach,step}=lane(id,'splash')
      approach()
      source.revealed=g.time+5
      const actor=intercept?ally:u
      actor.y=intercept?53.4:rocket?55.2:56
      startCrossing(g,actor,intercept?167:537,true)
      const hit=shotWarning(g),fire=incomingFire(g,u)
      assert.equal(hit.first,ally)
      assert.equal(fire.last,hit.at)
      const hp=u.hp
      step(Math.round((hit.at-g.time)*tickRate))
      assert.equal(actor.y,hit.positions.find(h=>h.unit===actor).y)
      assert.ok(hp>u.hp&&ally.hp<ally.max)
      assert.equal(u.hp,hp-fire.hpLoss)
    }
  })
}

test('a concealed Advance blocker cannot reveal an earlier cannon hit',()=>{
  const {g,u,approach,step}=lane(112)
  approach()
  const minion=advanceAcross(g,u,false)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===minion||concealed(e,...args)
  assert.equal(shotWarning(g),undefined)
  g.concealed=concealed
  const hit=shotWarning(g),hp=u.hp
  assert.equal(hit.first,u)
  step(Math.round((hit.at-g.time)*tickRate))
  assert.ok(u.hp<hp)
})
