import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beamAim} from '../web/bot-beam.js'
import {reactionTime} from '../web/difficulty.js'

function duel(){
  const hero=id=>heroes.find(h=>h.id===id)
  const g=new Match(hero(106),{arcana:{}},null,heroes,null,'Standard',null,hero(142)),u=g.player,a=g.heroes.find(h=>h.team)
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(a,{x:50,y:50,level:4,ranks:[1,1,1],points:0})
  Object.assign(u,{x:58,y:50})
  assert.ok(g.cast(a,2,{x:1,y:0}))
  return {g,u,a}
}

test('beam steering responds to visible movement after the difficulty delay, including a sudden reversal',()=>{
  for(const mode of ['Easy','Standard','Hard']){
    const {g,u,a}=duel()
    g.difficulty=mode
    u.y+=3
    const frames=Math.ceil(30*reactionTime(g,a))
    g.tick(1/30)
    u.y-=6
    for(let i=1;i<frames;i++)g.tick(1/30)
    assert.equal(a.face.y,0)
    g.tick(1/30)
    assert.ok(a.face.y>0)
    g.tick(1/30)
    assert.ok(Math.abs(a.face.y)<1e-8)
    g.tick(1/30)
    assert.ok(a.face.y<0)
  }
})

test('the cast stays on its intended line and forgets sightings across fog, death and recast',()=>{
  const {g,u,a}=duel()
  const bystander={...u,x:50,y:52}
  g.heroes.push(bystander)
  g.concealed=()=>false
  const acquire=()=>{
    assert.equal(beamAim(g,a),undefined)
    g.time+=.4
    assert.equal(beamAim(g,a).x,8)
  }
  acquire()
  g.concealed=()=>true
  assert.equal(beamAim(g,a),undefined)
  g.concealed=()=>false
  acquire()
  u.life++
  acquire()
  a.beamStart=g.time
  acquire()
  u.invulnerable=10
  assert.equal(beamAim(g,a),undefined)
  g.time+=.4
  assert.equal(beamAim(g,a).y,2)
})
