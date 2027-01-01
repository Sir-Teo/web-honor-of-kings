import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes,teamFor} from '../web/heroes.js'
import {open} from '../web/nav.js'
import {campSites} from '../web/assets/terrain/camps.js'
import {advanceCampHeals,wouldReset} from '../web/jungle.js'
import {inPosition} from '../web/bot-combat.js'
import {riverTick} from '../web/river.js'

test('both 5v5 sides use reachable APK placements with separate cub and piglet transforms',()=>{
  const g=new Match(heroes[0])
  assert.equal(g.camps.length,20)
  assert.deepEqual(g.camps.map(c=>c.buff).slice(0,4),['azure','crimson','azure','crimson'])
  assert.deepEqual(g.camps[0].spawn,{x:27.9099,y:47.6306})
  assert.deepEqual(g.camps[3].spawn,{x:46.4865,y:21.7117})
  for(const side of [0,1]){
    const units=g.camps.filter(c=>c.side===side)
    assert.equal(units.length,10)
    for(const c of units){
      const {x,y,face,den}=campSites[side][c.buff]
      assert.ok(open(x,y))
      assert.deepEqual(c.spawn,{x,y})
      assert.ok(Math.abs(Math.hypot(face.x,face.y)-1)<1e-5)
      assert.equal(c.wild?.pack.length??1,['cheetah','cub','boar','piglet'].includes(c.buff)?2:1)
      if(c.buff==='lizard')assert.ok(!open(den.x,den.y))
      g.time=30
      g.golem(c,0)
      assert.deepEqual(c.face,face)
      c.face={x:0,y:1}
      c.returning=true
      g.golem(c,0)
      assert.deepEqual(c.face,face)
      assert.equal(c.returning,false)
    }
  }
})

test('every pick has all five roles, and both bot junglers can clear all eight camps per side',()=>{
  for(const h of heroes)assert.equal(new Set(teamFor(h).map(u=>u.lane)).size,5)
  for(const ganks of [false,true]){
    const g=new Match(heroes[0])
    const junglers=g.heroes.filter(h=>h.hero.lane==='Jungle')
    if(!ganks)for(const h of junglers)h.ganked=true
    // Allow at most the time actually spent ganking on that side. Both
    // junglers must still clear within 140 seconds of farming and travel.
    const remaining=[4200,4200]
    for(let i=0;i<4500&&remaining.some(t=>t>0);i++){
      g.tick(1/30)
      for(const h of junglers){
        if(h.gank||!remaining[h.team])continue
        if(--remaining[h.team])continue
        for(const c of g.camps.filter(c=>c.side===h.team)){
          assert.ok(open(c.spawn.x,c.spawn.y))
          assert.ok(c.life>1,c.buff+' side '+c.side+' ganks '+ganks)
        }
      }
    }
    assert.deepEqual(remaining,[0,0])
  }
})
test('both sides use the opening monster stats and each skill’s targeting distance',()=>{
  const g=new Match(heroes[0])
  g.time=30
  const opening={
    azure:[6300,190,3],crimson:[6300,190,3],cheetah:[2772,135,2.5],cub:[1848,90,2.5],
    lizard:[3570,150,5],spiketail:[3927,200,2.5],boar:[2218,100,8],piglet:[961,50,9],
    firebeak:[3927,135,2.5],bear:[3927,140,2.5]
  }
  for(const m of g.camps){
    g.golem(m,0)
    assert.deepEqual([m.hp,m.atk,m.range],opening[m.buff],m.buff)
    assert.equal(m.speed,m.buff==='lizard'?6:3)
  }
})

test('a leash reset preserves the current camp, a new life reads the current growth row',()=>{
  const g=new Match(heroes[0])
  const c=g.camps[0]
  g.time=30
  g.golem(c,0)
  c.hp=100
  c.returning=true
  g.time=90
  g.golem(c,0)
  assert.deepEqual([c.hp,c.max,c.atk],[6300,6300,190])
  for(const [time,hp,attack] of [[89.99,6300,190],[90,7477,200],[120,7977,205],[600,15000,285],[1500,15000,285]]){
    const match=new Match(heroes[0])
    match.time=time
    const enemy=match.camps[3]
    match.golem(enemy,0)
    assert.deepEqual([enemy.hp,enemy.atk],[hp,attack])
  }
})

