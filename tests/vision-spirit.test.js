import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {brush,inSight} from '../web/vision.js'
import {open,clearLine} from '../web/nav.js'
import {spiritVisible,tickSpirits,tendSpirit,dispelDuration} from '../web/vision-spirit.js'

const match=()=>new Match(heroes[0])
test('Objectives reports only allied spirits and counts their return from activation',async()=>{
  const {structureReport}=await import('../web/match-ui.js')
  const g=match(),[s,,enemy]=g.spirits
  enemy.tower.hp=0
  tickSpirits(g)
  assert.doesNotMatch(structureReport(g),/Vision Spirit/)
  s.tower.hp=0
  tickSpirits(g)
  assert.equal(structureReport(g).match(/Vision Spirit/g).length,1)
  assert.match(structureReport(g),/Wake at ruin/)
  Object.assign(g.player,s.trigger)
  tickSpirits(g)
  assert.match(structureReport(g),/On the move/)
  g.time=s.start+6
  tickSpirits(g)
  assert.match(structureReport(g),/Watching · 54s/)
  g.time=s.start+61
  tickSpirits(g)
  assert.match(structureReport(g),/Returns in 59s/)
})

function start(g,s){
  const ally=g.heroes.find(u=>u.team===s.team)
  s.tower.hp=0
  Object.assign(ally,s.spawn)
  tickSpirits(g)
  assert.equal(s.state,'running')
  Object.assign(ally,ally.spawn)
  g.time+=5.1
  tickSpirits(g)
  assert.equal(s.state,'watching')
}

test('all four PVP_16 vision routes start behind their own inner tower and finish in walkable brush',()=>{
  const g=match()
  assert.equal(g.spirits.length,4)
  assert.equal(new Set(g.spirits.map(s=>s.tower)).size,4)
  for(const s of g.spirits){
    assert.equal(s.tower.team,s.team)
    assert.equal(s.tower.tier,2)
    assert.equal(s.tower.lane,s.lane)
    assert.notEqual(s.lane,1)
    assert.ok(Math.hypot(s.tower.x-s.trigger.x,s.tower.y-s.trigger.y)<3)
    assert.ok(open(s.trigger.x,s.trigger.y))
    for(const [i,p] of s.path.entries()){
      assert.ok(clearLine(i?s.path[i-1]:s.spawn,p))
      assert.equal(brush(p)>0,i===2)
    }
  }
})

test('the Visioncupbig Run and Idle3 clips bind to both detail levels of the APK model',()=>{
  const asset=name=>JSON.parse(readFileSync('web/assets/sprite'+name+'.json'))
  const run=asset('-run'),idle=asset('-idle3')
  assert.deepEqual([run.rows.length,run.tracks.length,idle.rows.length,idle.tracks.length],[152,81,32,77])
  for(const level of ['','-detail']){
    const {nodes}=asset(level)
    for(const clip of [run,idle])for(const [key] of clip.tracks)assert.ok(nodes[key])
  }
})

test('only a living defender can wake a spirit after its side inner tower falls',()=>{
  const g=match(),s=g.spirits[0],ally=g.player,enemy=g.heroes[5]
  g.bot=g.defend=()=>{}
  Object.assign(ally,s.trigger)
  g.tick(.05)
  assert.equal(s.state,'sealed')
  Object.assign(ally,ally.spawn)
  Object.assign(enemy,s.trigger)
  const outer=g.defenses.find(u=>u.team===s.team&&u.lane===s.lane&&u.tier===3)
  for(const d of [outer,s.tower])g.hurt(enemy,d,1000000,false,true)
  g.tick(.05)
  assert.equal(s.state,'ready')
  assert.ok(g.spirits.slice(1).every(v=>v.state==='sealed'))
  Object.assign(ally,s.trigger,{hp:0,deadUntil:50})
  Object.assign(g.add(0,'minion',s.trigger,100,1,2),{skin:'warrior0',lane:s.lane})
  g.tick(.05)
  assert.equal(s.state,'ready')
  ally.hp=ally.max
  g.tick(.05)
  assert.equal(s.state,'running')
  assert.equal(g.scouts.length,0)
  for(let i=0;i<102;i++){
    g.tick(.05)
    assert.ok(open(s.x,s.y))
  }
  assert.equal(s.state,'watching')
  assert.equal(g.scouts.length,1)
})

test('watch reveals bush ambushes without breaking stealth, then expires and returns to the same ruin',()=>{
  const g=match()
  for(const s of g.spirits){
    const enemy=g.heroes.find(u=>u.team!==s.team)
    Object.assign(enemy,s.path.at(-1))
    assert.ok(g.concealed(enemy,s.team))
    start(g,s)
    assert.equal(g.concealed(enemy,s.team),false)
    enemy.hiddenUntil=g.time+2
    assert.ok(g.concealed(enemy,s.team))
    Object.assign(enemy,enemy.spawn)
    g.time=s.start+59.99
    tickSpirits(g)
    assert.equal(s.state,'watching')
    g.time=s.start+60
    tickSpirits(g)
    assert.equal(s.state,'cooldown')
    assert.equal(g.scouts.length,0)
    assert.equal(spiritVisible(g,s,s.team),false)
    g.time=s.start+119.99
    tickSpirits(g)
    assert.equal(s.state,'cooldown')
    g.time=s.start+120
    tickSpirits(g)
    assert.equal(s.state,'ready')
    assert.deepEqual({x:s.x,y:s.y},s.spawn)
  }
})

