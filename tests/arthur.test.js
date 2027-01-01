import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {markedSpeed} from '../web/arthur.js'

function setup(){
  const g=new Match(heroes[0]),u=g.player,v=g.heroes[5]
  // Keep the dash corridor outside tower protection for base damage checks.
  g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3).hp=0
  g.wave=Infinity;g.bot=()=>{};g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(v,{x:56,y:50,hp:5000,max:5000,shield:0,hero:heroes[1]})
  return {g,u,v}
}
test('Holy Vanguard ticks every two seconds with extra health and slow modifiers',()=>{
  const {g,u}=setup()
  u.hp=1000;u.bonus={health:400}
  g.tick(1.9)
  assert.equal(u.hp,1000)
  g.tick(.1)
  assert.equal(u.hp,1110)
  u.slow=5;g.tick(2)
  assert.equal(u.hp,1330)
})
test('Valiant Charge primes a gap closer and one silence, then rewards follow-up hits',()=>{
  const {g,u,v}=setup()
  assert.ok(g.cast(u,0,{x:1,y:0}))
  assert.equal(u.x,50)
  assert.equal(g.attackTarget(),v)
  g.input.attack=true;g.tick(.2)
  assert.equal(u.x,50)
  g.input.attack=false;g.tick(.16)
  assert.ok(u.x>52&&u.x<54.5)
  g.tick(.04)
  assert.equal(dist(u,v),1.5)
  g.tick(.099)
  assert.equal(v.hp,5000)
  g.tick(.001)
  assert.equal(dist(u,v),1.5)
  assert.equal(v.hp,4675)
  assert.equal(v.silence,g.time+1.25)
  const ally=g.heroes.find(a=>a!==u&&!a.team)
  Object.assign(ally,{x:v.x,y:v.y})
  assert.equal(markedSpeed(g,ally),1.1)
  g.tick(1)
  g.attack(u,v);g.tick(.2)
  assert.equal(v.hp,4675-u.atk-50)
  g.tick(4)
  assert.equal(markedSpeed(g,ally),1)
})
test('directional charge crosses empty ground while a tap only primes the strike',()=>{
  const {g,u,v}=setup()
  v.x=80
  g.cast(u,0)
  assert.equal(u.x,50)
  u.cd[0]=0
  g.cast(u,0,{x:1,y:0})
  assert.equal(u.x,50)
  const [dash]=g.fx.filter(f=>f.arthur==='rush')
  assert.deepEqual(dash.p,{x:50,y:50})
  g.tick(.13)
  assert.ok(u.x>50&&u.x<54)
  assert.deepEqual(dash.end,{x:u.x,y:u.y})
  g.tick(.07)
  assert.equal(u.x,54.05)
  assert.equal(u.chargeDash,null)
  assert.deepEqual(dash.end,{x:u.x,y:u.y})
})
test('both swings and the aimed dash follow the forward excursion of the APK hips',()=>{
  const asset=name=>JSON.parse(readFileSync('web/assets/166'+name+'.json'))
  const {nodes}=asset('')
  for(const action of ['Spell1','Atk1','Atk2']){
    const {g,u,v}=setup()
    if(action==='Spell1'){
      v.x=80
      g.cast(u,0,{x:1,y:0})
    }else{
      u.charge=3
      if(action==='Atk2')Object.assign(u,{attackAt:-1,swing:0,bonus:{speed:100}})
      g.attack(u,v)
    }
    const {wave,end,to}=u.chargeDash
    assert.equal(u.action,action)
    const {tracks,rows}=asset('-'+action.toLowerCase())
    const frames=action==='Spell1'?6:10
    assert.equal(end,action==='Spell1'?.2:.3)
    let col=0
    for(const [node,kind] of tracks){
      if(nodes[node].name==='Bip001'&&kind==='position')break
      col+=kind==='quaternion'?4:3
    }
    const z=rows.slice(0,frames+1).map(row=>row[col+2])
    const min=Math.min(...z),max=Math.max(...z),start=z.indexOf(min)
    for(let n=1;n<=frames;n++){
      g.tick(.2*n/frames-g.time)
      const f=n<start?0:(Math.max(...z.slice(start,n+1))-min)/(max-min)
      assert.ok(Math.abs(u.x-50-f*(to.x-50))<.00001,action+' frame '+n)
      assert.equal(wave.end.x,u.x)
      if(n<frames)assert.equal(v.hp,5000)
    }
    if(action!=='Spell1'){
      assert.equal(v.hp,5000)
      g.tick(.1)
    }
    assert.equal(u.chargeDash,null)
    assert.equal(v.hp,action==='Spell1'?5000:4675)
  }
})