test('camp spawn, rewards, cooldowns, transfer and respawn',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[0],enemy=g.heroes[5]
  assert.equal(c.hp,0)
  g.time=30;g.golem(c,0)
  assert.equal(c.hp,c.max)
  Object.assign(p,c.spawn,{x:c.x+3})
  p.hp-=500
  g.hurt(p,c,c.max,false,true)
  assert.equal(p.gold,407)
  assert.equal(p.hp,p.max-500)
  assert.equal(p.azure,100)
  assert.ok(g.cast(p,1))
  assert.equal(p.cd[1],30+p.hero.skills[1][1]*.8)
  g.time=30.3;advanceCampHeals(g,.3)
  assert.equal(p.hp,p.max-275)
  g.time=42;g.hurt(enemy,p,p.hp)
  assert.equal(p.azure,0)
  assert.equal(enemy.azure,112)
  g.time=119;g.golem(c,0);assert.equal(c.hp,0)
  g.time=120;g.golem(c,0);assert.ok(c.hp>0)
})
test('golems return when pulled too far and cannot grant a third team points',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[1]
  g.time=30;g.golem(c,0);g.hurt(p,c,300);g.golem(c,.1)
  assert.ok(c.search&&c.hp<c.max)
  g.time+=1/30;g.golem(c,1/30)
  assert.equal(c.hp,c.max)
  assert.equal(c.aggro,null)
  g.hurt(c,p,p.hp)
  assert.deepEqual(g.score,[0,0])
})
test('crimson burns through spawn resistance and stacks slow twice after it expires',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[0]
  g.time=30;g.golem(c,0);Object.assign(p,c.spawn)
  p.crimson=100
  g.attack(p,c);g.tick(.2)
  assert.ok(!c.chillStacks&&c.burn?.left===2)
  g.time=31
  for(let i=1;i<=2;i++){
    p.busy=p.next=0;g.attack(p,c);g.tick(.2)
    assert.equal(c.chillStacks,i)
  }
  // The second strike stacks the slow but lands inside the 500 ms
  // refresh delay. A later strike buys two pulses again.
  assert.equal(c.burn.left,1)
  for(let i=0;i<10;i++)g.tick(1/30)
  p.busy=p.next=0;g.attack(p,c);g.tick(.2)
  assert.equal(c.burn.left,2)
  const before=c.hp
  for(let i=0;i<62;i++)g.tick(1/30)
  assert.equal(c.hp,before-120)
  assert.equal(c.burn,null)
})

test('eight jungle models have their own APK skeleton, texture and combat tracks',()=>{
  const json=file=>JSON.parse(readFileSync('web/assets/'+file+'.json'))
  const source=json('sources'),g=new Match(heroes[0])
  const wild=g.camps.filter(u=>u.wild)
  assert.equal(wild.length,16)
  assert.equal(new Set(wild.map(u=>u.wild.pack)).size,12)
  const ids=new Set(wild.map(u=>u.buff))
  assert.equal(ids.size,8)
  for(const id of ids){
    const {nodes,parts}=json(id)
    assert.ok(source[id+'-body.png'].key&&source[id+'-rig'].key)
    assert.ok(parts.length&&parts.every(part=>part.bones.every(k=>nodes[k])))
    for(const action of ['idle','run','atk1','stun','dead']){
      const {rows,tracks}=json(id+'-'+action)
      assert.ok(tracks.length&&tracks.every(([key])=>nodes[key]))
      assert.ok(rows.length>1&&rows.every(row=>row.every(Number.isFinite)))
    }
  }
})

test('ordinary camps share aggression and respawn only after the last member falls',()=>{
  const g=new Match(heroes[0]),p=g.player
  const [a,b]=g.camps.find(m=>m.buff==='boar').wild.pack
  assert.equal(a.wild.pack.length,2)
  g.bot=()=>{};g.wave=Infinity
  g.time=29;g.tick(.5)
  assert.equal(a.hp,0)
  g.tick(.5)
  Object.assign(p,a.spawn)
  const gold=p.gold
  g.hurt(p,b,b.hp,false,true)
  assert.equal(p.gold,gold+21)
  assert.equal(a.aggro,p)
  assert.equal(p.piglet,undefined)
  assert.equal(b.deadUntil,Infinity)
  g.time=109;g.golem(b,0)
  assert.equal(b.hp,0)
  g.hurt(p,a,a.hp,false,true)
  assert.equal(p.gold,gold+21+47)
  assert.deepEqual(g.score,[0,0])
  for(const u of [a,b]){
    assert.equal(u.deadUntil,179)
    g.time=178;g.golem(u,0);assert.equal(u.hp,0)
    g.time=179;g.golem(u,0)
    assert.ok(u.hp===u.max&&u.hp>u.wild.base&&!u.defeat&&!u.aggro)
  }
})

