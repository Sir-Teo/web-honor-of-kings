import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {lastHitDamage} from '../web/strikes.js'

function scene(id=166){
  const g=new Match(heroes.find(h=>h.id===id),{arcana:{}})
  const u=g.player
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.sample=list=>list.at(-1)
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],bonus:{},drain:0})
  const add=(dx,dy=0,hp=3000)=>Object.assign(g.add(1,'minion',{x:50+dx,y:50+dy},hp,0,1),{lane:0})
  const v=add(2)
  const land=()=>g.tick(g.shots[0].meleeAt-g.time+.0001)
  return {g,u,v,add,land}
}
const loss=e=>e.max-e.hp
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b)

for(const h of heroes.filter(h=>!h.ranged))test(h.name+' hits a group at one APK contact with one attack',()=>{
  const {g,u,v,add,land}=scene(h.id)
  const side=({105:2.25,123:2,167:1.75,538:1.75})[h.id]??1.5
  const front=({114:4.5,123:5,129:4.5,167:4,538:5.25})[h.id]??3.5
  const other=add(1,1),behind=add(-1.01),edge=add(1,side),wide=add(1,side+.01)
  const corner=add(front,-side),far=add(front+.01)
  const hidden=add(1),team=add(1),untouchable=add(2)
  team.team=u.team
  untouchable.untargetableUntil=1
  g.concealed=e=>e===hidden
  const expected=lastHitDamage(g,v)
  g.attack(u,v)
  const next=u.next
  g.tick(g.shots[0].meleeAt-.002)
  for(const e of [v,other,edge,corner])assert.equal(loss(e),0)
  u.face={x:-1,y:0}
  land()
  assert.equal(u.next,next)
  for(const e of [v,other,edge,corner])near(loss(e),expected)
  for(const e of [behind,wide,far,hidden,team,untouchable])assert.equal(loss(e),0)
  if(h.id===105)assert.equal(u.ramHits,1)
  assert.equal(g.shots.length,0)
})

test('stepping into or out of a swing changes Kaizer isolation and the minion finish preview',()=>{
  for(const enter of [false,true]){
    const {g,u,v,add,land}=scene(193)
    const other=add(enter?-1:1)
    near(lastHitDamage(g,v),u.atk*(enter?1.5:1))
    g.attack(u,v)
    other.x=enter?51:49
    const expected=lastHitDamage(g,v)
    land()
    near(loss(v),expected)
    near(loss(other),enter?u.atk:0)
    near(loss(v),u.atk*(enter?1:1.5))
  }
})

test('a broken target lock cancels the entire arc and structure attacks stay single target',()=>{
  for(const mode of ['stun','escape','tower','behind tower','charge']){
    const {g,u,v,add,land}=scene()
    const other=add(2,1)
    if(mode==='tower')v.kind='tower'
    if(mode==='behind tower')other.kind='tower'
    if(mode==='charge')u.charge=2
    g.attack(u,v)
    if(mode==='stun')u.stun=1
    if(mode==='escape')v.x=58
    land()
    assert.equal(loss(other),0,mode)
    if(mode==='escape'||mode==='stun')assert.equal(loss(v),0)
  }
})

test('three minions pay their own last hits on one contact and a ranged shot stays single target',()=>{
  for(const id of [166,169,193]){
    const {g,u,v,add}=scene(id)
    const d=id===193?6:2
    if(id===193){u.empowered=5;v.x=50+d}
    const pair=[add(d,1,5),add(d,-1,5)]
    v.hp=5
    const gold=u.gold,xp=u.xp
    g.attack(u,v)
    for(let i=0;i<15;i++)g.tick(1/30)
    const n=id===169?1:3
    assert.equal([v,...pair].filter(e=>!e.hp).length,n)
    assert.equal(u.gold-gold,61*n)
    assert.equal(u.level,n===3?2:1)
    near(u.xp-xp,54*n-(n===3?160:0))
  }
})

test('separate crit steps and armor use the smallest single lifesteal return',()=>{
  const {g,u,v,add,land}=scene(114)
  const armored=add(2,1),last=add(2,-1)
  armored.baseDefense={armor:1800}
  u.hp-=1000
  u.drain=.2
  u.bonus.crit=50
  const hp=u.hp
  g.attack(u,v)
  land()
  near(loss(v),u.atk)
  near(loss(armored),u.atk*1.85/4)
  near(loss(last),u.atk)
  near(u.hp-hp,u.atk*1.85/4*.2)
  assert.equal(u.critCharge,50)
})

test('Wukong resolves each staff mark only on its owner and only for targets hit',()=>{
  const {g,u,v,add,land}=scene(167)
  const other=add(2,1),miss=add(-1.01)
  for(const [i,e] of [v,other,miss].entries())e.mark={owner:u,damage:100*(i+1),left:2,until:4}
  g.attack(u,v)
  land()
  near(loss(v),u.atk+100)
  near(loss(other),u.atk+200)
  assert.deepEqual([v,other,miss].map(e=>e.mark.left),[1,1,2])
})