test('a stun, lost vision or new life stops the charge while sidestepping evades the strike',()=>{
  for(const change of ['stun','hidden','death','sidestep']){
    const {g,u,v}=setup()
    u.charge=3
    g.attack(u,v)
    g.tick(.16)
    const x=u.x
    assert.ok(x>50&&x<54.5)
    assert.equal(g.toggleRecall(u),false)
    assert.equal(g.cast(u,1),false)
    assert.equal(g.useCommon(u,{x:1,y:0}),false)
    if(change==='stun')u.stun=1
    if(change==='death')v.life++
    if(change==='hidden')v.hiddenUntil=1
    if(change==='sidestep')v.y+=6
    g.tick(.14)
    assert.equal(u.x,change==='sidestep'?54.5:x)
    assert.equal(u.chargeDash,null)
    assert.equal(g.shots.length,0)
    assert.equal(v.hp,5000)
    assert.ok(!v.silence&&!v.holyMark)
  }
})

test('an attack tapped near the end of an aimed dash carries into a single strike',()=>{
  const {g,u,v}=setup()
  u.y=v.y=49
  u.x=50.75
  v.x=58.25
  g.cast(u,0,{x:1,y:0})
  g.tick(.12)
  g.input.attack=g.input.attackPressed=true
  g.tick(.02)
  assert.equal(g.input.bufferedAttack.target,v)
  g.input.attack=false
  g.tick(u.busy-g.time)
  assert.equal(u.x,54.8)
  assert.ok(u.chargeDash.shot.valiant)
  g.tick(.3)
  // The normal stop at 56.75 is inside the river wall.
  assert.equal(u.x,v.x)
  assert.equal(v.hp,4675)
  g.tick(1)
  assert.equal(v.hp,4675)
})

