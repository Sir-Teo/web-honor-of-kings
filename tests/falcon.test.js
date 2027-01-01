import {incomingHits,utilityThreats} from '../web/team-aid.js'
import {recallReadout} from '../web/recall-hud.js'
import {utilityDetails} from '../web/utility-details.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {falconGust} from '../web/assets/falcon-actions.js'
import {playableClip} from '../web/models.js'
import {monsterPose} from '../web/monster-motion.js'
import {dangerSources} from '../web/river-attacks.js'
import {open} from '../web/nav.js'

function scene(){
  const g=new Match(heroes.find(h=>h.id===166))
  g.defend=g.bot=()=>{}
  g.wave=Infinity
  g.time=29.9
  g.tick(.1)
  const f=g.falcon,p=g.player,e=g.heroes[5]
  Object.assign(p,{x:f.x-2,y:f.y})
  g.hurt(p,f,50)
  return {g,f,p,e}
}

function advance(g,until,hz=30){
  while(g.time<until-1e-8)g.tick(Math.min(until-g.time,1/hz))
}

test('the gust lands on the 5v5 wing sweep, then repeats on the same clock through further hits',()=>{
  const Spell1=playableClip('falcon','Spell1',JSON.parse(readFileSync('web/assets/falcon-spell1.json')))
  assert.deepEqual([Spell1.rows.length,Spell1.rate],[34,30])
  for(const hz of [20,30,60]){
    const {g,f,p}=scene()
    advance(g,32.5,hz)
    assert.ok(!f.impact)
    g.hurt(p,f,50)
    advance(g,33.29,hz)
    assert.ok(!f.impact)
    advance(g,33.3,hz)
    assert.equal(f.spellAt,33.3)
    assert.equal(f.busy,34.2)
    assert.equal(f.impact.radius,4)
    assert.equal(f.impact.clip,1.53)
    advance(g,33.5,hz)
    assert.ok(dangerSources(g).includes(f))
    assert.equal(f.impact.hit,false)
    assert.equal(f.impact.at,34)
    const [name,age,once]=monsterPose(f,34,{Spell1},false)
    assert.deepEqual([name,Math.round(age*Spell1.rate),once],['Spell1',15,true])
    const frame=Math.round((f.impact.at-f.spellAt)*falconGust.rate)
    assert.equal(frame,21)
    assert.equal(falconGust.opacity[frame],0)
    assert.ok(falconGust.tint[frame][3]>0&&falconGust.wave[frame-1]<falconGust.wave[frame])
    Object.assign(p,{x:f.x-1,y:f.y})
    const x=p.x,hp=p.hp
    advance(g,34,hz)
    assert.equal(f.impact.hit,true)
    assert.ok(p.stun>34)
    advance(g,34.1,hz)
    assert.ok(p.x<x&&p.x>x-3)
    advance(g,34.5,hz)
    assert.ok(Math.abs(x-p.x-3)<1e-6)
    assert.equal(p.hp,hp)
    assert.ok(!dangerSources(g).includes(f))
    advance(g,37.5,hz)
    assert.equal(f.impact.at,38)
    assert.equal(f.spellAt,37.3)
  }
})

test('gust checks both teams and lane units at contact, respecting escapes and immunity',()=>{
  const {g,f,p,e}=scene()
  advance(g,33.9)
  Object.assign(p,{x:f.x-f.impact.radius-.1,y:f.y})
  Object.assign(e,{x:f.x-1,y:f.y})
  const m=g.add(0,'minion',{x:f.x-2,y:f.y},1000,0,1)
  const safe=g.heroes.slice(1,5)
  for(const [i,key] of ['indomitable','untargetableUntil','invulnerable','moonUntil'].entries())
    Object.assign(safe[i],{x:f.x-1,y:f.y,[key]:35})
  const x=p.x
  advance(g,34.4)
  assert.equal(p.x,x)
  assert.ok(e.x<f.x-1&&m.x<f.x-2)
  assert.ok(open(e.x,e.y)&&open(m.x,m.y))
  for(const v of safe)assert.equal(v.x,f.x-1)
})

test('a stun or lethal hit cancels the warning before contact, but killing the bird after contact does not stop the push',()=>{
  for(const mode of ['stun','defeat','late']){
    const {g,f,p}=scene()
    advance(g,33.8)
    const x=p.x=f.x-1
    if(mode==='late')advance(g,34.05)
    if(mode==='stun')f.stun=35
    else g.hurt(p,f,5000)
    advance(g,34.4)
    assert.equal(f.impact,null)
    if(mode==='late')assert.ok(p.x<x)
    else assert.equal(p.x,x)
  }
})

