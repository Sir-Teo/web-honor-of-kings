import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function duel(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,v=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:55,y:50,hp:50000,max:50000})
  return {g,u,v,run:s=>{for(let i=0;i<Math.round(s*30);i++)g.tick(1/30)}}
}

test('a stun ends Blazing Brilliance only after its shield breaks',()=>{
  for(const broken of [false,true])for(const tick of [0,1,5,9,31,1801]){
    const {g,u,v,run}=duel(142)
    g.time=tick/30
    assert.ok(g.cast(u,2,{x:1,y:0}));run(.6)
    if(broken)g.hurt(v,u,u.shield+50,false,true)
    Object.assign(v,{x:u.x+4,common:'stun',commonReady:0});assert.ok(g.useCommon(v))
    assert.equal(u.stun>g.time,broken)
    run(.1)
    const hp=v.hp;run(.5)
    assert.equal(u.beam>g.time,!broken)
    assert.equal(v.hp<hp,!broken)
  }
})

test('Blazing Brilliance releases control immunity on shield break at every cast tick',()=>{
  for(let tick=0;tick<300;tick++){
    const {g,u,v}=duel(142)
    g.time=tick/30
    const until=tick%3===1?g.time+1:0
    u.indomitable=until
    assert.ok(g.cast(u,2,{x:1,y:0}))
    assert.equal(u.beam,(tick+99)/30)
    assert.equal(u.shieldUntil,u.beam)
    assert.equal(u.indomitable,u.beam)
    if(tick%3===2)u.purifyUntil=g.time+1.5
    g.hurt(v,u,u.shield,false,true)
    assert.equal(u.shield,0)
    assert.equal(u.indomitable,u.purifyUntil||until)
    assert.ok(u.beam>g.time)
  }
})

test('Vaulting Shot drops a target that recalls during the approach',()=>{
  const {g,u,v,run}=duel(174)
  assert.ok(g.cast(u,2,{x:1,y:0}));run(.1)
  Object.assign(v,v.spawn)
  for(let i=0;i<30;i++){g.tick(1/30);assert.ok(dist(u,{x:50,y:50})<6)}
  assert.deepEqual([u.x,u.y],[50,50])
  assert.equal(v.hp,50000)
})

test('Resistance Boots shorten every hero slow',()=>{
  const slows=[[174,2,'vaultSlow'],[105,2,'slamSlow'],[117,0,'hammerSlow'],[153,1,'daggerSlow'],[193,0,'brandSlow'],
    [538,1,'featherSlow'],[110,0,'featherSlow'],[152,0,'frostEnd']]
  for(const [id,skill,field] of slows){
    const spans=[1411,1422].map(boots=>{
      const {g,u,v}=duel(id)
      v.x=52.5;v.boots=boots
      g.cast(u,skill,{x:1,y:0,distance:2.5})
      for(let i=0;i<90;i++){
        // Wuyan applies the slow with the empowered attack after the cast.
        if(id===117&&u.busy<=g.time)g.attack(u,v)
        g.tick(1/30);if(v[field]>g.time)return v[field]-g.time
      }
    })
    assert.ok(spans[0]>0,id+' '+field)
    assert.ok(Math.abs(spans[1]/spans[0]-.75)<.02,id+' '+spans)
  }
})