test('the shields hit at activation and every 900 ms on an uninterrupted target',()=>{
  const {g,u,v}=setup()
  u.x=54
  g.cast(u,1)
  const damage=145+.8*u.atk
  assert.equal(v.taken,damage)
  for(let n=1;n<=5;n++){
    g.tick(.899)
    assert.equal(v.taken,n*damage)
    g.tick(.001)
    assert.equal(v.taken,(n+1)*damage)
  }
  g.tick(.5)
  assert.equal(v.taken,6*damage)
  assert.equal(v.hp,5000-v.taken+v.hero.regen)
})
test('Excalibur needs a visible hero, locks by aim and leaves its seal behind',()=>{
  const {g,u,v}=setup()
  v.x=70
  const m=g.add(1,'minion',{x:45,y:50},2000,0,1)
  assert.equal(g.cast(u,2),false)
  assert.equal(u.cd[2],0)
  v.x=52
  const other=g.heroes[6]
  Object.assign(other,{x:44,y:50,hp:5000,max:5000,shield:0,hero:heroes[1]})
  assert.ok(g.cast(u,2,{x:-1,y:0}))
  assert.equal(u.x,50)
  g.tick(.15)
  assert.equal(u.x,50)
  g.tick(.1)
  assert.equal(u.x,47.5)
  assert.equal(g.cast(u,1),false)
  assert.equal(g.useCommon(u,{x:-1,y:0}),false)
  g.tick(.099)
  assert.equal(other.hp,5000)
  assert.ok(!g.fx.some(f=>f.arthur==='seal'))
  g.tick(.001)
  assert.equal(other.hp,4200-85)
  assert.equal(v.hp,5000)
  assert.equal(m.stun,g.time+.5)
  assert.equal(other.launchedUntil,m.stun)
  assert.ok(dist(u,other)<1.3)
  Object.assign(u,{x:56,y:55}) // Leave the seal without entering the enemy jungle.
  const seal=g.fx.find(f=>f.arthur==='seal')
  assert.deepEqual(seal.p,{x:44,y:50})
  assert.equal(seal.duration,5)
  for(let i=0;i<5;i++)g.tick(1)
  assert.ok(!g.fx.includes(seal))
  assert.equal(other.taken,800+5*85)
  assert.equal(other.hp,4200-5*85+other.hero.regen)
  assert.equal(m.hp,2000-5*85)
})
test('Excalibur tracks its chosen hero through movement until the sword lands',()=>{
  const {g,u,v}=setup()
  assert.ok(g.cast(u,2))
  g.tick(.2)
  v.y+=2
  g.input.move={x:-1,y:0}
  g.tick(.1)
  assert.ok(u.x>53&&u.y>50)
  g.input.move={x:0,y:0}
  g.tick(2/30)
  assert.equal(v.hp,4200-85)
  assert.ok(Math.abs(dist(u,v)-1)<1e-6)
  assert.deepEqual(g.fx.find(f=>f.arthur==='seal').p,{x:56,y:52})
})
test('Excalibur never follows a concealed or replaced target and cannot finish after interruption',()=>{
  for(const reason of ['hidden','new life','stun','death']){
    const {g,u,v}=setup()
    g.cast(u,2)
    g.tick(.15)
    if(reason==='hidden')v.hiddenUntil=5
    if(reason==='new life')v.life++
    if(reason==='stun')u.stun=2
    if(reason==='death')g.hurt(v,u,10000)
    v.y+=4
    g.tick(.25)
    assert.ok(!u.excalibur)
    const seal=g.fx.find(f=>f.arthur==='seal')
    if(reason==='hidden'||reason==='new life')assert.deepEqual(seal.p,{x:56,y:50})
    else assert.ok(!seal)
    assert.equal(v.hp,v.max)
  }
})
test('Excalibur cannot lock onto a hidden hero until revealed',()=>{
  const {g,u,v}=setup()
  v.hiddenUntil=10
  assert.equal(g.cast(u,2),false)
  assert.equal(u.cd[2],0)
  v.revealed=2
  assert.ok(g.cast(u,2))
})
test('shields move with Arthur and stop hitting after he dies',()=>{
  const {g,u,v}=setup()
  g.cast(u,1)
  g.tick(.01)
  assert.equal(v.hp,5000)
  u.x=54
  g.tick(1)
  const after=v.hp
  assert.ok(after<5000)
  u.x=50
  g.tick(1)
  assert.equal(v.hp,after)
  u.x=54
  v.level=15 // Keep the fixed 5000 HP target from leveling on the kill.
  g.hurt(v,u,10000)
  g.tick(1)
  assert.equal(v.max-v.hp,5000-after)
})

test('Holy Vanguard recognizes item and hero slows once, even when a buff offsets the speed loss',()=>{
  for(const [timer,rate] of [
    ['cinderSlow','cinderRate'],['dianSlow','dianRate'],['brandSlow','brandPenalty'],
    ['hammerSlow','hammerRate'],['mechSlow','mechRate'],['daggerSlow',null],
    ['scarSlow','scarRate'],['maimSlow','maimRate'],['impactSlow','impactRate'],['freezeSlow','freezeRate']
  ]){
    const {g,u}=setup()
    Object.assign(u,{hp:1000,[timer]:2.1,valiantUntil:3})
    if(rate)u[rate]=.2
    g.tick(2)
    assert.equal(u.hp,1200,timer)
    assert.ok(g.walkSpeed(u)>u.speed,timer)
    assert.ok(g.walkSpeed(u)<u.speed*1.3,timer)
    g.tick(2)
    assert.equal(u.hp,1300,timer)
  }
})

test('overlapping control grants one extra heal and Purify clears the bonus before a tick',()=>{
  const {g,u}=setup()
  Object.assign(u,{hp:1000,common:'cleanse',stun:6,cinderSlow:8,cinderRate:.4,brandSlow:5,brandPenalty:.3})
  g.tick(2)
  assert.equal(u.hp,1200)
  assert.ok(g.useCommon(u))
  assert.equal(g.walkSpeed(u),u.speed)
  g.tick(2)
  assert.equal(u.hp,1300)
})

test('a rapid revival clears movement penalties before Holy Vanguard can sample a new life',()=>{
  const {g,u,v}=setup()
  Object.assign(u,{slow:4,chill:4,chillStacks:2})
  g.hurt(v,u,1e6,false,true)
  g.respawn(u)
  Object.assign(u,{x:50,y:50,hp:1000})
  g.tick(2)
  assert.equal(u.hp,1100)
  assert.equal(u.slow,0)
  assert.equal(u.chill,0)
})

