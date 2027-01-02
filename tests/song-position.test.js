import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {songPosition} from '../web/song-position.js'
import {songAim,alliedSong} from '../web/cai-yan.js'
import {statusList} from '../web/status-list.js'
import {dist} from '../web/kits.js'

function lane(){
  const g=new Match(heroes.find(h=>h.id===184))
  g.time=300
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const u=Object.assign(g.player,{x:60,y:94,common:'flash',nextShop:800,ranks:[1,1,1],mana:500})
  const a=Object.assign(g.heroes.find(h=>h.hero.id===169),{x:54,y:94,hp:1600,max:4000})
  const b=Object.assign(g.heroes[1],{x:62,y:94,hp:4000,max:4000})
  g.playerActions=dt=>g.heroBot(u,dt)
  const step=count=>{for(let i=0;i<count;i++)g.tick(1/30)}
  return {g,u,a,b,step}
}

test('Cai Yan closes a gap, stays near a wounded ally through all six pulses and then resumes moving',()=>{
  const {g,u,a,step}=lane()
  u.ranks[2]=0
  step(27)
  assert.ok(u.songEnd>g.time)
  assert.ok(dist(u,a)<=4)
  step(65)
  assert.equal(u.song.left,1)
  assert.equal(u.healing,300)
  const x=u.x
  step(14)
  assert.equal(u.song.left,0)
  assert.equal(u.healing,360)
  assert.ok(u.x>x)
  assert.ok(g.time<u.songEnd)
})

test('active Hymn follows an ally across the boundary while keeping a second patient in range',()=>{
  const {g,u,a,b,step}=lane()
  u.ranks[2]=0
  a.x=56.5
  b.hp=2000
  assert.ok(g.cast(u,0))
  step(1)
  assert.equal(u.healing,120)
  a.x=55.4
  step(15)
  assert.ok(dist(u,a)<=4&&dist(u,b)<=4)
  assert.equal(u.healing,240)
})

test('do not chase a lower priority ally at the expense of a critical patient',()=>{
  const {g,u,a,b}=lane()
  b.hp=400
  a.hp=3000
  u.ranks[2]=0
  assert.ok(g.cast(u,0))
  const point=songPosition(g,u)??u
  assert.ok(dist(point,b)<=4)
})

test('safe movement checks enemies in sight, tower rings and warnings, plus emergencies and difficulty',()=>{
  const {g,u,a}=lane()
  const e=Object.assign(g.heroes[5],{x:54,y:94,range:3})
  assert.ok(!songPosition(g,u))
  g.concealed=h=>h===e
  assert.ok(songPosition(g,u).x<u.x)
  g.warnings.push({x:58,y:94,radius:2,team:1,at:300.6})
  assert.ok(!songPosition(g,u))
  g.warnings.length=0
  g.defenses.push({x:49,y:94,team:1,range:10,hp:1000})
  assert.ok(!songPosition(g,u))
  g.defenses.pop()
  for(const [object,key,value] of [[a,'bomb',{}],[u,'bomb',{}],[a,'recall',301],[a,'teleport',{}],
    [a,'hp',0],[u,'mana',0],[u,'hp',u.max*.4],[u,'retreat',true],[u,'silence',301],[g,'practice',{}]]){
    const original=object[key]
    object[key]=value
    assert.ok(!songPosition(g,u),key)
    object[key]=original
  }
  g.player=e
  g.difficulty='Easy'
  assert.ok(!songPosition(g,u))
  g.difficulty='Hard'
  assert.ok(songPosition(g,u))
})

test('a player gather call outranks a healing detour',()=>{
  const {g,u,step}=lane()
  assert.ok(songPosition(g,u).x<u.x)
  g.call={type:'gather',x:66,y:94,until:307,responders:new Map([[u,u.life]])}
  step(1)
  assert.ok(u.x>60)
})

test('skip a detour that cannot reach the ally before the final pulse',()=>{
  const {g,u,a}=lane()
  u.ranks[2]=0
  assert.ok(g.cast(u,0))
  assert.ok(songPosition(g,u))
  g.time=u.songEnd-.55
  assert.ok(!songPosition(g,u))
  a.x=55.95
  assert.ok(songPosition(g,u))
  g.time=u.songEnd-.5
  assert.ok(!songPosition(g,u))
})

test('first-pulse estimates follow the cast radius, health cap, healing modifiers and Tune priority',()=>{
  const {g,u,a,b,step}=lane()
  g.playerActions=()=>{}
  a.wounded=304
  b.hp=3980
  a.x=56
  u.magic=100
  u.ranks=[2,1,2]
  const preview=slot=>songAim(g,u,slot).targets.map(({target,amount})=>[target.hero.id,amount])
  assert.deepEqual(preview(0),[[184,0],[b.hero.id,20],[169,9]])
  assert.deepEqual(preview(2),[[169,18]])
  assert.ok(g.cast(u,0))
  step(1)
  assert.equal(a.hp,1609.2)
  assert.equal(b.hp,4000)
  a.x=55
  assert.deepEqual(preview(0),[[184,0],[b.hero.id,0]])
  assert.deepEqual(preview(2),[[169,18]])
  assert.ok(g.cast(u,2))
  step(1)
  assert.equal(a.hp,1627.2)
  assert.equal(u.recipient,a)
  a.x-=.001
  assert.deepEqual(preview(2),[[184,0]])
})

test('an ally sees only remaining healing pulses in range and loses Tune when the target changes',()=>{
  const {g,u,a,b,step}=lane()
  g.player=a
  g.playerActions=()=>{}
  a.x=57
  const badge=()=>statusList(g).find(s=>s.key==='allySong')
  assert.ok(g.cast(u,0)&&g.cast(u,2))
  step(1)
  assert.deepEqual(badge().label,['Hymn ×5','Tune ×9'])
  assert.match(badge().detail,/60 HP.*90 HP/)
  b.hp=100
  assert.deepEqual(badge().label,['Hymn ×5'])
  a.x=55
  assert.ok(!badge())
  b.hp=b.max
  assert.deepEqual(badge().label,['Tune ×9'])
  a.x=57
  step(75)
  assert.deepEqual(badge().label,['Tune ×4'])
  step(60)
  assert.equal(alliedSong(g,a),undefined)
  assert.ok(!badge())
  assert.ok(a.wardEnd>g.time)
})

test('two visible enemies block a step into a crossfire but allow a step back to safety',()=>{
  const {g,u,a}=lane()
  const [left,right]=g.heroes.filter(h=>h.team!==u.team)
  Object.assign(left,{x:50,y:94,range:3})
  Object.assign(right,{x:51,y:93,range:3})
  assert.ok(!songPosition(g,u))
  a.x=66
  assert.ok(songPosition(g,u).x>u.x)
  a.x=54
  g.concealed=h=>h===left
  assert.ok(songPosition(g,u).x<u.x)
})
