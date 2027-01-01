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
test('drawing reuses one visibility set while input checks the current state',()=>{
  const {g,p,enemy}=setup()
  Object.assign(enemy,{x:p.x+1,y:p.y,revealed:0})
  let checks=0
  const concealed=g.concealed.bind(g)
  g.concealed=(e,team)=>{checks++;return concealed(e,team)}
  assert.ok(g.lockHero(enemy))
  const visible=new Set()
  checks=0
  assert.ok(g.portraitVisible(enemy,visible))
  assert.equal(g.lockedTarget(visible),enemy)
  assert.equal(g.lockedTarget(new Set([enemy])),null)
  assert.equal(checks,0)
  enemy.hiddenUntil=g.time+5
  assert.equal(g.tapPortrait(enemy),false)
  assert.equal(g.lockedHero(),null)
  assert.equal(checks,1)
})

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
test('hero attacks ignore a tower lock and minion hover without clearing either',()=>{
  const {g,enemy,tower,small}=setup()
  g.settings.target='near'
  assert.ok(g.lockTarget(tower))
  Object.assign(g.input,{attackMode:'hero',hover:small})
  assert.equal(g.attackTarget(),enemy)
  assert.equal(g.lockedTarget(),tower)
  assert.equal(g.attackTarget(4,true),tower)
  enemy.hp=0
  assert.equal(g.attackTarget(),null)
  g.input.attackMode='basic'
  assert.equal(g.attackTarget(),tower)
  g.lockTarget(null)
  assert.equal(g.attackTarget(),small)
})
test('hero attacks use the active priority, cursor and hero lock in order',()=>{
  const {g,p,enemy,tower}=setup(),other=g.heroes[6]
  Object.assign(other,{x:p.x+.5,y:p.y,max:5000,hp:500})
  Object.assign(enemy,{max:1000,hp:300})
  Object.assign(g.input,{attackMode:'hero',hover:tower})
  g.settings.target='absolute'
  assert.equal(g.attackTarget(),enemy)
  g.settings.target='weak'
  assert.equal(g.attackTarget(),other)
  g.input.hover=enemy
  assert.equal(g.attackTarget(),enemy)
  assert.ok(g.lockHero(other))
  assert.equal(g.attackTarget(),other)
  other.x+=7
  assert.equal(g.attackTarget(),null)
  assert.equal(g.attackTarget(10),other)
  other.hiddenUntil=10
  assert.equal(g.attackTarget(),enemy)
  enemy.hiddenUntil=10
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
  assert.equal(p.gold,353)
  assert.equal(ally.gold,332)
  g.hurt(ally,large,2000)
  assert.equal(p.gold,385)
  assert.equal(ally.gold,385)
  assert.deepEqual(g.fx.filter(f=>f.kind==='gold').map(f=>f.text),['+53g','+32g'])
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
test('a portrait lock checks vision once and rejects non-heroes without clearing the lock',()=>{
  const {g,enemy,small}=setup()
  const concealed=g.concealed.bind(g)
  let checks=0
  g.concealed=(...args)=>{checks++;return concealed(...args)}
  assert.ok(g.lockHero(enemy))
  assert.equal(checks,1)
  assert.equal(g.lockHero(small),false)
  assert.equal(g.lockedHero(),enemy)
  g.settings.portraits=false
  assert.equal(g.lockHero(enemy),false)
  assert.equal(g.lockedHero(),null)
  assert.ok(g.lockTarget(small))
  assert.equal(g.lockedTarget(),small)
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
  g.heroes[1].x=55;g.heroes[1].y=50
  g.lockHero(a)
  assert.equal(g.cast(u,1),false)
  assert.equal(u.cd[1],0)
  assert.ok(g.cast(u,1,null,b))
  g.bot=()=>{};g.tick(.265)
  assert.equal(b.stun,0)
  g.tick(.001)
  assert.equal(b.stun,g.time+1.5)
  assert.equal(g.lockedHero(),a)
  a.x=57.501;u.cd[1]=0
  assert.equal(g.cast(u,1),false)
  a.x=57.5
  assert.ok(g.cast(u,1))
  a.x=58
  g.tick(.3)
  g.tick(.50)
  assert.equal(a.stun,0)
  g.tick(.005)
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

test('precision can single out minions, structures and camps independently of portraits',()=>{
  const {g,p,tower,small,large,enemy}=setup()
  g.settings.portraits=false
  small.x=p.x-2;large.y=p.y+2
  assert.equal(g.preciseTarget({x:0,y:2}),large)
  assert.ok(g.lockTarget(large))
  assert.equal(g.lockedHero(),null)
  assert.equal(g.attackTarget(),large)
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(),small)
  g.input.attackMode='basic'
  assert.equal(g.preciseTarget({x:1,y:0}),tower)
  assert.ok(g.lockTarget(tower))
  assert.equal(g.attackTarget(),tower)
  const camp=g.add(2,'monster',{x:p.x+2,y:p.y},900,60,2)
  camp.buff='azure'
  assert.ok(g.lockTarget(camp))
  assert.equal(g.attackTarget(),camp)
  camp.returning=true
  assert.equal(g.lockedTarget(),null)
  assert.ok(g.lockTarget(enemy))
  assert.equal(g.lockedHero(),enemy)
  assert.equal(g.portraitVisible(enemy),false)
  enemy.hiddenUntil=10
  assert.equal(g.lockedTarget(),null)
  assert.equal(g.preciseTarget({x:0,y:12}),null)
})

test('precision respects vision, attack range, allied units and respawns',()=>{
  const g=new Match(heroes[0]),p=g.player
  Object.assign(p,{x:50,y:50})
  const target=g.add(1,'minion',{x:59,y:50},200,1,1)
  assert.equal(g.lockTarget(p),false)
  assert.ok(g.lockTarget(target))
  assert.equal(g.attackTarget(),null)
  target.life++
  assert.equal(g.lockedTarget(),null)
  target.x=69
  assert.equal(g.lockTarget(target),false)
  target.x=52
  g.input.precision={x:2,y:0}
  g.settings.autoAttack=true
  g.input.attack=true
  g.input.move={x:1,y:0}
  g.playerActions(1/30)
  assert.ok(p.x>50)
  assert.equal(target.hp,200)
  assert.ok(!p.attackAt)
})
