import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {attackFraction} from '../web/attack-motion.js'
import {rangedHeight,rangedRise,rangedPoint} from '../web/ranged.js'

function scene(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  g.wave=Infinity;g.bot=g.defend=()=>{}
  g.sample=()=>false
  Object.assign(u,{x:50,y:50})
  const v=g.add(1,'minion',{x:58,y:50},20000,1,1)
  return {g,u,v}
}

test('25 firing motions use the APK sample timeline and spawn from the moving caster',()=>{
  let count=0
  for(const id of [142,169,174,106,109,152,112,184,118]){
    const {g,u,v}=scene(id)
    for(let n=1;n<=([169,112].includes(id)?2:3);n++){
      if(id===169&&n===2)u.multi=10
      g.attack(u,v)
      assert.equal(u.action,'Atk'+n)
      const shot=g.shots[0]
      if(shot.ice){
        assert.equal(shot.launch,null)
        assert.ok(Math.abs(attackFraction(u,g.time)*38-7)<1e-6)
        g.tick(.85)
        assert.ok(v.hp<v.max)
        assert.equal(g.shots.length,0)
        g.time=u.next
        count++
        continue
      }
      const {origin,at}=shot.launch
      const {rows}=JSON.parse(readFileSync('web/assets/'+id+'-'+u.action.toLowerCase()+'.json'))
      assert.equal(rows.length-2,origin[1])
      assert.ok(Math.abs(attackFraction(u,at)*(rows.length-2)-origin[0])<1e-6)
      const hp=v.hp
      g.tick(at-g.time-.001)
      assert.ok(shot.launch)
      u.x+=.5
      g.tick(.002)
      assert.equal(v.hp,hp)
      assert.equal(shot.launch,null)
      const p=rangedPoint(shot)
      // The hand and collider converge on the same target over the flight.
      const step=shot.speed*.001*1.5
      assert.ok(Math.abs(p.x-u.x-origin[2])<=step)
      assert.ok(Math.abs(p.y-u.y+origin[3])<=step)
      assert.ok(Math.abs(rangedHeight(shot)-(origin[4]+.08))<.02)
      g.tick(.65)
      assert.ok(v.hp<hp)
      assert.equal(g.shots.length,0)
      g.time=u.next
      count++
    }
  }
  assert.equal(count,25)
})

test('stuns, deaths and respawns cancel pending volleys but never recall released projectiles',()=>{
  for(const id of [169,174,152,109])for(const when of ['before','after'])for(const interrupt of [
    u=>u.stun=1,u=>u.hp=0,u=>u.life++
  ]){
    const {g,u,v}=scene(id)
    Object.assign(u,{hits:0,nextBolt:0,chastise:3,chastiseUntil:3,multi:5})
    g.attack(u,v)
    const release=Math.max(...g.shots.map(s=>s.launch.at))
    if(when==='after')g.tick(release+.001)
    interrupt(u)
    g.tick(.6)
    assert.equal(v.hp<v.max,when==='after')
    assert.equal(g.shots.length,0)
  }
})

test('ranged meshes have valid geometry and traceable APK prefab, material and texture references',()=>{
  const json=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
  const sources=json('sources'),models=json('ranged')
  assert.deepEqual(Object.keys(models).sort(),['bullet','heart','note','time'])
  for(const [key,model] of Object.entries(models)){
    for(const role of ['prefab','Mesh','Material','Texture2D'])
      assert.match(sources['ranged/'+key+'/'+role].sha256,/^[0-9a-f]{64}$/)
    const n=model.position.length/3
    assert.ok(n>=4&&model.uv.length===2*n&&model.index.length%3===0)
    assert.ok(model.index.every(i=>Number.isInteger(i)&&i>=0&&i<n))
    assert.ok([...model.position,...model.uv].every(Number.isFinite))
  }
})

test('Sun Bin and Cai Yan use distinct critical releases without changing the next combo step',()=>{
  for(const [id,frame,last] of [[118,8,30],[184,10,22]]){
    const {g,u,v}=scene(id)
    u.bonus.crit=100
    g.attack(u,v)
    assert.equal(u.action,'Atk4')
    assert.equal(g.shots.length,1)
    assert.equal(g.shots[0].damage,u.atk*1.85)
    assert.ok(Math.abs(g.shots[0].launch.at-.2/1.05)<1e-8)
    assert.ok(Math.abs(attackFraction(u,g.shots[0].launch.at)-frame/last)<1e-8)
    g.tick(u.next-g.time)
    u.bonus.crit=0
    g.attack(u,v)
    assert.equal(u.action,'Atk2')
  }
})

