import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {rangePose} from '../web/attack-range.js'

function setup(id){
  const g=new Match(heroes.find(h=>h.id===id))
  g.time=20
  g.input.attack=true
  return g
}

test('the facing highlight points along the hero, even while dragging toward another target',()=>{
  const g=setup(169)
  g.input.attack=false
  assert.equal(rangePose(g),undefined)
  g.input.precision={pending:true}
  assert.equal(rangePose(g),undefined)
  g.input.precision={x:12,y:0}
  for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1],[.6,-.8]]){
    g.player.face={x,y}
    const {angle,radius}=rangePose(g)
    assert.ok(Math.abs(Math.sin(angle)-x)<1e-6&&Math.abs(-Math.cos(angle)-y)<1e-6)
    assert.equal(radius,8.25)
  }
  g.input.aiming=true
  assert.equal(rangePose(g),undefined)
  g.input.aiming=false
  g.player.hp=0
  assert.equal(rangePose(g),undefined)
})

test('attack and attack-move previews track hero-specific reach, including expiry',()=>{
  for(const [id,buff,reach] of [
    [169,{daybreakUntil:21},9.5],[166,{charge:21},7],[167,{empowered:21},7],
    [193,{empowered:21},7],[538,{stacks:3,willUntil:21},12],[112,{hits:4},undefined]
  ]){
    const g=setup(id),u=g.player
    Object.assign(u,buff)
    const radius=rangePose(g).radius
    assert.ok(radius>u.range)
    if(reach)assert.equal(radius,reach)
    g.input.attack=false
    g.input.movePreview=g.attackMoveScan()
    assert.equal(rangePose(g).radius,radius)
    g.time=22
    u.hits=0
    g.input.movePreview=g.attackMoveScan()
    assert.equal(rangePose(g).radius,u.range)
  }
})

test('basic attack, held attack preview and attack-move share the published ranged boundaries',()=>{
  for(const [range,ids] of [[6.5,[106,109,110,142,152,184,118]],[8.25,[112,169,174]]]){
    for(const id of ids){
      const g=setup(id),u=g.player,e=g.heroes[5]
      Object.assign(u,{x:50,y:50})
      Object.assign(e,{x:50+range+.01,y:50,revealed:30})
      g.input.hover=e
      assert.equal(rangePose(g).radius,range,u.hero.name)
      assert.equal(g.attackTarget(),null,u.hero.name)
      assert.equal(g.attackMoveScan().target,null,u.hero.name)
      e.x=50+range
      assert.ok(g.attackTarget()===e,u.hero.name)
      assert.ok(g.attackMoveScan().target===e,u.hero.name)
      g.playerActions(1/30)
      assert.equal(u.attackAt,g.time,u.hero.name)
    }
  }
})

test('a marksman can attack an outer tower from safety only with extra reach',()=>{
  const g=setup(169),u=g.player
  const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  assert.ok(g.defenses.filter(d=>d.kind==='tower').every(d=>d.range===8.9))
  Object.assign(u,{x:tower.x-9,y:tower.y})
  assert.equal(g.auxiliaryTarget('tower'),null)
  g.defend(tower)
  assert.ok(!tower.focus)
  u.daybreakUntil=g.time+5
  assert.ok(g.auxiliaryTarget('tower')===tower)
  u.daybreakUntil=g.time
  u.x=tower.x-8.89
  g.defend(tower)
  assert.ok(tower.focus===u)
  assert.equal(g.auxiliaryTarget('tower'),null)
  u.x=tower.x-8.25
  assert.ok(g.auxiliaryTarget('tower')===tower)
  u.x=tower.x-8.91
  g.defend(tower)
  assert.equal(tower.focus,null)
})

test('area and direct attack scans keep the inclusive circle, unit order and jungle rules',()=>{
  const g=setup(152),p=g.player
  const at={x:50,y:50}
  const troop=(x,y)=>Object.assign(g.add(1,'minion',{x,y},300,1,2),{revealed:30})
  const first=troop(53,54),other=troop(46,47),outside=troop(53,54.000001)
  const inside=troop(50,50)
  const camp=Object.assign(g.add(2,'monster',at,400,5,2),{buff:true,revealed:30})
  const candidates=[first,other,outside,inside,camp]
  const nearby=u=>g.enemies(u,5,at).filter(v=>candidates.includes(v))
  assert.deepEqual(nearby(p),[first,other,inside,camp])
  assert.deepEqual(nearby(g.bases[0]),[first,other,inside])
  camp.returning=true
  other.untargetableUntil=g.time+.01
  assert.deepEqual(nearby(p),[first,inside])
  Object.assign(p,at)
  assert.equal(g.target(p,0),inside)
  inside.hp=0
  assert.equal(g.target(p,0),null)
  g.time=other.untargetableUntil
  assert.deepEqual(nearby(p),[first,other])
})

