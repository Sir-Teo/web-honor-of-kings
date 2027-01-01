import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {shape} from '../web/aim.js'
import {judgmentPreview} from '../web/devara.js'
import {open} from '../web/nav.js'

function duel(id){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{}
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:54,y:50})
  return {g,p,e}
}

test('Garuda arrows pierce nearby targets and the full volley is exactly 90 shots',()=>{
  const {g,p,e}=duel(110)
  const m=g.add(1,'minion',{x:57,y:50},2000,0,0)
  g.attack(p,e)
  assert.equal(e.hp,e.max)
  g.tick(.38)
  assert.equal(m.hp,2000-287)
  assert.equal(e.hp,e.max-287)
  assert.ok(g.cast(p,2))
  const volley=p.volley
  assert.equal(g.canRecast(p,2),false)
  g.tick(.5)
  assert.equal(volley.left,90)
  g.tick(.5)
  assert.equal(volley.left,86)
  assert.ok(g.cast(p,1))
  assert.ok(g.canRecast(p,2))
  g.tick(4.6)
  assert.equal(volley.left,0)
  assert.equal(p.volley,null)
  assert.equal(g.cast(p,2),false)
})

test('Garuda disperses remaining arrows without paying twice or restarting cooldown',()=>{
  const {g,p,e}=duel(110)
  p.mana=100
  g.cast(p,2)
  g.tick(1)
  const volley=p.volley
  const left=volley.left,mana=p.mana
  const before=new Set(g.feathers)
  assert.ok(g.cast(p,2))
  assert.ok(g.feathers.every(f=>before.has(f)))
  assert.equal(p.mana,mana)
  assert.equal(p.cd[2],35)
  g.tick(.499)
  assert.ok(!e.dread&&!g.feathers.some(f=>f.scatter))
  g.tick(.001)
  assert.equal(g.feathers.filter(f=>f.scatter).length,Math.ceil(left/3))
  assert.equal(e.dread,g.time+2)
  g.tick(.5)
  assert.equal(g.feathers.length,0)
})

test('Dread stops forced movement with the stun and returns equipment attack on the two-second boundary',()=>{
  const {g,p,e}=duel(110)
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  g.defend=()=>{}
  g.settings.autoAttack=false
  Object.assign(e,{x:52,gold:1000,nextShop:100})
  const base=e.atk
  assert.ok(purchase(e,1))
  const equipped=e.atk
  assert.ok(equipped>base)
  // Impact on tick 50 puts both deadlines just above the tick in floating point.
  g.time=5/30
  assert.ok(g.cast(p,2,{x:-1,y:0}))
  step(30)
  assert.ok(g.cast(p,2))
  step(15)
  assert.equal(g.time,50/30)
  assert.equal(e.atk,base)
  assert.equal(e.stun,65/30)
  step(14)
  const x=e.x
  assert.ok(x>52)
  step(1)
  assert.equal(g.time,e.stun)
  assert.equal(e.x,x)
  assert.equal(e.fearUntil,e.stun)
  step(44)
  assert.equal(e.atk,base)
  step(1)
  assert.equal(g.time,110/30)
  assert.equal(e.atk,equipped)
  assert.equal(e.dread,0)
})

test('Devara earns an extra basic cast and keeps the original cooldown',()=>{
  const {g,p,e}=duel(537)
  e.x=52
  for(let i=0;i<6;i++){g.attack(p,e);g.tick(p.next-g.time)}
  assert.equal(p.resolve,6)
  g.cast(p,0,{x:1,y:0})
  const ready=p.cd[0]
  assert.ok(!g.canRecast(p,0))
  g.tick(.4)
  assert.ok(g.canRecast(p,0))
  assert.ok(g.cast(p,0,{x:-1,y:0}))
  assert.equal(p.cd[0],ready)
  assert.equal(p.resolve,0)
  assert.equal(g.cast(p,0),false)
  assert.equal(p.shield,360)
})

