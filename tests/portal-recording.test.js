import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording,frameAt} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {portalAt,portalEvents} from '../web/portal-recording.js'
import {portalTick,portalProgress,beginPortal,cancelTeleport} from '../web/portal.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===106)),[p,other]=g.heroes
  p.common=other.common='teleport'
  Object.assign(p,{x:48,y:50})
  const troop=g.add(0,'minion',{x:50,y:50},900,100,2)
  Object.assign(troop,{skin:'archer0',lane:1})
  beginRecording(g)
  function step(t){
    g.time=t
    portalTick(g)
    captureFrame(g)
  }
  return {g,p,other,troop,step}
}

test('Two casts on a moving minion can cancel independently and arrive between map samples',()=>{
  const {g,p,other,troop,step}=setup()
  step(.04)
  for(const u of [p,other])assert.ok(g.useCommon(u,{destination:troop}))
  captureFrame(g)
  step(.98)
  troop.x=51
  step(1.04)
  cancelTeleport(other)
  step(1.08)
  step(2)
  step(2.04)
  assert.equal(p.teleport,null)
  step(2.25)
  step(3)
  const track=structuredClone(finishRecording(g)),{game,seek}=fieldPlayback(g,track.field)
  const caster=game.player
  assert.deepEqual(portalEvents(track.field.portals,g.heroes),[p,other].map((u,caster)=>
    ({at:.04,caster,name:'Teleport · '+u.hero.name})))
  for(const [t,n] of [[2.04,0],[1.04,2],[1.08,1],[0,0],[2.039,1],[2.25,0],[3,0]]){
    seek(t,1)
    const gates=portalAt(track.field,t)
    assert.equal(gates?.channels.length??0,n)
    assert.equal(game.heroes.filter(u=>u.teleport).length,n)
    const marker=frameAt(track,t).heroes[0]
    assert.ok(Math.abs(marker.x-caster.x)<.01)
    assert.ok(Math.abs(caster.x-(t<2.04?48:p.x))<.01)
    if(n){
      assert.equal(caster.teleport.u,caster)
      assert.equal(caster.teleport.v,game.units.find(u=>u.skin==='archer0'))
      assert.equal(gates.channels[0].v.x,caster.teleport.v.x)
      if(n===2){
        assert.equal(portalProgress(caster.teleport,t),.5)
        assert.equal(game.heroes[1].teleport.v,caster.teleport.v)
      }
    }
  }
  assert.equal(track.field.portals.arrivals.length,1)
  assert.equal(track.field.portals.arrivals[0].start,2.04)
})

test('Clash Lane portal stays separate from Teleport and restores its lock on backwards seeks',()=>{
  const {g,p,other,troop,step}=setup()
  Object.assign(p,g.sprite.spawn)
  g.portal.open=true
  step(65)
  assert.ok(beginPortal(g,p,troop))
  assert.ok(g.useCommon(other,{destination:g.bases[0]}))
  captureFrame(g)
  step(66)
  step(67)
  step(68)
  assert.equal(g.portal.ready,98)
  step(600)
  const track=structuredClone(finishRecording(g)),{game,seek}=fieldPlayback(g,track.field)
  assert.deepEqual(portalEvents(track.field.portals,g.heroes),[
    {at:65,caster:0,name:'Clash Lane portal · '+p.hero.name},
    {at:65,caster:1,name:'Teleport · '+other.hero.name}
  ])
  for(const t of [600,68,66,67,0,66.5]){
    seek(t,0)
    assert.equal(game.portal.open,t>=65&&t<600)
    assert.equal(game.portal.ready,t>=68?98:0)
    assert.equal(!!game.heroes[1].teleport,t>=65&&t<67)
    assert.ok(!game.player.teleport)
    const channel=game.portal.channel
    if(t>=65&&t<68){
      assert.equal(channel.u,game.player)
      assert.equal(channel.v.skin,'archer0')
      assert.ok(Math.abs(portalProgress(channel,t)-(t-65)/3)<1e-6)
    }else assert.equal(channel,null)
  }
  delete track.field.portals
  assert.deepEqual(portalEvents(track.field.portals,g.heroes),[])
  const old=fieldPlayback(g,track.field)
  old.seek(66,0)
  assert.equal(old.game.portal.channel,null)
})
