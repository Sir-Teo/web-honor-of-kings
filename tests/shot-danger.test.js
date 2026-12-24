import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {shotWarning} from '../web/shot-danger.js'
import {incomingFire} from '../web/team-aid.js'
import {tickRate} from '../web/match-clock.js'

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