test('Millennium Echo lands safely, chains ranged attacks and ends after eight seconds',()=>{
  const {g,p,e}=duel(537)
  g.cast(p,2)
  g.tick(1.51)
  assert.ok(p.legacyUntil>g.time&&open(p.x,p.y))
  const echo=g.fx.filter(f=>f.echo)
  assert.equal(echo.length,1)
  assert.equal(echo[0].r,7)
  assert.deepEqual(echo[0].p,{x:p.x,y:p.y})
  assert.ok(p.shield>0&&e.hp<e.max)
  const m=g.add(1,'minion',{x:56,y:50},2000,0,0)
  g.tick(.3)
  g.attack(p,e)
  g.tick(.42)
  assert.equal(m.hp,2000-p.atk*.5)
  g.tick(8.01)
  assert.ok(p.legacyUntil<=g.time)
  g.attack(p,e)
  g.tick(.42)
  assert.equal(m.hp,2000-p.atk*.5)
})

test('each extra form and attack is bound to the corresponding APK skeleton',()=>{
  const asset=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  for(const id of ['537','legacy','110']){
    const {parts,nodes}=asset(id)
    for(const part of parts)assert.ok(part.bones.every(key=>nodes[key]))
    const clips=id==='110'?['spell3_2','spell3_3','spell3_4']:[...Array.from({length:8},(_,i)=>'atk'+(i+1)),'idle','run','spell1','spell2','spell3']
    for(const clip of clips){
      const {tracks,rows}=asset(id+'-'+clip)
      assert.ok(tracks.length>0&&tracks.every(([key])=>nodes[key]))
      assert.ok(rows.length>1&&rows.every(r=>r.every(Number.isFinite)))
    }
  }
})

test('Thunderblaze hits each unit once during travel and keeps its full shield',()=>{
  const {g,p,e}=duel(537)
  p.y=e.y=49;e.x=56.3
  p.ranks[0]=6;p.magic=100;p.bonus={health:1000}
  const hits=[]
  g.hurt=(_,target,power,magic)=>hits.push([target.x,power,magic])
  g.cast(p,0,{x:1,y:0})
  assert.equal(p.shield,775)
  assert.equal(p.x,50)
  g.tick(.12)
  assert.equal(p.x,52.4)
  assert.equal(hits.length,0)
  g.tick(.06);g.tick(.08)
  assert.equal(p.x,53.52)
  assert.deepEqual(hits,[[e.x,530,true]])
  assert.equal(p.lightningDash,null)
})

test('Judgment aims down the cast line and skips unseen interceptors until release',()=>{
  const {g,p,e}=duel(537)
  e.y=51.5
  const behind=g.add(1,'minion',{x:56,y:49},2000,0,0)
  g.add(1,'minion',{x:51,y:52.01},2000,0,0)
  g.add(1,'tower',{x:51,y:50},2000,0,0)
  Object.assign(g.input,{preview:{x:2,y:0},shape:shape(p.hero,1)})
  const hidden=new Set()
  const preview=()=>judgmentPreview(g,hidden)
  const entry=4-Math.sqrt(4-1.5**2)
  const distance=entry+(.3-(entry-.5)/16)*2.5
  assert.deepEqual(preview(),{target:e,distance,center:{x:50+distance,y:50},radius:2,
    origin:p,blast:.3,at:.3,victims:[e],trails:[]})
  hidden.add(e)
  assert.equal(preview().target,behind)
  hidden.add(behind)
  assert.deepEqual(preview(),{target:undefined,distance:6.9,center:{x:56.9,y:50},radius:2,
    origin:p,blast:.5,at:.5,victims:[],trails:[]})
  assert.equal(g.judgments.length,0)
  for(const key of ['cancel','castError']){
    g.input[key]=true
    assert.equal(preview(),undefined)
    g.input[key]=false
  }
  g.input.shape=shape(p.hero,0)
  assert.equal(preview(),undefined)
  e.hiddenUntil=3
  assert.ok(g.concealed(e,p.team))
  assert.ok(g.cast(p,1,{x:1,y:0}))
  g.tick(.25)
  assert.equal(g.judgments[0].detonate,.3)
  assert.deepEqual(g.judgments[0].center,{x:50+distance,y:50})
})