test('Wang Zhaojun cycles two normal motions around her triple icicles',()=>{
  const {g,u,v}=scene(152)
  for(const n of [1,2,3,1,2,3]){
    g.attack(u,v)
    assert.equal(u.action,'Atk'+n)
    assert.equal(g.shots.length,n===3?3:1)
    if(n===3){
      assert.equal(g.shots[0].launch,null)
      for(const [i,shot] of g.shots.slice(1).entries()){
        assert.deepEqual(shot.launch.origin.slice(0,2),[7,38])
        assert.ok(Math.abs(shot.launch.at-g.time-.1*(i+1)/1.05)<1e-8)
      }
    }
    const interval=(n===3?1:.8)/1.05
    assert.ok(Math.abs(u.next-g.time-interval)<1e-8)
    g.tick(interval)
  }
})

test('homing shots adjust slope without jumping or changing planar impact time after a dash',()=>{
  for(const id of [169,112,152])for(const delta of [-3,6]){
    const {g,u,v}=scene(id)
    g.attack(u,v)
    const shot=g.shots[0],hp=v.hp
    g.tick(shot.launch.at)
    const start=rangedHeight(shot)
    assert.equal(shot.travel,0)
    g.tick((shot.distance-shot.hitRadius)*.4/shot.speed)
    const before=rangedHeight(shot)
    assert.ok(Math.abs(before-(start*.6+.7*.4))<1e-8)
    v.x+=delta
    v.y+=1
    assert.equal(rangedHeight(shot),before)
    assert.ok(Math.abs(before+rangedRise(shot)-.7)<1e-8)
    const remaining=Math.hypot(v.x-shot.x,v.y-shot.y)-shot.hitRadius
    const flight=remaining/shot.speed
    g.tick(flight*.5)
    assert.ok(Math.abs(rangedHeight(shot)-(before+.7)/2)<1e-8)
    assert.ok(Math.abs(shot.travel-((shot.distance-shot.hitRadius)*.4+remaining*.5))<1e-8)
    g.tick(flight*.5-.0001)
    assert.equal(v.hp,hp)
    g.tick(.0002)
    assert.ok(v.hp<hp)
    assert.ok(!g.shots.includes(shot))
  }
})

test('Yu’s ordinary bolt travels from the APK muzzle and hits at the front of its box',()=>{
  const {g,u,v}=scene(174)
  u.baseSpeed=0
  g.attack(u,v)
  const shot=g.shots[0]
  g.tick(.1)
  assert.equal(shot.speed,15)
  assert.equal(shot.x,51)
  assert.equal(shot.hitRadius,1)
  g.tick(.399)
  assert.equal(v.hp,v.max)
  g.tick(.0011)
  assert.ok(v.hp<v.max)
})

test('the second bolt survives a stun between detachment and motion and both shots land once',()=>{
  const {g,u,v}=scene(174)
  u.nextBolt=5
  g.attack(u,v)
  const [right,left]=g.shots
  assert.equal(left.launch,null)
  assert.equal(left.x,52)
  assert.equal(right.launch.at,.132)
  g.tick(.133)
  assert.equal(right.launch,null)
  assert.equal(right.travel,0)
  u.stun=1
  g.tick(.011)
  assert.ok(Math.abs(right.travel-.02)<1e-7)
  g.tick(.14)
  const hp=v.hp
  assert.ok(hp<v.max)
  assert.equal(g.shots.length,1)
  g.tick(.2)
  assert.ok(v.hp<hp)
  assert.equal(g.shots.length,0)
})

test('the leading edges of eight homing profiles hit at their APK travel times',()=>{
  for(const [id,speed,forward] of [
    [106,12,0],[109,12,.2],[112,30,1],[118,40,1],
    [142,12,0],[152,12,1],[169,18,.8],[184,14,0]
  ])for(const rate of [1,2,3]){
    const {g,u,v}=scene(id)
    u.baseSpeed=0
    u.bonus.speed=100*(rate-1)
    g.attack(u,v)
    const shot=g.shots[0]
    assert.ok(Math.abs(shot.launch.at-.2/rate)<1e-8)
    assert.ok(Math.abs(u.busy-.35/rate)<1e-8)
    u.bonus.speed=0
    g.tick(shot.launch.at)
    assert.equal(shot.speed,speed)
    assert.equal(shot.hitRadius,1)
    assert.equal(shot.x,50+forward)
    assert.equal(shot.y,50)
    g.tick((8-forward-1)/speed-.0001)
    assert.equal(v.hp,v.max)
    assert.ok(Math.abs(rangedPoint(shot).x-v.x)<.01)
    g.tick(.0002)
    assert.ok(v.hp<v.max)
    assert.equal(g.shots.length,0)
  }
})

test('stunning Wang after each release stops only icicles still in her hand',()=>{
  for(const count of [1,2,3]){
    const {g,u,v}=scene(152)
    u.hits=2
    u.baseSpeed=0
    g.attack(u,v)
    const damage=g.shots[0].damage
    g.tick((count-1)*.1+.001)
    assert.equal(g.shots.filter(s=>!s.launch).length,count)
    u.stun=g.time+1
    g.tick(.8)
    assert.equal(v.max-v.hp,count*damage)
    assert.equal(g.shots.length,0)
  }
})
