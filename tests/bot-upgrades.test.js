import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {autoBuy,items,indexOf} from '../web/equipment.js'

const price=id=>items[indexOf(id)].price
const ids=u=>u.bag.map(i=>items[i].id)

function earlyUpgrade(plan,opening){
  const g=new Match(heroes[0],{},null,heroes,null,'Standard',{builds:{169:plan}})
  const u=g.heroes.find(h=>h.hero.id===169),enemy=g.heroes.find(h=>h.team!==u.team)
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,gold:opening.reduce((total,id)=>total+price(id),0)})
  for(const id of opening){
    autoBuy(u)
    assert.equal(ids(u).at(-1),id)
  }
  assert.equal(u.gold,0)
  g.time=600
  for(let i=0;i<2;i++){
    if(i)g.time=u.reviveReady
    g.hurt(enemy,u,1e5,false,true)
    assert.ok(u.sanctuary)
    g.tick(2)
  }
  assert.ok(u.roamClock<1200&&ids(u).includes(1349))
  // The converted Pearl and the existing Sunchaser both count as credit.
  const {atk}=u
  u.gold=price(1156)-price(1349)-price(1141)
  autoBuy(u)
  assert.equal(u.gold,0)
  assert.equal(u.atk,atk,'the upgraded active grants the same attack once')
  assert.equal(u.activeItem,1156)
  assert.deepEqual(u.buildLog.at(-1).used.map(i=>items[i].id).sort(),[1141,1349])
  return u
}

test('a bot keeps its early Pearl upgrade without rebuying its base or an exhausted Sanctuary',()=>{
  const plan=[1156,1422,1133,1135,1136,1337]
  const u=earlyUpgrade(plan,[1141,...plan.slice(1)])
  u.gold=300
  autoBuy(u)
  assert.equal(u.gold,300)
  assert.deepEqual(ids(u).sort(),plan.slice(0,5).sort())
  u.gold=10000
  autoBuy(u)
  u.roamClock=1200
  autoBuy(u)
  assert.equal(u.gold,10000)
  assert.deepEqual(u.botBuild,plan)
})

test('one converted Pearl satisfies only one copy of a repeated bot upgrade',()=>{
  const plan=[1156,1422,1337,1156,1131,1133]
  const u=earlyUpgrade(plan,[1141,1422,1337])
  for(const id of [1141,1131,1133]){
    u.gold=price(id)
    autoBuy(u)
    assert.equal(ids(u).at(-1),id)
    assert.equal(u.gold,0)
  }
  u.gold=price(1156)-price(1141)
  autoBuy(u)
  assert.ok(ids(u).includes(1141))
  u.roamClock=1200
  autoBuy(u)
  assert.equal(u.gold,0)
  assert.deepEqual(ids(u).sort(),plan.filter(id=>id!==1337).sort())
})