test('a jungler finishes the surviving boar before leaving for a newly spawned river boss',()=>{
  const g=new Match(heroes[0]),boss=g.bosses[0]
  const u=g.heroes.find(h=>h.hero.lane==='Jungle')
  const [boar,piglet]=g.camps.find(c=>c.side===u.team&&c.buff==='boar').wild.pack
  g.time=boss.deadUntil
  for(const m of [boar,piglet])g.golem(m,0)
  Object.assign(u,boar.spawn,{camp:boar,commonReady:Infinity})
  g.hurt(u,boar,boar.hp,false,true)
  riverTick(g,boss,0)
  assert.ok(piglet.aggro===u)
  g.bot(u,1/30)
  assert.equal(u.camp?.buff,'piglet')
  g.hurt(u,piglet,piglet.hp,false,true)
  g.bot(u,1/30)
  assert.equal(u.camp?.buff,boss.buff)
})

test('a jungler dropping a returning boss chooses another live pit',()=>{
  const g=new Match(heroes[0]),[near,far]=g.bosses
  const u=g.heroes.find(h=>h.hero.lane==='Jungle')
  g.time=near.deadUntil
  for(const b of g.bosses)riverTick(g,b,0)
  Object.assign(u,near.spawn,{camp:near})
  near.returning=true
  g.bot(u,1/30)
  assert.equal(u.camp?.buff,far.buff)
})

test('camp warnings and reset use the same hero and monster boundaries',async()=>{
  const {leashRemaining}=await import('../web/jungle.js')
  const g=new Match(heroes[0]),c=g.camps[0],p=g.player
  g.time=30
  g.golem(c,0)
  c.spawn={x:50,y:50}
  c.sector={x:50,y:50,dx:1,dy:0,radius:9,cos:.5}
  Object.assign(c,{x:58,y:50,aggro:p})
  Object.assign(p,{x:62,y:50})
  assert.equal(leashRemaining(c),0)
  g.golem(c,0)
  assert.equal(c.aggro,p)
  p.x=60
  assert.equal(leashRemaining(c),1)
  c.x=59.1
  g.golem(c,0)
  assert.equal(c.returning,true)
  assert.equal(c.aggro,null)
  Object.assign(c,{returning:false,aggro:p,x:55})
  p.x=62.1
  g.golem(c,0)
  assert.ok(!c.returning&&c.search)
  g.time+=1/30
  g.golem(c,0)
  assert.equal(c.returning,true)
  assert.equal(leashRemaining(g.bosses[0]),Infinity)
})

test('a Lizard holds its firing position on both flanks',()=>{
  const g=new Match(heroes[0]),c=g.camps.find(m=>m.buff==='lizard')
  g.time=30
  g.golem(c,0)
  const d=6.8
  const side={x:c.x+d,y:c.y},along={x:c.x+d/Math.SQRT2,y:c.y+d/Math.SQRT2}
  assert.ok(open(side.x,side.y)&&open(along.x,along.y))
  assert.equal(wouldReset(c,side),false)
  assert.equal(wouldReset(c,along),false)
  assert.equal(wouldReset(g.bosses[0],side),false)
})

test('Devara bots check the actual Judgment displacement without moving the camp during planning',()=>{
  const g=new Match(heroes.find(h=>h.id===537)),u=g.player
  const c=g.camps.find(m=>m.buff==='cheetah'&&m.side===1)
  g.time=60
  for(const member of c.wild.pack)g.golem(member,0)
  for(const [x,y,allowed] of [[76.7,41,false],[81,41,true]]){
    Object.assign(u,{x,y})
    const d=Math.hypot(c.x-x,c.y-y)
    assert.equal(inPosition(u,c,d,1),allowed)
    assert.equal(inPosition(u,c,d,0),true)
    for(const m of c.wild.pack)assert.deepEqual({x:m.x,y:m.y},m.spawn)
  }
})

test('all APK pursuit sectors include the home pose and reject both flanks and the far arc',async()=>{
  const {pursuitMargin}=await import('../web/jungle.js')
  const g=new Match(heroes[0])
  for(const c of g.camps){
    const s=c.sector,{x,y,dx,dy,radius,cos}=s
    assert.ok(pursuitMargin(s,c.spawn)>1,c.buff)
    if(c.wild?.small)assert.equal(s,c.wild.pack[0].sector)
    const axis=Math.atan2(dy,dx),half=Math.acos(cos)
    const at=(angle,r)=>pursuitMargin(s,{x:x+r*Math.cos(angle),y:y+r*Math.sin(angle)})
    assert.ok(at(axis,radius-.1)>0&&at(axis,radius+.1)<0)
    for(const sign of [-1,1]){
      assert.ok(at(axis+sign*(half-.01),3)>0)
      assert.ok(at(axis+sign*(half+.01),3)<0)
    }
    assert.ok(at(axis+Math.PI,1)<0)
  }
})