test('Divine Judgment slows on contact and only pushes enemies still inside the explosion',()=>{
  const {g,p,e}=duel(537)
  const far=g.add(1,'minion',{x:54.3,y:50},2000,0,0)
  const near=g.add(1,'minion',{x:51,y:54},2000,0,0)
  g.cast(p,1,{x:1,y:0})
  g.tick(.2)
  const [orb]=g.judgments
  assert.equal(orb.detonate,.3)
  const start=orb.x
  g.tick(.08)
  assert.ok(Math.abs(orb.x-start-.08*2.5)<1e-8)
  assert.ok(Math.abs(orb.center.x-(50.5+16*.104+2.5*(.3-.104)))<1e-8)
  assert.equal(far.hp,2000)
  e.y=57;near.y=50
  g.tick(.36)
  assert.equal(e.hp,e.max)
  assert.equal(far.hp,1760)
  assert.equal(near.hp,1760)
  assert.ok(near.x-51>far.x-54.3)
  assert.equal(g.judgments.length,0)
})

test('Millennium Echo prioritizes heroes, allows steering and locks basic skills during flight',()=>{
  const {g,p,e}=duel(537)
  const minion=g.add(1,'minion',{x:51,y:50},2000,0,0)
  const hits=[]
  g.hurt=(_,target,power)=>hits.push([target===e,power])
  g.cast(p,2)
  assert.equal(g.cast(p,1),false)
  const speed=p.speed
  g.input.move={x:1,y:0}
  g.tick(.4)
  assert.ok(Math.abs(p.x-50-.4*speed*1.3)<.001)
  g.input.move={x:0,y:0}
  g.tick(1.11)
  assert.equal(p.resolve,5)
  assert.deepEqual(hits.slice(0,5),Array(5).fill([true,100]))
  assert.equal(p.shield,800)
  assert.ok(open(p.x,p.y)&&p.legacyUntil>g.time)
  assert.ok(hits.some(([hero,n])=>!hero&&n===200))
  assert.equal(minion.hp,2000)
})

test('Ranged enhanced attacks heal once without lifesteal and expire their range boost',()=>{
  const {g,p,e}=duel(537)
  e.x=56
  const m=g.add(1,'minion',{x:55,y:50},2000,0,0)
  Object.assign(p,{legacyUntil:9,thunderHit:5,hp:1000,drain:1,vamp:1,magic:100,bonus:{health:1000}})
  g.tick(.01)
  assert.equal(p.range,8)
  g.attack(p,e)
  assert.equal(p.hp,1000)
  g.tick(.45)
  assert.equal(p.range,6)
  assert.equal(p.hp,1087)
  assert.equal(p.resolve,2)
  assert.equal(m.hp,2000-(64+100*.2625)-p.atk*.75-p.atk*.5)
})

test('Divine Judgment detonates at range and is cancelled if the caster dies first',()=>{
  for(const killed of [false,true]){
    const {g,p,e}=duel(537)
    e.y=60
    g.cast(p,1,{x:1,y:0})
    g.tick(.4)
    assert.equal(g.judgments[0].x,56.9)
    e.x=56.9;e.y=50
    if(killed)g.hurt(e,p,9000)
    g.tick(.4)
    assert.equal(g.judgments.length,0)
    // The kill can grant a level and increase the target’s maximum health.
    assert.equal(e.max-e.hp,killed?0:240)
  }
})

test('both forms share combo progress across ranges and reset after enhancement or timeout',()=>{
  for(const legacy of [false,true]){
    const {g,p,e}=duel(537)
    p.legacyUntil=legacy?30:0
    e.max=e.hp=30000
    for(const [range,clip,wait=1] of [[2,1],[5,6],[2,3],[5,5],[4,4],[2,1],[5,8],[5,5,5],[2,1]]){
      e.x=p.x+range
      if(clip===4||clip===8)p.thunderHit=g.time+2
      g.attack(p,e)
      assert.equal(p.action,'Atk'+clip)
      g.tick(.6)
      g.time+=wait-.6
    }
  }
})

import {purchase,refreshGear} from '../web/equipment.js'
import {burst,burstAngle} from '../web/aim.js'
import {wingSpeed} from '../web/garuda.js'