test('a scout outside the bush cannot see the enemy spirit, contact resets on leaving or changing lives',()=>{
  const g=match(),s=g.spirits[0],[u,v]=g.heroes.slice(5)
  start(g,s)
  g.scout(u,s,6,20)
  assert.ok(inSight(g,s,u.team))
  assert.equal(spiritVisible(g,s,u.team),false)
  Object.assign(u,s.path.at(-1))
  assert.ok(spiritVisible(g,s,u.team))
  tickSpirits(g)
  g.time+=1.4;u.x+=2;tickSpirits(g)
  assert.equal(s.contacts.size,0)
  u.x-=2;tickSpirits(g)
  g.time+=1.4;u.life++;tickSpirits(g)
  Object.assign(v,s.path.at(-1))
  const gold=u.gold,other=v.gold
  g.time+=1.4;tickSpirits(g)
  assert.equal(s.state,'watching')
  g.scout(g.player,s,6,20)
  const keep=g.scouts.at(-1)
  g.time+=dispelDuration-1.4;tickSpirits(g)
  assert.equal(s.state,'cooldown')
  assert.equal(s.readyAt,s.start+120)
  assert.equal(u.gold,gold+1)
  assert.equal(v.gold,other)
  assert.ok(g.scouts.includes(keep)&&inSight(g,s,s.team))
  assert.equal(g.scouts.length,2)
  tickSpirits(g)
  assert.equal(u.gold,gold+1)
})

test('bots detour to an allied ruin and hold at a visible hostile spirit without seeing through fog',()=>{
  const g=match(),s=g.spirits[0],ally=g.heroes[1],enemy=g.heroes[5]
  s.tower.hp=0;tickSpirits(g)
  Object.assign(ally,{x:s.tower.x,y:s.tower.y})
  ally.lastFight=g.time
  assert.equal(tendSpirit(g,ally,.05),false)
  g.time=4
  for(let i=0;i<20&&s.state==='ready';i++){
    g.bot(ally,.05);g.time+=.05;tickSpirits(g)
  }
  assert.equal(s.state,'running')
  g.time+=6;tickSpirits(g)
  assert.equal(s.state,'watching')
  Object.assign(enemy,s.path[1])
  assert.equal(tendSpirit(g,enemy,.05),false)
  Object.assign(enemy,s.path.at(-1))
  for(let i=0;i<34;i++){
    g.bot(enemy,.05);g.time+=.05;tickSpirits(g)
  }
  assert.equal(s.state,'cooldown')
})

test('the Visioncupbig eye opens into the looping pose and pans the iris',()=>{
  const {rise,loop,parts}=JSON.parse(readFileSync('web/assets/spirit-eye.json'))
  assert.deepEqual(parts.map(p=>p.position.length/3),[216,420,151])
  for(const part of parts){
    const count=part.position.length/3
    assert.equal(part.uv.length,2*count)
    if(part.rgba)assert.equal(part.rgba.length,4*count)
    assert.ok(part.index.every(i=>i>=0&&i<count))
  }
  assert.equal(rise.frames.length,14)
  assert.deepEqual(rise.frames.at(-1),[-0,1.4,-0,.5,.5,.77])
  assert.equal(loop.frames.length,122)
  assert.deepEqual(loop.frames[0],loop.frames.at(-1))
  assert.deepEqual([loop.frames[30][3],loop.frames[90][3]],[.08,-.08])
})

test('Practice uses ordinary movement on both sides, keeps towers intact and retires only its own scout',async()=>{
  const {practiceSpirit}=await import('../web/practice.js')
  const {spiritDestination}=await import('../web/vision-spirit.js')
  const regular=match()
  assert.equal(practiceSpirit(regular,regular.spirits[0]),false)
  const g=new Match(heroes[0],{},null,heroes,null,'Standard',null,heroes[1])
  const towers=g.defenses.map(t=>t.hp),p=g.player
  const scout={x:40,y:60,team:0,range:3,until:200}
  g.scouts.push(scout)
  const tick=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  for(const s of g.spirits){
    const previous=g.practice.spirit,oldZone=previous?.zone,t=g.time
    assert.ok(practiceSpirit(g,s))
    assert.equal(g.time,t)
    assert.ok(g.scouts.includes(scout))
    assert.ok(!g.scouts.includes(oldZone))
    if(previous)assert.equal(previous.state,'sealed')
    assert.deepEqual(g.defenses.map(t=>t.hp),towers)
    assert.ok(spiritVisible(g,s,p.team))
    tick(6)
    assert.equal(s.contacts.size,0)
    assert.equal(s.state,s.team?'watching':'ready')
    g.order(spiritDestination(s,p.team))
    assert.ok(g.input.order)
    if(!s.team){
      tick(195)
      assert.equal(s.state,'watching')
      assert.ok(g.scouts.includes(s.zone))
    }else{
      tick(30)
      assert.ok(s.contacts.has(p))
      const zone=s.zone
      assert.ok(practiceSpirit(g,s))
      assert.equal(s.contacts.size,0)
      assert.ok(!g.scouts.includes(zone))
      g.order(spiritDestination(s,p.team))
      tick(90)
      assert.equal(s.state,'cooldown')
      assert.ok(s.dispelled)
      assert.equal(s.dispeller,0)
    }
  }
  const before=g.practice.spirit
  p.hp=0
  assert.equal(practiceSpirit(g,g.spirits[0]),false)
  assert.equal(g.practice.spirit,before)
  assert.deepEqual(g.defenses.map(t=>t.hp),towers)
})
