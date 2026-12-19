import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes,teamFor} from '../web/heroes.js'
import {open} from '../web/nav.js'

test('every pick has all five roles, and both bot junglers can clear all seven camps per side',()=>{
  for(const h of heroes)assert.equal(new Set(teamFor(h).map(u=>u.lane)).size,5)
  const g=new Match(heroes[0])
  for(let i=0;i<3600;i++)g.tick(1/30)
  for(const c of g.camps){
    assert.ok(open(c.spawn.x,c.spawn.y))
    assert.ok(c.life>1,c.buff+' side '+c.side)
  }
})
test('camp spawn, rewards, cooldowns, transfer and respawn',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[0],enemy=g.heroes[5]
  assert.equal(c.hp,0)
  g.time=30;g.golem(c,0)
  assert.equal(c.hp,c.max)
  p.hp-=500
  g.hurt(p,c,c.max,false,true)
  assert.equal(p.gold,402)
  assert.equal(p.hp,p.max-275)
  assert.equal(p.azure,100)
  g.cast(p,0)
  assert.equal(p.cd[0],30+p.hero.skills[0][1]*.8)
  g.time=42;g.hurt(enemy,p,p.hp)
  assert.equal(p.azure,0)
  assert.equal(enemy.azure,112)
  g.time=119;g.golem(c,0);assert.equal(c.hp,0)
  g.time=120;g.golem(c,0);assert.ok(c.hp>0)
})
test('golems return when pulled too far and cannot grant a third team points',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[1]
  g.time=30;g.golem(c,0);g.hurt(p,c,300);g.golem(c,.1)
  assert.equal(c.hp,c.max)
  assert.equal(c.aggro,null)
  g.hurt(c,p,p.hp)
  assert.deepEqual(g.score,[0,0])
})
test('crimson attacks stack slow twice and burn for two ticks',()=>{
  const g=new Match(heroes[0]),p=g.player,c=g.camps[0]
  g.time=30;g.golem(c,0);Object.assign(p,c.spawn)
  p.crimson=100
  for(let i=1;i<=2;i++){
    p.busy=p.next=0;g.attack(p,c);g.tick(.11)
    assert.equal(c.chillStacks,i)
  }
  const before=c.hp
  for(let i=0;i<62;i++)g.tick(1/30)
  assert.equal(c.hp,before-140)
  assert.equal(c.burn,null)
})

test('eight jungle models have their own APK skeleton, texture and combat tracks',()=>{
  const json=file=>JSON.parse(readFileSync('web/assets/'+file+'.json'))
  const source=json('sources'),g=new Match(heroes[0])
  const wild=g.camps.filter(u=>u.wild)
  assert.equal(wild.length,18)
  assert.equal(new Set(wild.map(u=>u.wild.pack)).size,10)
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
  const [a,b,c]=g.camps.find(m=>m.buff==='boar').wild.pack
  g.bot=()=>{};g.wave=Infinity
  g.time=29;g.tick(.5)
  assert.equal(a.hp,0)
  g.tick(.5)
  Object.assign(p,a.spawn)
  const gold=p.gold
  g.hurt(p,b,b.hp,false,true)
  assert.equal(p.gold,gold+19)
  assert.equal(a.aggro,p)
  assert.equal(c.aggro,p)
  assert.equal(p.piglet,undefined)
  assert.equal(b.deadUntil,Infinity)
  g.time=109;g.golem(b,0)
  assert.equal(b.hp,0)
  g.hurt(p,a,a.hp,false,true)
  g.hurt(p,c,c.hp,false,true)
  assert.equal(p.gold,gold+78)
  assert.deepEqual(g.score,[0,0])
  for(const u of [a,b,c]){
    assert.equal(u.deadUntil,179)
    g.time=178;g.golem(u,0);assert.equal(u.hp,0)
    g.time=179;g.golem(u,0)
    assert.ok(u.hp===u.max&&u.hp>u.wild.base&&!u.defeat&&!u.aggro)
  }
})

test('camp warnings and reset use the same hero and monster boundaries',async()=>{
  const {leashRemaining}=await import('../web/jungle.js')
  const g=new Match(heroes[0]),c=g.camps[0],p=g.player
  g.time=30
  g.golem(c,0)
  c.spawn={x:50,y:50}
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
  assert.equal(c.returning,true)
  assert.equal(leashRemaining(g.bosses[0]),Infinity)
})