test('Feathers can miss and only the front target absorbs a barrage',()=>{
  const {g,p,e}=duel(110)
  g.attack(p,e)
  e.y+=3
  // Keep both targets out until the preceding basic has fully passed.
  // The rear soldier would otherwise spawn inside its trailing edge.
  g.tick(.6)
  assert.equal(g.feathers.length,0)
  assert.equal(e.hp,e.max)
  e.y=50
  const rear=g.add(1,'minion',{x:57,y:50},2000,0,0)
  assert.ok(g.cast(p,2))
  g.tick(1.12)
  assert.ok(e.hp<e.max)
  assert.equal(rear.hp,rear.max)
})

test('Arrows of Gold pulses five times and wing speed decays to its passive value',()=>{
  const {g,p,e}=duel(110)
  assert.ok(g.cast(p,0))
  g.tick(.29)
  assert.equal(e.hp,e.max)
  assert.ok(!g.fx.some(f=>f.kind==='formation'))
  g.tick(.01)
  const field=g.fx.find(f=>f.kind==='formation')
  assert.equal(field.r,3)
  assert.equal(field.start,.3)
  g.tick(.49)
  assert.equal(e.hp,e.max)
  g.tick(.01)
  assert.equal(e.featherRate,.15)
  assert.equal(e.max-e.hp,150)
  g.tick(2.51)
  assert.equal(e.max-e.hp,750)
  assert.ok(e.featherSlow>g.time)
  assert.ok(g.cast(p,1))
  assert.equal(p.shield,300)
  assert.equal(wingSpeed(p,g.time),115)
  g.tick(1.5)
  assert.equal(wingSpeed(p,g.time),65)
  g.tick(1.5)
  assert.equal(wingSpeed(p,g.time),15)
})

for(const cleanse of [true,false])test('Dread respects Arcana and purchases until '+(cleanse?'Purify':'expiry'),()=>{
  const {g,p,e}=duel(110)
  e.arcanaStats={attack:12};e.gold=1000
  refreshGear(e)
  const base=e.atk
  assert.ok(purchase(e,1))
  assert.equal(e.atk,base+20)
  g.cast(p,2,{x:-1,y:0})
  g.tick(1)
  assert.ok(g.cast(p,2))
  g.tick(.5)
  assert.equal(e.atk,base)
  assert.ok(purchase(e,1))
  assert.equal(e.bonus.attack,12)
  g.tick(.1)
  assert.ok(e.x>54)
  if(cleanse){
    e.common='cleanse'
    assert.ok(g.useCommon(e))
  }else g.tick(2)
  assert.equal(e.atk,base+40)
  assert.equal(e.dread,0)
})

test('Burst uses the preview directions, remaining ammo and Dread radius',()=>{
  const {g,p,e}=duel(110)
  e.x=p.x+burst.dread
  const outside=g.add(1,'minion',{x:e.x+.01,y:50},4000,0,0)
  g.cast(p,2,{x:0,y:-1})
  g.tick(1)
  const count=p.volley.left
  assert.ok(g.cast(p,2,{x:1,y:0}))
  const released=[]
  for(const delay of [.5,.066,.066]){
    g.tick(delay)
    for(const f of g.feathers)if(f.scatter&&Math.abs(f.release-g.time)<1e-8)released.push({...f})
  }
  assert.equal(burst.reach,11.4)
  assert.equal(new Set(released.map(f=>Math.atan2(f.v.y,f.v.x))).size,12)
  assert.equal(released.length,count)
  for(const [i,shot] of released.entries()){
    assert.equal(shot.left,10)
    const a=burstAngle(i,count)
    assert.deepEqual(shot.v,{x:Math.cos(a),y:Math.sin(a)})
  }
  assert.ok(e.fearUntil>g.time)
  assert.equal(outside.fearUntil,undefined)
})

import {attackFraction} from '../web/attack-motion.js'

