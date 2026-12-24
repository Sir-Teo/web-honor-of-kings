import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase} from '../web/equipment.js'
import {changePracticeHero} from '../web/practice.js'

function match(options){
  const g=new Match(heroes[0],options)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  return g
}
const run=(g,s)=>{for(let i=0;i<Math.round(s*30);i++)g.tick(1/30)}

test('a camp keeps fighting the remaining attackers when its target dies or leaves',()=>{
  for(const leave of [a=>{a.hp=0;a.deadUntil=Infinity},a=>Object.assign(a,{x:4,y:96}),()=>{}]){
    const g=match(),[u,ally]=g.heroes
    const camp=g.units.find(c=>c.buff==='crimson')
    if(!camp.hp){g.time=camp.deadUntil+.01;g.golem(camp,0)}
    for(const h of [u,ally])Object.assign(h,{x:camp.x+1,y:camp.y})
    g.hurt(u,camp,camp.max/2);g.hurt(ally,camp,10)
    const hp=camp.hp
    leave(ally);run(g,1)
    assert.ok(camp.hp<=hp,'no reset')
    assert.ok(!camp.returning)
  }
})
test('a camp still resets once everybody has gone',()=>{
  const g=match(),u=g.player,camp=g.units.find(c=>c.buff==='crimson')
  if(!camp.hp){g.time=camp.deadUntil+.01;g.golem(camp,0)}
  Object.assign(u,{x:camp.x+1,y:camp.y})
  g.hurt(u,camp,camp.max/2)
  Object.assign(u,{x:4,y:96});run(g,3)
  assert.equal(camp.hp,camp.max)
})
test('fallen allies get no kill experience',()=>{
  const g=match(),[u,ally]=g.heroes,v=g.heroes[5]
  Object.assign(u,{x:50,y:50});Object.assign(v,{x:52,y:50})
  Object.assign(ally,{x:51,y:50,hp:0,deadUntil:Infinity})
  const {xp,level}=ally
  g.hurt(u,v,1e6,false,true)
  assert.equal(v.hp,0)
  assert.deepEqual([ally.xp,ally.level],[xp,level])
})
test('Purify also removes healing reduction',()=>{
  const g=match({common:'cleanse'}),u=g.player
  Object.assign(u,{common:'cleanse',commonReady:0,imperil:9,imperilItem:1335,wounded:9})
  assert.ok(g.useCommon(u))
  assert.ok(!(u.imperil>g.time)&&!(u.wounded>g.time))
})
test('a practice hero change keeps roaming income working',()=>{
  const g=new Match(heroes[0],{},null,heroes,undefined,undefined,undefined,heroes[5]),old=g.player
  old.gold=9000
  assert.ok(purchase(old,indexOf(1711)))
  assert.ok(changePracticeHero(g,heroes[3],'flash'))
  const p=g.player,before=old.gold
  run(g,4)
  assert.equal(old.gold,before)
  p.gold=9000
  assert.ok(purchase(p,indexOf(1711)))
  assert.ok(p.roam)
})
