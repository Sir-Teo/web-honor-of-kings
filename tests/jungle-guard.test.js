import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {jungleZones} from '../web/assets/terrain/jungle-guard.js'
import {invading} from '../web/jungle-guard.js'
import {statusList} from '../web/status-list.js'
import {lastHitDamage} from '../web/strikes.js'
import {smiteThreshold} from '../web/common.js'

function setup(){
  const g=new Match(heroes.find(h=>h.id===142),{arcana:{}})
  g.bot=g.defend=g.playerActions=()=>{}
  const u=g.player
  const c=g.camps.find(c=>c.side===1&&c.buff==='azure')
  Object.assign(c,{hp:c.max})
  Object.assign(u,{x:c.spawn.x,y:c.spawn.y})
  return {g,u,c}
}

test('PVP_16 protects each pack against invaders only and leaves lanes and river pits clear',()=>{
  const {g}=setup()
  for(const u of [g.player,g.heroes[5]]){
    for(const c of g.camps){
      Object.assign(u,c.spawn)
      assert.equal(invading(u,30),u.team!==c.side,c.buff)
    }
    for(const d of [...g.defenses,...g.bosses,{x:50,y:50}]){
      Object.assign(u,{x:d.x,y:d.y})
      assert.equal(invading(u,60),false)
    }
    for(const poly of jungleZones[1-u.team]){
      for(const [x,y] of poly)assert.equal(invading({...u,x,y},10),true)
    }
  }
})

test('damage reduction follows attacking hero and expires with the match clock at 4:00',()=>{
  const {g,u,c}=setup()
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:50,y:50,hp:5000,max:5000,shield:0,baseDefense:{}})
  const effect=()=>statusList(g).find(e=>e.key==='junglePenalty')
  g.time=240-1/30
  const badge=effect()
  assert.ok(badge.negative)
  assert.equal(badge.end,240)
  assert.equal(badge.icon,'assets/jungle-guard.png')
  assert.match(badge.label,/15%/)
  for(const magic of [true,false]){
    const hp=enemy.hp
    g.hurt(u,enemy,200,magic)
    assert.equal(hp-enemy.hp,170)
  }
  const hp=c.hp
  g.hurt(u,c,200)
  assert.equal(c.hp,hp-170)
  g.time=239.99999999999
  assert.equal(effect(),undefined)
  g.hurt(u,c,200,true)
  assert.equal(c.hp,hp-370)
  g.time=240
  assert.equal(invading(u,g.time),false)
})

test('Smite still matches its true damage threshold and defending minions are unaffected',()=>{
  const {g,u,c}=setup()
  u.common='smite'
  const expected=smiteThreshold(u,c,g.time),hp=c.hp
  assert.ok(g.useCommon(u,{smiteUnit:c}))
  assert.equal(c.hp,hp-expected)
  const minion=g.add(u.team,'minion',c.spawn,1000,100,2)
  const victim=g.heroes[5],before=victim.hp
  victim.baseDefense={}
  g.hurt(minion,victim,100)
  assert.equal(victim.hp,before-100)
})

test('last-hit hint and projectile impact both use the current position on each side of the boundary',()=>{
  for(const entering of [true,false]){
    const {g,u}=setup()
    Object.assign(u,{x:entering?58:59,y:50})
    const m=g.add(1,'minion',{x:52,y:50},2000,1,1)
    const full=u.atk
    assert.equal(lastHitDamage(g,m),entering?full:full*.85)
    g.attack(u,m)
    for(let i=0;i<7;i++)g.tick(1/30)
    assert.equal(m.hp,m.max)
    assert.ok(g.shots.some(s=>s.v===m&&!s.launch))
    u.x=entering?59:58
    const expected=lastHitDamage(g,m)
    assert.equal(expected,entering?full*.85:full)
    for(let i=0;i<14;i++)g.tick(1/30)
    assert.ok(Math.abs(m.max-m.hp-expected)<1e-6)
  }
})