test('Cudgel evaluates both targets at impact without rerolling or multiplying the mark',()=>{
  for(const empowered of [false,true])for(const change of ['expire','apply','refresh','foreign']){
    const {g,u,v,add,land}=scene(167)
    const other=add(2,1)
    Object.assign(u,{empowered:empowered?5:0,critCharge:80})
    const make=()=>({owner:u,left:2,damage:90,until:4})
    const old=v.mark=change==='apply'?null:make()
    other.mark=make()
    g.attack(u,v)
    const shot=g.shots[0]
    const base=u.atk+(empowered?475:0)
    assert.ok(shot.critical)
    u.bonus.critDamage=50
    if(change==='expire')v.mark.until=other.mark.until=shot.meleeAt
    else v.mark={...make(),owner:change==='foreign'?{}:u,damage:200}
    land()
    const active=change==='apply'||change==='refresh'
    near(loss(v),base*1.5+(active?200:0))
    near(loss(other),base+(change==='expire'?0:90))
    assert.equal(v.mark.left,active?1:2)
    if(old)assert.equal(old.left,2)
    assert.equal(other.mark.left,change==='expire'?2:1)
  }
})

test('hitting a defender beside a minion draws wave and tower aggression',()=>{
  const {g,u,v,land}=scene()
  const hero=g.heroes[5],tower=g.defenses.find(d=>d.team===1&&d.tier===3)
  Object.assign(tower,{x:53,y:50})
  Object.assign(hero,{x:52,y:51})
  g.attack(u,v)
  assert.equal(v.retaliation,undefined)
  land()
  assert.equal(v.retaliation?.attacker,u)
  assert.equal(tower.focus,u)
  assert.ok(loss(hero)>0)
})

test('a single attack can tag both live monsters in a pack with Hunter',()=>{
  const {g,u}=scene(167)
  g.time=30
  const [boar,piglet]=g.camps.find(m=>m.buff==='boar').wild.pack
  for(const m of [boar,piglet])g.golem(m,0)
  const dx=piglet.x-boar.x,dy=piglet.y-boar.y,d=Math.hypot(dx,dy)
  // Line the two monsters up inside the four-unit staff reach.
  Object.assign(u,{x:boar.x-dx/d*1.5,y:boar.y-dy/d*1.5,jungle:{tier:1}})
  g.attack(u,boar)
  g.tick(.2)
  for(const m of [boar,piglet]){
    assert.ok(loss(m)>0,m.buff)
    assert.equal(m.hunters.get(u).left,4)
    assert.equal(m.aggro,u)
  }
})

test('the wider fist, staff thrust and extended axe change the contact box, including on a diagonal',()=>{
  for(const [id,prior,reach,along,side,hit] of [
    [105,{},0,4,0,false],[105,{ramHits:2},0,4,0,true],
    [167,{},0,2,1.6,true],[167,{swing:1,attackAt:-1},0,2,1.6,false],
    [129,{},0,5,0,false],[129,{},1,5,0,true]
  ]){
    const {g,u,v,add,land}=scene(id)
    Object.assign(u,prior)
    u.range+=reach
    v.y+=2
    const other=add((along-side)*Math.SQRT1_2,(along+side)*Math.SQRT1_2)
    g.attack(u,v)
    u.range=u.hero.range
    land()
    assert.equal(loss(other)>0,hit,id+' '+u.action)
  }
})

test('Storm and Stress locks its hammer area on the original aim through the longer windup',()=>{
  const {g,u,v,add,land}=scene(117)
  const edge=add(5,3),wide=add(5,3.01)
  u.hammer=4
  g.attack(u,v)
  v.y-=1
  land()
  assert.ok(loss(edge)>0&&edge.hammerSlow>g.time)
  assert.equal(loss(wide),0)
})

test('Tempest checks isolation against the box at landing and damages late entrants once',()=>{
  for(const armored of [false,true])for(const enter of [false,true]){
    const {g,u,v,add}=scene(193)
    v.x=56
    const landing=armored?54.5:55
    if(armored)u.armorUntil=1
    u.empowered=5
    const solo=lastHitDamage(g,v)
    // A unit just behind the box is close to the primary but outside the cut.
    const behind=add(landing-50-.501)
    const side=add(landing-50+4.5,enter?1.501:1.5)
    near(lastHitDamage(g,v),enter?solo:solo/1.5)
    g.attack(u,v)
    g.tick(.2)
    near(u.x,landing)
    near(loss(v),0)
    side.y=enter?51.5:51.501
    g.tick(.1)
    near(loss(v),enter?solo/1.5:solo)
    near(loss(side),enter?solo/1.5:0)
    near(loss(behind),0)
    assert.equal(g.shots.length,0)
  }
})