test('all sixteen Devara clips reach the sampled hand at release and damage once at contact',()=>{
  for(const legacy of [false,true]){
    const {g,p}=duel(537)
    const e=g.add(1,'minion',{x:52,y:50},30000,0,0)
    p.legacyUntil=legacy?30:0
    for(let index=0;index<8;index++){
      const melee=index<4,step=index%4,enhanced=step===3
      e.x=melee?52:55
      p.thunderStep=step;p.thunderUntil=g.time+2
      p.thunderHit=enhanced?g.time+5:0
      const before=e.hp
      g.attack(p,e)
      const pending=p.thunderWindup
      const id=legacy?'legacy':'537'
      const {rows}=JSON.parse(readFileSync('web/assets/'+id+'-atk'+(index+1)+'.json'))
      assert.equal(rows.length-2,pending.hand[1])
      assert.ok(Math.abs(p.busy-g.time-[.4,.4,.35,.5][step]*p.interval)<1e-8)
      assert.ok(Math.abs(p.next-g.time-p.interval*(melee?(step?.925:.85):1))<1e-8)
      assert.ok(Math.abs(pending.at-g.time-(melee||enhanced?.2:.25)*p.interval)<1e-8)
      assert.ok(Math.abs(attackFraction(p,pending.at)*(rows.length-2)-pending.hand[0])<1e-6)
      g.tick(pending.at-g.time-.001)
      assert.equal(e.hp,before)
      g.tick(.002)
      assert.equal(p.thunderWindup,null)
      if(!melee&&(!legacy||enhanced)){
        assert.equal(e.hp,before)
        g.tick(5/25-.002)
        assert.equal(e.hp,before)
        g.tick(.002)
      }
      const after=e.hp
      assert.ok(after<before)
      g.tick(.02)
      assert.equal(e.hp,after)
      g.time=p.next+.05
    }
  }
})

test('escaping the fist or interrupting Devara denies Resolve and preserves the enhancement',()=>{
  for(const interrupt of [(p,e)=>e.x+=6,p=>p.stun=1,(p,e)=>e.life++]){
    const {g,p,e}=duel(537)
    Object.assign(p,{hp:1000,thunderHit:3})
    e.x=52
    g.attack(p,e)
    interrupt(p,e)
    g.tick(.2)
    assert.equal(e.hp,e.max)
    assert.equal(p.hp,1000)
    assert.equal(p.resolve||0,0)
    assert.equal(p.thunderHit,3)
    assert.equal(p.thunderWindup,null)
  }
})

test('Garuda releases from the moving rig, pierces point blank and keeps the 11.5-unit leading edge',()=>{
  const {g,p,e}=duel(110)
  e.x=50.8
  const edge=g.add(1,'minion',{x:62,y:50},5000,0,0)
  const far=g.add(1,'minion',{x:62.01,y:50},5000,0,0)
  for(let n=1;n<=3;n++){
    g.attack(p,e)
    const f=g.feathers[0],before=e.hp
    assert.equal(f.side,[-.35,.5,.075][n-1])
    assert.equal(f.width,n===2?1.1:1)
    const {rows}=JSON.parse(readFileSync('web/assets/110-atk'+n+'.json'))
    assert.equal(rows.length-2,f.hand[1])
    g.tick(f.release-g.time-.001)
    assert.equal(e.hp,before)
    p.x=50.5
    g.tick(.002)
    assert.ok(f.x>51&&e.hp<before)
    assert.ok(g.fx.some(a=>a.kind==='featherRelease'&&a.p.x>51))
    g.tick(.4)
    assert.equal(edge.hp,5000-287*n)
    assert.equal(far.hp,far.max)
    assert.equal(g.feathers.length,0)
    g.time=p.next;p.x=50
  }
})

test('the visible feather starts at its ring and reaches the centerline at the end of the sweep',()=>{
  const {g,p,e}=duel(110)
  for(let i=0;i<3;i++){
    g.attack(p,e)
    const dart=g.feathers[0]
    g.tick(dart.release-g.time)
    const ring=g.fx.find(a=>a.kind==='featherRelease')
    const {flight}=dart
    assert.ok(Math.hypot(flight.x-ring.p.x,flight.y-ring.p.y,flight.height-ring.height)<1e-8)
    const left=dart.left
    g.tick(left/50)
    assert.ok(Math.abs(flight.height-(ring.height+1.2)/2)<1e-8)
    g.tick(left/50)
    assert.ok(Math.hypot(flight.x-dart.x,flight.y-dart.y,flight.height-1.2)<1e-8)
    assert.equal(g.feathers.length,0)
    g.time=p.next
  }
})

