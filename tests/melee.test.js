import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes,basicAttacks} from '../web/heroes.js'
import {Match} from '../web/game.js'

function scene(hero){
  const g=new Match(hero),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:52,y:50,hp:10000,max:10000})
  return {g,u,v}
}

test('melee contact follows each APK clip including armored swings',()=>{
  let tested=0
  for(const hero of heroes.filter(h=>h.range<=4)){
    for(const armor of hero.id===193?[false,true]:[false]){
      const {g,u,v}=scene(hero)
      if(armor)u.armorUntil=20
      if(hero.id===105)u.ranks[0]=0 // Isolate all three unenhanced punches.
      for(const action of basicAttacks(hero.id)){
        g.attack(u,v)
        const shot=g.shots.at(-1)
        assert.equal(u.action,action)
        const clip=JSON.parse(readFileSync('web/assets/'+hero.id+'-'+action.toLowerCase()+(armor?'_suit':'')+'.json'))
        const frame=(shot.meleeAt-u.attackAt)/(u.busy-u.attackAt)*(clip.rows.length-1)
        assert.ok(frame>=4.99&&frame<15&&Math.abs(frame-Math.round(frame))<1e-6,hero.name+' '+frame)
        const before=v.hp
        g.tick(shot.meleeAt-g.time-.001)
        assert.equal(v.hp,before)
        g.tick(.002)
        assert.ok(v.hp<before)
        assert.ok(!g.shots.includes(shot))
        g.time=u.next
        tested++
      }
    }
  }
  assert.equal(tested,32)
})

test('a dash, stun, death or new life cancels a pending melee hit and its on-hit effects',()=>{
  for(const change of [
    (u,v)=>v.x+=5,
    u=>u.stun=1,
    u=>u.hp=0,
    u=>u.life++,
    (u,v)=>v.life++
  ]){
    const {g,u,v}=scene(heroes[0])
    u.crimson=u.charge=4
    g.attack(u,v)
    change(u,v)
    g.tick(.2)
    assert.equal(v.hp,v.max)
    assert.ok(!v.burn&&!v.holyMark&&!v.silence)
    assert.equal(g.shots.length,0)
  }
})

test('Wukong marks and Lian Po heavy punches survive a missed swing',()=>{
  for(const id of [167,105]){
    const {g,u,v}=scene(heroes.find(h=>h.id===id))
    v.mark={owner:u,until:3,left:2,damage:100}
    u.ramHits=2
    g.attack(u,v)
    v.x+=8
    g.tick(.2)
    assert.equal(v.mark.left,2)
    assert.equal(u.ramHits,2)
    assert.equal(v.hp,v.max)
  }
})

test('fourth attack clips hit on frame nine and keep their special damage',()=>{
  for(const [id,armor,last] of [[117,false,39],[123,false,43],[193,false,41],[193,true,57]]){
    const {g,u,v}=scene(heroes.find(h=>h.id===id))
    if(armor)u.armorUntil=5
    if(id===117)u.hammer=2
    else u.bonus.crit=100
    g.attack(u,v)
    const shot=g.shots[0]
    assert.equal(u.action,'Atk4')
    assert.ok(id===117?shot.hammer:shot.critical)
    assert.ok(Math.abs(shot.meleeAt-.5*9/last)<1e-6)
    g.tick(shot.meleeAt-.001)
    assert.equal(v.hp,v.max)
    g.tick(.002)
    assert.ok(v.hp<v.max)
  }
})

test('Lian Po uses the second heavy clip for a critical third strike',()=>{
  const {g,u,v}=scene(heroes.find(h=>h.id===105))
  u.ramHits=2;u.bonus.crit=100
  g.attack(u,v)
  assert.equal(u.action,'Atk_Suit')
  assert.equal(g.shots[0].damage,2*(u.atk+250))
  g.tick(.1)
  assert.equal(u.ramHits,0)
})
