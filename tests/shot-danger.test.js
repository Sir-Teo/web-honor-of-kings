import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {flashShot,shotContact,shotWarning} from '../web/shot-danger.js'
import {flashLanding} from '../web/common.js'
import {incomingFire} from '../web/team-aid.js'
import {advanceTime,tickRate} from '../web/match-clock.js'

function lane(id,mode='direct',bot=false){
  const g=new Match(heroes.find(h=>h.id===id))
  const source=g.player,u=g.heroes[5],ally=g.heroes[6],rocket=id===112
  g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  g.time=80
  const y=mode==='splash'?(rocket?52:53):51
  Object.assign(source,{x:31,y:50,ranks:[1,1,1]})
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