test('only an unreleased basic feather is stopped by stun or death',()=>{
  for(const release of [true,false])for(const die of [true,false]){
    const {g,p,e}=duel(110)
    g.attack(p,e)
    if(release)g.tick(g.feathers[0].release)
    if(die)g.hurt(e,p,1e6)
    else p.stun=1
    g.tick(.6)
    assert.equal(e.hp<e.max,release)
    assert.equal(g.feathers.length,0)
  }
})

test('Wings of Judgment uses two APK meshes and a stationary Dread ring only on recast',()=>{
  const parts=JSON.parse(readFileSync('web/assets/feathers.json'))
  const refs=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const key of ['pinwheel','scatter']){
    const {position,uv,index}=parts[key],n=position.length/3
    assert.equal(uv.length,2*n)
    assert.ok(index.length&&index.length%3===0&&index.every(i=>Number.isInteger(i)&&i>=0&&i<n))
    for(const role of ['prefab','Mesh','Material','Texture2D']){
      assert.match(refs['garuda/'+key+'/'+role].sha256,/^[a-f0-9]{64}$/)
    }
    assert.match(refs['garuda-'+key+'.png'].sha256,/^[a-f0-9]{64}$/)
  }
  const {g,p}=duel(110)
  g.cast(p,2)
  g.tick(1)
  assert.ok(!g.fx.some(f=>f.scatter))
  assert.ok(g.cast(p,2))
  g.tick(.5)
  const ring=g.fx.find(f=>f.scatter)
  assert.equal(ring.r,5)
  const x=p.x
  p.x+=2
  assert.equal(ring.p.x,x)
  g.tick(.61)
  assert.ok(!g.fx.includes(ring))
})


test('Divine Judgment retains three scale channels, a ring and independent impact lifetimes',async()=>{
  const {particleFrame}=await import('../web/particle-frame.js')
  const read=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  const {travel,ring,burst}=read('echo').judgment,refs=read('sources')
  assert.equal(travel.rate,30)
  assert.equal(travel.frames.length,22)
  assert.ok(travel.frames.every(row=>row.length===3&&row.every(Number.isFinite)))
  assert.ok(travel.frames.some(([x,y])=>x!==y))
  assert.equal(ring.position.length,66*3)
  assert.equal(ring.uv.length,66*2)
  assert.ok(ring.index.length&&ring.index.every(i=>Number.isInteger(i)&&i>=0&&i<66))
  assert.equal(refs['judgment-orb.png'].match,'visual')
  assert.equal(refs['judgment-glow.png'].match,'substitute')
  for(const name of ['flight','impact','flightLow','impactLow','controller','clip','ring','orb/material','orb/texture','glow/material','glow/texture'])
    assert.match(refs['judgment/'+name].sha256,/^[a-f0-9]{64}$/)
  assert.equal(particleFrame(burst.orb,.1).alpha,1)
  assert.ok(particleFrame(burst.orb,.1).width>5)
  assert.equal(particleFrame(burst.orb,.5),undefined)
  assert.ok(particleFrame(burst.glow,.5).alpha>0)
  assert.equal(particleFrame(burst.glow,.7),undefined)
})

test('Millennium Echo lightning uses the landing transform and two separate UV regions',async()=>{
  const {landing}=await import('../web/echo-effects.js')
  const data=JSON.parse(readFileSync('web/assets/echo.json')).lightning
  const refs=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(refs['echo-bolt.png'].slot,'_MainTex2')
  assert.equal(refs['echo-bolt.png'].match,'visual')
  const png=readFileSync('web/assets/echo-bolt.png')
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[256,256])
  const y=data.position.filter((_,i)=>i%3===1)
  assert.ok(Math.min(...y)>.5&&Math.min(...y)<.6&&Math.max(...y)>8.6)
  assert.equal(data.rgba.length,y.length*4)
  const alpha=data.rgba.filter((_,i)=>i%4===3)
  assert.ok(alpha.includes(0)&&alpha.includes(1)&&alpha.some(a=>a>0&&a<1))
  const u=data.uv.filter((_,i)=>i%2===0)
  assert.ok(u.slice(0,4).every(x=>x>.5)&&u.slice(4).every(x=>x<=.501))
  const calls=[]
  landing((...args)=>calls.push(args),.25)
  assert.deepEqual(calls.find(row=>row[0]==='lightning').slice(1,5),[0,0,0,1])
})