test('Alert Wind only pushes bodies on or inside its four-unit rim, including a skipped windup',()=>{
  const {g,f,p,e}=scene()
  Object.assign(p,{x:f.x-4,y:f.y})
  Object.assign(e,{x:f.x-4.001,y:f.y})
  g.tick(4)
  assert.ok(f.impact.hit)
  assert.equal(f.impact.last,34)
  assert.equal(f.shoves.length,1)
  assert.equal(f.shoves[0].v,p)
  const x=e.x
  advance(g,34.4)
  assert.equal(e.x,x)
  assert.equal(f.shoves,null)
})

test('fleeing stops at the same polygon edge before each warning, even at a low frame rate',()=>{
  for(const hz of [10,15,20,30,60]){
    const {g,f,p}=scene()
    p.x=f.x-1
    advance(g,33.5,hz)
    assert.ok(Math.abs(f.x-f.spawn.x-.762433039)<1e-8)
    assert.ok(Math.abs(f.impact.x-p.x-1.762433039)<1e-8)
    advance(g,34,hz)
    assert.ok(p.stun>g.time)
  }
})

test('a movement after the 900 ms lock interrupts the wing recovery permanently',()=>{
  const {g,f,p}=scene()
  advance(g,34.1)
  assert.equal(f.action,'Spell1')
  p.x=f.x-20
  advance(g,34.2)
  assert.ok(f.moving)
  assert.equal(f.action,'Run')
  p.x=f.x-10
  g.hurt(p,f,10)
  advance(g,34.3)
  assert.ok(!f.moving)
  assert.equal(monsterPose(f,g.time,{},false)[0],'Idle')
})

test('Alert Wind warns for Recall alone and the live push interrupts the channel',()=>{
  const {g,f,p}=scene()
  advance(g,33.5)
  Object.assign(p,{x:f.x-1,y:f.y,immune:36})
  assert.ok(g.toggleRecall(p))
  const hp=p.hp
  const [hit]=incomingHits(g,p,true)
  assert.equal(hit.power,0)
  assert.equal(hit.source,f.impact)
  assert.equal(hit.stun,true)
  assert.equal(utilityThreats(g,p).recall,34)
  assert.equal(utilityThreats(g,p).recovery,undefined)
  assert.match(utilityDetails(g,'recall').summary,/Gust in 0.5s/)
  assert.match(recallReadout(g,'Recalling').text,/Gust in 0.5s/)
  advance(g,34.1)
  assert.equal(p.hp,hp)
  assert.equal(p.recall,0)
  assert.equal(g.recallHint.text,'Recall interrupted · Stunned')
  assert.equal(utilityThreats(g,p),undefined)
})

test('safe returns, canceled gusts and protected or out-of-range heroes have no gust warning',()=>{
  const {g,f,p}=scene()
  advance(g,33.5)
  Object.assign(p,{x:f.x-1,y:f.y,recall:34})
  assert.equal(utilityThreats(g,p),undefined)
  p.recall=34.1
  assert.equal(utilityThreats(g,p).recall,34)
  for(const key of ['indomitable','invulnerable','untargetableUntil','moonUntil']){
    p[key]=35
    assert.equal(utilityThreats(g,p),undefined,key)
    p[key]=0
  }
  p.x=f.x-4.01
  assert.equal(utilityThreats(g,p),undefined)
  p.x=f.x-4
  assert.equal(utilityThreats(g,p).recall,34)
  f.stun=35
  assert.equal(utilityThreats(g,p),undefined)
})

test('the side sites keep the entry circle, opening gust and escape paths on playable ground',async()=>{
  const {sideSites}=await import('../web/assets/terrain/camps.js')
  const {combatTables}=await import('../web/assets/combat-tables.js')
  const {clearLine}=await import('../web/nav.js')
  const {escapeDistance}=await import('../web/side-sites.js')
  const {g,f}=scene()
  assert.deepEqual([f.max,f.speed,f.baseDefense.armor,f.baseDefense.resist],[4800,2.5,0,180])
  assert.equal(falconGust.shove,300)
  for(const [unit,radius] of [[f,4],[g.sprite,3]]){
    const record=sideSites[unit.buff]
    assert.equal(record.actor,combatTables.objectives[unit.buff].actor)
    assert.equal(combatTables.objectives[unit.buff].group,171)
    for(let i=0;i<360;i++){
      const a=i*Math.PI/180,dir={x:Math.cos(a),y:Math.sin(a)}
      const at=d=>({x:unit.x+d*dir.x,y:unit.y+d*dir.y})
      assert.ok(clearLine(unit,at(radius)))
      if(unit===f){
        const d=escapeDistance(f,dir)
        assert.ok(d>0&&d<radius)
        assert.ok(clearLine(f,at(d)))
        const edge={...at(d),spawn:f.spawn}
        assert.ok(escapeDistance(edge,dir)<1e-8)
        assert.ok(escapeDistance(edge,{x:-dir.x,y:-dir.y})>d)
      }
    }
  }
})
