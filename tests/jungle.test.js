import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes,teamFor} from '../web/heroes.js'
import {open} from '../web/nav.js'

test('every pick has all five roles, and both bot junglers can clear both camps',()=>{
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
  g.hurt(p,c,c.max)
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
    p.busy=p.next=0;g.attack(p,c);g.tick(.01)
    assert.equal(c.chillStacks,i)
  }
  const before=c.hp
  for(let i=0;i<62;i++)g.tick(1/30)
  assert.equal(c.hp,before-140)
  assert.equal(c.burn,null)
})