test('Millennium Echo has seven drawable meshes and a tracked weapon texture',()=>{
  const read=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  const models=read('echo'),refs=read('sources')
  assert.match(refs['echo-weapon.png'].sha256,/^[a-f0-9]{64}$/)
  for(const name of ['weapon','rise','aura','rim','lightning','cracks','spread']){
    const {position,uv,index}=models[name],count=position.length/3
    assert.equal(uv.length,count*2)
    assert.ok(index.length>0&&index.length%3===0&&index.every(i=>Number.isInteger(i)&&i>=0&&i<count))
    for(const type of ['prefab','Material','Mesh','Texture2D']){
      assert.match(refs['echo/'+name+'/'+type].sha256,/^[a-f0-9]{64}$/)
    }
  }
})

test('Thunderblaze retains both APK afterimage poses without the unbound weapon islands',()=>{
  const read=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  const data=read('thunderblaze'),refs=read('sources')
  assert.ok(data.color.length===3&&data.color.every(c=>c>0&&c<=1))
  for(const [key,mesh,count] of [['trace','02648560105065ec',4430],['legacyTrace','02c11b8ed07c3506',4559]]){
    const {position,index}=data[key]
    assert.ok(position.every(Number.isFinite))
    assert.equal(index.length,3*count)
    assert.ok(index.every(i=>Number.isInteger(i)&&i>=0&&3*i<position.length))
    for(const source of [key,mesh,'f8cc9574eaaa08e6'])assert.match(refs['dash/'+source].sha256,/^[a-f0-9]{64}$/)
  }
})

test('Thunderblaze trails stay fixed on the traveled path and fade after the dash',async()=>{
  const {dashTraces}=await import('../web/echo-effects.js')
  function sample(age,length,legacy=false){
    const poses=[]
    dashTraces((key,x,y,z,size,opacity)=>poses.push({key,x,z,opacity}),age,legacy,Math.PI/2,length)
    return poses
  }
  assert.deepEqual(sample(0,6),[])
  assert.deepEqual(sample(.18,0),[])
  assert.equal(sample(.22,2).length,1)
  const full=sample(.24,6,true)
  assert.equal(full.length,3)
  assert.ok(full.every(p=>p.key==='legacyTrace'&&Math.abs(p.z)<1e-6&&p.opacity>0&&p.opacity<1))
  assert.equal(full[0].x,sample(.1,6)[0].x)
  assert.ok(full[0].opacity<full[1].opacity)
  assert.deepEqual(sample(.46,6),[])
})

function lone(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:53,y:50,hp:50000,max:50000})
  return {g,u,e,run:s=>{for(let i=0;i<Math.round(s*30);i++)g.tick(1/30)}}
}
test('Thunderblaze never lowers the shield left by Millennium Echo',()=>{
  const {g,u,run}=lone(537)
  g.cast(u,2,{x:1,y:0,distance:3});run(1.8)
  const {shield,shieldUntil}=u
  assert.ok(shield>400)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  assert.ok(u.shield>=shield&&u.shieldUntil>=shieldUntil)
})
test('Garuda cannot recall behind the barrage and Burst ends a recall',()=>{
  const {g,u,run}=lone(110)
  g.cast(u,2,{x:1,y:0});run(1.1)
  assert.equal(g.canRecall(u),false)
  u.recall=g.time+5
  assert.ok(g.cast(u,2))
  assert.equal(u.recall,0)
})
test('the Arrows of Gold warning disappears with Garuda',()=>{
  const {g,u,e,run}=lone(110)
  g.cast(u,0,{x:1,y:0,distance:3});run(.9)
  assert.ok(g.fx.some(f=>f.kind==='formation'))
  g.hurt(e,u,1e6);run(.1)
  assert.ok(!g.fx.some(f=>f.kind==='formation'))
})