test('Whirling Strike samples the moving circle with a separate timer per enemy',()=>{
  const {g,u,v}=setup()
  v.x=53.5
  const other=g.heroes[6]
  Object.assign(other,{x:53.501,y:50,hp:5000,max:5000,shield:0,hero:heroes[1]})
  const damage=145+.8*u.atk
  g.cast(u,1)
  assert.equal(v.taken,damage)
  assert.equal(other.hp,5000)
  g.tick(.15)
  u.x+=.1
  g.tick(.049)
  assert.equal(other.hp,5000)
  g.tick(.001)
  assert.equal(other.taken,damage)
  u.x=49
  g.tick(.3)
  u.x=50.1
  g.tick(.399)
  assert.equal(v.taken,damage)
  g.tick(.001)
  assert.equal(v.taken,damage*2)
  assert.equal(other.taken,damage)
  g.tick(.2)
  assert.equal(other.taken,damage*2)
  g.hurt(v,u,1e6,false,true)
  g.respawn(u)
  Object.assign(u,{x:50.1,y:50})
  g.tick(1)
  assert.equal(other.taken,damage*2)
})

test('Excalibur launches early entrants once and caps each burn at five hits',()=>{
  const {g,u,v}=setup()
  const [early,late]=g.heroes.slice(6,8)
  for(const e of [early,late])Object.assign(e,{x:60,y:50,hp:5000,max:5000,shield:0,hero:heroes[1]})
  g.time=601.017
  g.cast(u,2)
  g.tick(.35)
  assert.equal(v.taken,800+85)
  assert.equal(early.hp,5000)
  g.tick(.35)
  early.x=59.5
  g.tick(.05)
  assert.equal(early.taken,85)
  assert.ok(Math.abs(early.launchedUntil-g.time-.5)<1e-8)
  const until=early.launchedUntil
  late.x=59.5
  g.tick(.1)
  assert.equal(late.taken,85)
  assert.ok(!late.launchedUntil)
  g.tick(.799)
  assert.equal(early.taken,85)
  g.tick(.001)
  assert.equal(early.taken,170)
  assert.equal(early.launchedUntil,until)
  assert.equal(late.taken,85)
  g.tick(4)
  assert.equal(v.taken,800+5*85)
  for(const e of [early,late])assert.equal(e.taken,5*85)
})

test('point-blank Valiant Charge keeps its own hit and recovery at high attack speed',()=>{
  const {g,u,v}=setup()
  Object.assign(u,{charge:3,bonus:{speed:150}})
  v.x=51
  g.attack(u,v)
  assert.ok(!u.chargeDash)
  assert.equal(u.busy,.5)
  g.tick(.299)
  assert.equal(v.hp,5000)
  g.tick(.001)
  assert.equal(v.taken,325)
})

test('shields and charge chain without delaying the attack or cancelling existing recovery',()=>{
  for(const slots of [[1],[0],[0,1],[1,0]]){
    const {g,u,v}=setup()
    v.x=52
    for(const slot of slots)assert.ok(g.cast(u,slot))
    const delay=slots.includes(0)?.1:.03
    assert.equal(u.busy,delay)
    g.input.attack=true
    g.tick(delay-.001)
    assert.ok(!u.swingMotion)
    g.tick(.001)
    assert.equal(u.attackAt,delay)
    assert.equal(!!u.swingMotion.valiant,slots.includes(0))
    assert.equal(u.whirlUntil===5,slots.includes(1))
  }
  const {g,u}=setup()
  g.cast(u,2)
  g.tick(.35)
  assert.ok(g.cast(u,1))
  assert.ok(g.cast(u,0))
  assert.equal(u.busy,.95)
})

test('Protective Shroud also blocks the launch beside the main Might of Excalibur target',()=>{
  const {g,u,v}=setup(),m=g.heroes[6]
  Object.assign(m,{x:57,y:50,hero:heroes.find(h=>h.id===167),shroud:99,shield:0})
  assert.ok(g.cast(u,2,{x:1,y:0,distance:6}))
  for(let i=0;i<30&&m.shroud;i++)g.tick(1/30)
  assert.equal(m.shroud,0)
  assert.ok(!(m.stun>g.time)&&!(m.launchedUntil>g.time))
  assert.ok(v.stun>g.time)
})
