import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes,basicAttacks} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {incomingHits} from '../web/team-aid.js'
import {heroSkillStats} from '../web/assets/hero-skill-stats.js'
import {attackClock,attackFraction} from '../web/attack-motion.js'
import {instantiate,animate} from '../web/models.js'
import {Vector3} from '../web/lib/three.module.min.js'

function scene(hero){
  const g=new Match(hero),u=g.player,v=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:52,y:50,hp:10000,max:10000})
  return {g,u,v}
}

test('the outer radius keeps a melee lock through windup without extending target selection',()=>{
  assert.equal(heroSkillStats.meleeLockExtra,1200)
  for(const hero of heroes.filter(h=>!h.ranged)){
    const forms=[{}]
    if(hero.id===117)forms.push({hammer:1})
    if(hero.id===193)forms.push({armorUntil:1})
    for(const form of forms)for(const extra of [.7,1.2,1.201]){
      const {g,u,v}=scene(hero)
      Object.assign(u,form)
      const reach=g.attackReach(),label=[hero.name,reach,extra].join(' ')
      v.x=u.x+reach+extra
      g.input.hover=v
      assert.equal(g.attackTarget(),null,label)
      v.x=u.x+reach
      assert.ok(g.attackTarget()===v,label)
      g.attack(u,v)
      const shot=g.shots.find(s=>s.u===u)
      assert.equal(shot.reach,reach,label)
      v.x+=extra
      const hit=extra<=1.2
      assert.equal(!!incomingHits(g,v)?.some(h=>h.source===shot),hit,label)
      const before=v.hp
      g.tick(shot.meleeAt)
      assert.equal(v.hp<before,hit,label)
    }
  }
})

test('Tempest checks the sword from its landing after displacement on the contact tick',()=>{
  for(const armored of [false,true])for(const enters of [false,true]){
    const {g,u,v}=scene(heroes.find(h=>h.id===193))
    Object.assign(u,{empowered:2,armorUntil:armored?2:0})
    v.x=u.x+4
    g.attack(u,v)
    const {shot,to,end}=u.tempestDash
    const boundary=to.x+(armored?4.2:4)
    v.x=boundary+(enters ? .1 : -.1)
    g.later(u,end,()=>{v.x=boundary+(enters?0:.01)})
    const before=v.hp
    for(let i=0;i<8;i++)g.tick(1/30)
    assert.equal(v.hp,before)
    g.tick(1/30)
    assert.equal(v.hp<before,enters)
    assert.ok(!g.shots.includes(shot))
  }
})

test('melee contact follows each APK clip including armored swings',()=>{
  let tested=0
  for(const hero of heroes.filter(h=>!h.ranged)){
    for(const armor of hero.id===193?[false,true]:[false]){
      const {g,u,v}=scene(hero)
      if(armor)u.armorUntil=20
      if(hero.id===105)u.ranks[0]=0 // Isolate all three unenhanced punches.
      for(const action of basicAttacks(hero.id)){
        g.attack(u,v)
        const shot=g.shots.at(-1)
        assert.equal(u.action,action)
        const clip=JSON.parse(readFileSync('web/assets/'+hero.id+'-'+action.toLowerCase()+(armor?'_suit':'')+'.json'))
        const frame=attackFraction(u,shot.meleeAt)*(clip.rows.length-2)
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
    g.tick(.3)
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

test('the hammer slam and critical blades hit on their own action events and keep their special damage',()=>{
  for(const [id,armor,last] of [[117,false,40],[123,false,42],[193,false,40],[193,true,56]]){
    const {g,u,v}=scene(heroes.find(h=>h.id===id))
    if(armor)u.armorUntil=5
    if(id===117)u.hammer=2
    else u.bonus.crit=100
    g.attack(u,v)
    const shot=g.shots[0]
    assert.equal(u.action,id===117?'Atk3':'Atk4')
    assert.ok(id===117?shot.hammer:shot.critical)
    assert.equal(shot.meleeAt,id===117?.462:.2)
    assert.ok(Math.abs(attackFraction(u,shot.meleeAt)*last-(id===117?14:9))<1e-6)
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
  assert.equal(g.shots[0].damage,1.85*(u.atk+250))
  g.tick(.2)
  assert.equal(u.ramHits,0)
})

test('the first damage tick shows the contact pose at both attack rates',()=>{
  for(const hero of heroes.filter(h=>!h.ranged)){
    for(const speed of [0,120]){
      const {g,u,v}=scene(hero)
      u.bonus.speed=speed
      g.attack(u,v)
      const {meleeAt}=g.shots[0],{busy,next}=u
      const rate=1+(u.baseSpeed+speed)/100
      const contact=hero.id===114?.3:hero.id===129?.25:.2
      assert.ok(Math.abs(meleeAt-contact/rate)<1e-8,hero.name)
      while(g.time+1/30<meleeAt-1e-8)g.tick(1/30)
      assert.equal(v.hp,v.max)
      assert.ok(Math.abs(attackClock(u,g.time,g.time+1/30)-meleeAt)<1e-8)
      g.tick(1/30)
      assert.ok(v.hp<v.max,hero.name)
      assert.equal(attackClock(u,g.time),meleeAt)
      assert.equal(attackClock(u,g.time,g.time+1/60),meleeAt)
      g.tick(1/30)
      assert.ok(attackClock(u,g.time)>meleeAt)
      assert.ok(Math.abs(attackClock(u,busy)-busy)<1e-8)
      assert.deepEqual([u.busy,u.next],[busy,next])
    }
  }
})

test('punch selection follows the striking fist even after misses decouple combo progress',()=>{
  const hero=heroes.find(h=>h.id===105)
  const load=key=>JSON.parse(readFileSync('web/assets/105'+key+'.json'))
  const {nodes,parts}=load('')
  const model=instantiate(nodes,parts,null,null,null,true)
  for(const [index,action] of ['Atk1','Atk2','Atk3','Atk1_Suit','Atk_Suit'].entries()){
    const {g,u,v}=scene(hero)
    u.ramHits=index>=3?2:0
    u.attackAt=-.9
    u.swing=index%3-1
    if(index===4)u.bonus.crit=100
    g.attack(u,v)
    assert.equal(u.action,action)
    const {sweep,meleeAt}=g.shots[0]
    assert.deepEqual(sweep,{kind:'punch',index,yaw:Math.PI/2})
    const clip=load('-'+action.toLowerCase())
    const frame=attackFraction(u,meleeAt)*(clip.rows.length-2)
    assert.ok(Math.abs(frame-7)<1e-8)
    function hands(i){
      animate(model,clip,i/clip.rate)
      model.updateMatrixWorld(true)
      return ['L','R'].map(side=>model.getObjectByName('Bip001 '+side+' Hand').getWorldPosition(new Vector3()))
    }
    const hand=index===1||index===2?0:1
    const hit=hands(frame)
    assert.ok(hit[hand].z>hit[1-hand].z+1)
    const after=hands(frame+1)[hand]
    if(index===1)assert.ok(after.y>hit[hand].y+.5)
    else if(index<3)assert.ok(after.y<hit[hand].y-.5)
    else assert.ok(after.z>1.5&&Math.abs(after.x)<.1)
    v.y+=.5
    g.tick(.2)
    assert.deepEqual(g.fx.find(f=>f.sweep)?.sweep,sweep)
  }
})
