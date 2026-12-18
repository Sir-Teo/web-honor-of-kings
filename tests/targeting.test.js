import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function setup(){
  const g=new Match(heroes[0]),p=g.player
  const tower=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
  const place=u=>Object.assign(u,{x:tower.x-1,y:tower.y})
  place(p)
  const enemy=place(g.heroes[5])
  const large=g.add(1,'minion',p,500,40,2)
  const small=g.add(1,'minion',p,100,40,2)
  g.input.hover=enemy
  return {g,p,tower,enemy,small,large}
}
test('dedicated attacks restrict hover and never fall back to heroes',()=>{
  const {g,p,tower,enemy,small,large}=setup()
  assert.equal(g.attackTarget(),enemy)
  g.input.attackMode='tower'
  assert.equal(g.attackTarget(),tower)
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(),small)
  g.input.hover=large
  assert.equal(g.attackTarget(),large)
  large.hp=small.hp=0
  assert.equal(g.attackTarget(),null)
  const monster=g.units.find(u=>u.buff)
  Object.assign(monster,{hp:1000,x:p.x,y:p.y})
  assert.equal(g.attackTarget(),monster)
  monster.returning=true
  assert.equal(g.attackTarget(),null)
})
test('structures become valid in lane order',()=>{
  const {g,p,tower}=setup()
  g.input.attackMode='tower'
  const base=g.bases[1]
  Object.assign(p,{x:base.x,y:base.y})
  assert.equal(g.attackTarget(),null)
  for(const d of g.defenses)if(d.team&&d.lane===tower.lane)d.hp=0
  assert.equal(g.attackTarget(),base)
})
test('lowest HP and lowest percentage select different heroes',()=>{
  const {g,p,enemy}=setup(),other=g.heroes[6]
  Object.assign(other,{x:p.x,y:p.y,max:5000,hp:500})
  Object.assign(enemy,{max:1000,hp:300})
  g.input.hover=null
  g.settings.target='absolute'
  assert.equal(g.attackTarget(),enemy)
  g.settings.target='weak'
  assert.equal(g.attackTarget(),other)
})
test('last hit bonus goes only to the hero who kills the minion',()=>{
  const {g,p,small,large}=setup(),ally=g.heroes.find(u=>u!==p&&!u.team)
  Object.assign(ally,{x:p.x,y:p.y})
  g.hurt(p,small,2000)
  assert.equal(p.gold,372)
  assert.equal(ally.gold,348)
  g.hurt(ally,large,2000)
  assert.equal(p.gold,420)
  assert.equal(ally.gold,420)
  assert.deepEqual(g.fx.filter(f=>f.kind==='gold').map(f=>f.text),['+72g','+48g'])
})

test('portrait lock takes priority over hover without changing tower and minion attacks',()=>{
  const {g,p,tower,enemy,small}=setup()
  const other=g.heroes[6]
  Object.assign(other,{x:p.x,y:p.y})
  assert.ok(g.lockHero(other))
  assert.equal(g.attackTarget(),other)
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(),small)
  g.input.attackMode='tower'
  assert.equal(g.attackTarget(),tower)
  g.input.attackMode='basic'
  other.x+=6
  assert.equal(g.attackTarget(),null)
  g.lockHero(null)
  assert.equal(g.attackTarget(),enemy)
})
test('locks expire on lost vision, range, life change or player death',()=>{
  const g=new Match(heroes[0]),u=g.player,e=g.heroes[5]
  Object.assign(u,{x:50,y:50})
  Object.assign(e,{x:53,y:50})
  assert.equal(g.lockHero(u),false)
  assert.ok(g.lockHero(e))
  e.hiddenUntil=3
  assert.equal(g.lockedHero(),null)
  assert.equal(g.lockHero(e),false)
  e.hiddenUntil=0
  assert.ok(g.lockHero(e))
  e.x=70
  assert.equal(g.lockedHero(),null)
  e.x=53
  g.lockHero(e)
  e.life++
  assert.equal(g.lockedHero(),null)
  g.lockHero(e)
  g.hurt(e,u,9000)
  assert.equal(g.input.lock,null)
})
test('targeted skills respect range and allow one cast at a different portrait',()=>{
  const g=new Match(heroes.find(h=>h.id===109)),u=g.player,a=g.heroes[5],b=g.heroes[6]
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(a,{x:63,y:50})
  Object.assign(b,{x:51,y:50})
  g.lockHero(a)
  assert.equal(g.cast(u,1),false)
  assert.equal(u.cd[1],0)
  assert.ok(g.cast(u,1,null,b))
  g.bot=()=>{};g.tick(.04)
  assert.equal(b.stun,g.time+1.5)
  assert.equal(g.lockedHero(),a)
  a.x=58;u.cd[1]=0
  assert.ok(g.cast(u,1))
  g.tick(.26)
  assert.equal(a.stun,g.time+1.5)
})
test('a stale portrait cannot redirect a skill to a different enemy',()=>{
  const {g,p,enemy}=setup()
  p.ranks[2]=1
  enemy.hp=0
  assert.equal(g.cast(p,2,null,enemy),false)
  assert.equal(p.cd[2],0)
  g.settings.portraits=false
  assert.equal(g.lockHero(g.heroes[6]),false)
})
