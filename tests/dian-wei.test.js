import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {open} from '../web/nav.js'
import {rageAttack,outburstHeal,leapLanding} from '../web/dian-wei.js'

function arena(){
  const g=new Match(heroes.find(h=>h.id===129)),u=g.player,[a,b]=g.heroes.slice(5)
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[6,6,3]})
  Object.assign(a,{x:56,y:50})
  Object.assign(b,{x:58,y:50})
  const advance=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,a,b,advance}
}
test('A failed leap preserves control, mana and cooldown. Multiple cleanses cap Rage at six',()=>{
  const {g,u,a,b}=arena()
  a.x=b.x=60
  const mana=u.mana
  Object.assign(u,{stun:2,silence:2,brandSlow:3,daggerSlow:2,sunSlow:1})
  assert.equal(g.cast(u,2),false)
  assert.equal(u.mana,mana)
  assert.equal(u.cd[2],0)
  assert.equal(u.daggerSlow,2)
  assert.ok(g.cast(u,0))
  assert.equal(u.rage,6)
  assert.equal(rageAttack(u,g.time),90)
  assert.deepEqual([u.stun,u.silence,u.brandSlow,u.daggerSlow,u.sunSlow],[0,0,0,0,0])
})
test('Leap of Fury travels during the APK jump, granting Rage per hero at impact',()=>{
  const {g,u,a,b,advance}=arena()
  a.y=b.y=u.y=48
  const hits=[]
  g.hurt=(_,e,n,magic,pure)=>hits.push([e.x,n,pure])
  assert.ok(g.cast(u,2))
  advance(3);assert.equal(u.x,50)
  advance(5);assert.equal(u.x,48.5)
  advance(2);assert.ok(u.x>48.5&&u.x<50)
  advance(6);assert.equal(u.x,55.5)
  advance(1);assert.equal(hits.length,0)
  advance(1)
  assert.deepEqual(hits,[[56,640,true],[58,640,true]])
  assert.equal(u.rage,2)
  assert.equal(a.dianRate,.6)
  assert.equal(b.dianSlow,g.time+3)
  assert.equal(u.fury,g.time+5)
})
test('Dodging the landing denies the follow-up true damage buff',()=>{
  const {g,u,a,b,advance}=arena()
  assert.ok(g.cast(u,2))
  a.y=b.y=60
  advance(26)
  assert.ok(!u.fury&&!u.rage)
})
test('Outburst snapshots its hit bonus at the stomp and halves recovery on miss',()=>{
  for(const hit of [false,true]){
    const {g,u,a,advance}=arena()
    g.cast(u,1)
    advance(6)
    assert.ok(!u.outburst)
    if(hit)a.x=52
    advance(5)
    assert.equal(outburstHeal(u,100),hit?100:50)
    if(hit)assert.equal(a.dianRate,.5)
  }
})
test('Enhanced attack charges only beyond normal reach and cleaves once per target',()=>{
  for(const x of [52,54.75]){
    const {g,u,a,b,advance}=arena()
    a.x=x;b.x=x+1
    g.settings.target="near"
    const hits=[]
    g.hurt=(_,e,n)=>hits.push([e.x,n])
    g.cast(u,0);advance(21)
    assert.equal(g.attackTarget(),a)
    g.attack(u,a)
    assert.equal(u.action,'Spell1')
    assert.equal(u.busy,g.time+(x===52?.35:.3))
    advance(2);assert.equal(hits.length,0)
    advance(1)
    assert.equal(hits.length,2)
    if(x===54.75)assert.ok(u.x>50&&u.x<54)
    advance(7)
    assert.equal(u.x,x===52?50:x-1)
    assert.deepEqual(hits,[[x,u.atk+440],[x+1,u.atk+440]])
  }
})
test('Dian Wei bots can cast through a stun without bypassing player controls',()=>{
  const {g,u,a}=arena()
  g.bot=Match.prototype.bot
  g.player=a
  a.x=52
  u.stun=2
  g.tick(1/30)
  assert.equal(u.stun,0)
  assert.equal(u.rage,2)
  assert.ok(u.cd[1]>g.time)
  assert.equal(u.cd[0],0)
})

test('Leap preview matches the committed point up close, at range and beside terrain',()=>{
  for(const [x,y,d] of [[50,50,.5],[50,48,6],[36,49,6]]){
    const {g,u,a,advance}=arena()
    Object.assign(u,{x,y})
    Object.assign(a,{x:x+d,y,revealed:10})
    const preview=leapLanding(u,a)
    assert.ok(open(preview.x,preview.y))
    if(x===36)assert.ok(preview.x<x+d-.5)
    else assert.equal(preview.x,x+Math.max(0,d-.5))
    assert.ok(g.cast(u,2,{x:1,y:0,distance:d}))
    assert.deepEqual(u.dianMotion.end,preview)
    a.y+=9
    advance(16)
    assert.deepEqual({x:u.x,y:u.y},preview)
  }
})

test('Outburst catches a late entrant at 4.2 once and releases an attack after 390 ms',()=>{
  const {g,u,a,b,advance}=arena()
  const hits=[]
  g.hurt=(_,e)=>hits.push(e.hero.id)
  assert.ok(g.cast(u,1))
  assert.equal(u.busy,.39)
  advance(7)
  assert.ok(!u.outburst)
  advance(1)
  assert.equal(u.intensity,.5)
  assert.equal(hits.length,0)
  a.x=54.2;b.x=54.201
  advance(1)
  assert.equal(u.intensity,1)
  assert.deepEqual(hits,[a.hero.id])
  a.x=52
  advance(2)
  g.attack(u,a)
  assert.equal(u.attackAt,undefined)
  advance(1)
  g.attack(u,a)
  assert.equal(u.attackAt,.4)
  advance(1)
  b.x=52
  advance(1)
  assert.deepEqual(hits,[a.hero.id])
})