test('lane bots switch between opponents, live side objectives and assigned camps during the same tick',()=>{
  for(const team of [0,1]){
    const g=setup(169),bot=g.heroes.find(h=>h.team===team&&h!==g.player)
    const player=g.player
    Object.assign(bot,{x:50,y:50,lane:1})
    Object.assign(player,{x:40,y:40})
    const troop=Object.assign(g.add(1-team,'minion',{x:52,y:50},500,10,2),{revealed:30})
    const camp=Object.assign(g.camps[0],{x:51,y:50,hp:1000,revealed:30})
    g.prepareLaneTargets()
    assert.equal(g.target(bot,3),troop)
    bot.camp=camp
    assert.equal(g.target(bot,3),camp)
    bot.camp=null
    assert.equal(g.target(bot,3),troop)
    for(const [objective,lane] of [[g.falcon,2],[g.sprite,0]]){
      bot.lane=lane
      assert.equal(g.target(bot,3),troop)
      Object.assign(objective,{x:51,y:50,hp:500,revealed:30})
      assert.equal(g.target(bot,3),objective)
      assert.equal(g.target(bot,3,false,true),null)
      bot.lane=1
      assert.equal(g.target(bot,3),troop)
      objective.hp=0
    }
    Object.assign(camp,{x:40,y:41})
    assert.equal(g.target(player,2),camp)
  }
})

test('lane scans preserve ties, deaths and new summons inside the unit update',()=>{
  for(const team of [0,1]){
    const g=setup(169),tower=g.defenses.find(d=>d.team===team&&d.tier===3&&d.lane===1)
    g.wave=Infinity
    g.bot=g.playerActions=()=>{}
    const troop=(side,dx)=>Object.assign(g.add(side,'minion',{x:tower.x+dx,y:tower.y},500,10,2),{revealed:30})
    const ally=troop(team,0),dead=troop(1-team,0),first=troop(1-team,2),second=troop(1-team,-2)
    dead.hp=0
    const defend=g.defend.bind(g)
    let checked=false
    g.defend=d=>{
      if(d!==tower)return
      checked=true
      assert.ok(!g.units.includes(dead))
      const candidates=g.laneEnemies(team)
      assert.ok(!candidates.includes(ally)&&!candidates.some(v=>v.buff))
      assert.ok(candidates.length<g.units.length)
      const threats=g.laneEnemies(team,g.defenseTargets)
      assert.deepEqual(threats,candidates.filter(v=>v.hero||v.kind==='minion'))
      assert.ok(threats.length<candidates.length)
      assert.equal(g.target(ally,2),first)
      defend(d)
      assert.equal(d.focus,first)
      first.hp=0
      assert.equal(g.target(ally,2),second)
      second.x+=6
      assert.equal(g.target(ally,2),null)
      const summon=troop(1-team,1)
      assert.equal(g.target(ally,2),summon)
      d.next=g.time
      defend(d)
      assert.equal(d.focus,summon)
    }
    g.tick(1/30)
    assert.ok(checked)
    assert.equal(g.laneEnemies(team),g.units)
  }
})

test('lane targeting skips redundant vision scans but still checks closer hidden units and siege targets',()=>{
  const g=setup(169)
  const unit=(kind,x)=>g.add(1,kind,{x,y:50},500,10,2)
  const attacker=g.add(0,'minion',{x:50,y:50},500,10,5)
  const first=unit('minion',52),tie=unit('minion',48),hidden=unit('minion',51),tower=unit('tower',54)
  g.laneEnemies=()=>[first,tie,hidden,tower]
  g.locked=()=>false
  const scanned=[]
  g.concealed=v=>{scanned.push(v);return v===hidden}
  assert.equal(g.target(attacker,5),first)
  assert.deepEqual(scanned,[first,hidden])
  attacker.siege=true
  scanned.length=0
  assert.equal(g.target(attacker,5),tower)
  assert.deepEqual(scanned,[first,hidden,tower])
})

test('a threatened hero reservation keeps the attack circle after lift until the warning clears',()=>{
  const g=setup(169)
  g.input.attack=false
  g.input.bufferedAttack={target:g.heroes[5]}
  const warning={phase:'queued',risk:'Enemy leaving range'}
  assert.equal(rangePose(g,warning).radius,g.player.range)
  assert.equal(rangePose(g,{phase:'queued'}),undefined)
  assert.equal(rangePose(g),undefined)
  g.input.aiming=true
  assert.equal(rangePose(g,warning),undefined)
  g.input.aiming=false
  g.input.bufferedAttack=null
  assert.equal(rangePose(g,warning),undefined)
})