test('Outburst remains on the stomp point when the caster moves away during its active window',()=>{
  const {g,u,a,b,advance}=arena()
  g.cast(u,1)
  advance(8)
  u.x=54
  a.x=46;b.x=57
  advance(6)
  assert.ok(a.dianSlow>g.time)
  assert.ok(!b.dianSlow)
})

test('Leap of Fury keeps its facing through a turn and only hits inside the forward rectangle',()=>{
  for(const [x,y,hit] of [[55.9,48,true],[55.89,48,false],[59.9,48,true],[59.91,48,false],
    [57,46.75,true],[57,49.251,false]]){
    const {g,u,a,b,advance}=arena()
    a.y=b.y=u.y=48
    u.x=51;a.x=57;b.x=60
    assert.ok(g.cast(u,2))
    assert.equal(u.busy,.8)
    advance(16)
    assert.equal(u.x,56.5)
    Object.assign(a,{x,y})
    g.input.move={x:0,y:1}
    advance(1)
    assert.ok(!u.fury)
    advance(1)
    assert.equal(!!u.fury,hit,x+'/'+y)
    assert.equal(!!a.dianSlow,hit)
    advance(6)
    g.attack(u,b)
    assert.equal(u.attackAt,.8)
  }
})

test('a second enemy can enter the landing field during the 200 ms window without refreshing Fury',()=>{
  const {g,u,a,b,advance}=arena()
  a.y=u.y=48;b.y=52
  assert.ok(g.cast(u,2))
  advance(18)
  assert.equal(u.rage,1)
  const end=u.fury
  b.y=48
  advance(8)
  assert.equal(u.rage,2)
  assert.equal(u.fury,end)
  assert.equal(a.dianSlow,3.6)
  assert.ok(b.dianSlow>a.dianSlow)
})

test('Overlapping Leap of Fury target preserves facing through aim, retreat and impact',()=>{
  const {g,u,a,b,advance}=arena()
  u.face={x:0,y:-1}
  a.x=b.x=u.x
  b.y=u.y-3
  const aim={x:1,y:0,distance:1}
  const {v,target}=g.resolveCast(u,2,aim)
  assert.equal(target===a,true)
  assert.deepEqual(v,u.face)
  assert.ok(g.cast(u,2,aim))
  assert.deepEqual(u.dianMotion.back,{x:50,y:51.5})
  advance(18)
  assert.equal(u.rage,2)
})

test('rush resets a basic swing but cannot bypass Outburst recovery',()=>{
  for(const stomp of [false,true]){
    const {g,u,a,advance}=arena()
    a.x=52
    if(stomp)g.cast(u,1)
    else g.attack(u,a)
    advance(9)
    if(!stomp)assert.ok(u.next>g.time)
    assert.ok(g.cast(u,0))
    g.attack(u,a)
    if(stomp){
      assert.equal(u.busy,.39)
      assert.equal(u.action,'Spell2')
      advance(3)
      g.attack(u,a)
    }
    assert.equal(u.attackAt,stomp?.4:.3)
    assert.equal(u.action,'Spell1')
  }
})

test('the cleave stays 1.5 units forward with a four-unit radius and hits each entrant once',()=>{
  for(const late of [false,true]){
    const {g,u,a,b,advance}=arena()
    const hits=[]
    g.hurt=(_,e)=>hits.push(e.hero.id)
    a.x=52
    b.x=55.501
    g.cast(u,0)
    g.attack(u,a)
    advance(3)
    assert.deepEqual(hits,[a.hero.id])
    advance(late?8:7)
    b.x=55.5
    advance(4)
    assert.deepEqual(hits,late?[a.hero.id]:[a.hero.id,b.hero.id])
  }
})

test('losing the marked target before contact cancels cleave damage without rewinding travel',()=>{
  const {g,u,a,b,advance}=arena()
  a.x=55;b.x=53
  u.empowered=4
  g.attack(u,a)
  advance(1)
  a.hiddenUntil=1
  advance(1)
  a.hiddenUntil=0
  const before=[a.hp,b.hp]
  advance(12)
  assert.equal(u.x,54)
  assert.deepEqual([a.hp,b.hp],before)
})

test('Leap of Fury adds its true damage once per hit, not again for item damage',()=>{
  const {g,u,a}=arena(),hits=[],hurt=g.hurt
  g.hurt=function(...args){if(args[6]==='Fury')hits.push(args[2]);return hurt.apply(this,args)}
  u.fury=g.time+5
  g.hurt(u,a,100)
  g.hurt(u,a,100,false,false,true)
  assert.deepEqual(hits,[a.max*.02])
})

test('Fury deals its last bonus before the APK timer expires, never on the expiry tick',()=>{
  const {g,u,a,advance}=arena()
  g.settings.autoAttack=false
  g.time=8/30
  assert.ok(g.cast(u,2))
  advance(18)
  assert.equal(g.time,26/30)
  const damage=()=>{
    const hp=a.hp
    const basic=g.hurt(u,a,50)
    return hp-a.hp-basic
  }
  advance(149)
  assert.ok(damage()>0)
  advance(1)
  assert.equal(g.time,176/30)
  assert.equal(damage(),0)
})
