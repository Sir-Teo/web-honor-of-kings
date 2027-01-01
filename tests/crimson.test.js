import {indexOf,refreshGear} from '../web/equipment.js'
import {refreshVeil} from '../web/defense-items.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {crimsonDamage,crimsonHit,crimsonPulse} from '../web/crimson.js'
import {statusList} from '../web/status-list.js'
import {basicHit} from '../web/weapons.js'
import {heroWalkSpeed} from '../web/movement.js'
import {clearSlows} from '../web/traits.js'

function fight(id,bonus={},distance=2){
  const g=new Match(heroes.find(h=>h.id===id),{arcana:{}})
  const u=g.player,v=g.heroes[5]
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,crimson:70,ranks:[1,1,1]},bonus)
  Object.assign(v,{x:50+distance,y:50,hp:20000,max:20000,shield:0})
  const step=n=>{for(let i=0;i<n;i++)g.tick(1/30)}
  return {g,u,v,step}
}

test('Crimson scales independently for heroes and monsters and ticks twice at 30 Hz',()=>{
  for(const level of [1,8,15]){
    const {g,u,v,step}=fight(169,{level})
    const tick=({1:35,8:84,15:133})[level]
    assert.equal(crimsonDamage(level,true),({1:60,8:158,15:256})[level])
    assert.match(statusList(g).find(e=>e.key==='crimson').detail,new RegExp(tick+' true damage'))
    basicHit(g,u,v,null,100)
    const hp=v.hp
    step(29)
    assert.equal(v.hp,hp)
    step(1)
    assert.equal(v.hp,hp-tick)
    step(30)
    assert.equal(v.hp,hp-2*tick)
    assert.equal(v.burn,null)
  }
})

test('empowered ranged lightning damages its target without applying Crimson',()=>{
  const {g,u,v,step}=fight(537,{thunderHit:8},6)
  g.attack(u,v)
  step(28)
  assert.ok(v.hp<v.max)
  assert.ok(!v.burn&&!v.chillStacks)
})

for(const [id,buffs,stacks,distance] of [
  [110,{},1,5],[537,{},1,2],[537,{thunderHit:8},1,2],[114,{slam:10},1,2],
  [112,{barrage:true},2,5],[538,{stacks:1,willUntil:10},2,2],
  [538,{stacks:2,willUntil:10},2,2],[538,{stacks:3,willUntil:10},1,5]
]){
  test('actual basic attack applies Crimson for '+id+' '+JSON.stringify(buffs),()=>{
    const {g,u,v,step}=fight(id,buffs,distance)
    const speed=g.walkSpeed(v)
    g.attack(u,v)
    const wildfire=id===538&&buffs.stacks===3
    step(wildfire?30:28)
    assert.equal(v.burn?.owner===u,true)
    assert.equal(v.chillStacks,stacks)
    const thrust=id===538&&buffs.stacks===2
    const expected=thrust?heroWalkSpeed(v,0,0,.5*(1-stacks*.15)):speed*(1-stacks*.15)
    assert.ok(Math.abs(g.walkSpeed(v)-expected)<1e-6)
    assert.equal(v.burn.left,2)
    if(wildfire)assert.equal(v.burn.next,2)
    else assert.ok(v.burn.next>=1&&v.burn.next<1.9)
    if(thrust){
      assert.ok(v.thrustUntil>g.time)
      step(11)
      assert.ok(v.thrustUntil<=g.time&&v.chill>g.time)
      assert.ok(Math.abs(g.walkSpeed(v)-speed*(1-stacks*.15))<1e-6)
    }
  })
}

test('repeated attacks preserve pulse timing, cleanses separate the slow from the burn',()=>{
  const {g,u,v,step}=fight(110)
  const strike=()=>basicHit(g,u,v,null,100,true)
  strike()
  step(15)
  strike()
  assert.equal(v.burn.next,1)
  assert.equal(v.chillStacks,2)
  step(15)
  assert.equal(v.burn.left,1)
  clearSlows(v)
  assert.equal(v.chill,0)
  assert.equal(v.burn.left,1)
  strike()
  assert.equal(v.chillStacks,1)
  assert.equal(v.burn.next,2)
  assert.equal(v.burn.left,2)
  step(60)
  assert.equal(v.burn,null)
})

test('blocked physical shots do not slow or burn, magic can land through physical immunity',()=>{
  for(const [id,guard,lands,slows] of [[169,'immune',false,false],[169,'invulnerable',false,false],
    [169,'indomitable',true,false],[110,'immune',true,true],[110,'invulnerable',false,false]]){
    const {g,u,v,step}=fight(id)
    v[guard]=2
    g.attack(u,v)
    step(21)
    assert.equal(!!v.burn,lands)
    assert.equal(v.chill>g.time,slows)
  }
})

test('shields count as contact, structures, missed shots, and an expired buff do not',()=>{
  const {g,u,v,step}=fight(169)
  v.shield=2000
  v.shieldUntil=5
  g.attack(u,v)
  step(15)
  assert.equal(v.hp,v.max)
  assert.equal(v.chillStacks,1)
  const tower=g.defenses.find(a=>a.team===1&&a.tier===3)
  basicHit(g,u,tower,null,100)
  assert.ok(!tower.burn)
  for(const condition of ['miss','expired','guard']){
    const {g,u,v,step}=fight(169)
    g.attack(u,v)
    if(condition==='miss')v.life++
    if(condition==='expired')u.crimson=.02
    if(condition==='guard')v.teleportGuards=1
    step(15)
    assert.ok(!v.burn&&!(v.chill>g.time))
  }
})

test('the magic barrier absorbs the full attack and still registers a Crimson hit',()=>{
  for(const id of [110,152]){
    const {g,u,v,step}=fight(id,{hits:2})
    v.bag=[indexOf(1335)]
    v.level=15
    refreshGear(v)
    v.hp=v.max
    refreshVeil(v,0)
    const before=v.veil
    g.attack(u,v)
    step(18)
    assert.equal(v.hp,v.max)
    assert.ok(v.veil<before&&v.veil>0)
    assert.equal(v.chillStacks,id===110?1:2)
    assert.equal(v.burn?.owner===u,true)
  }
})

test('a magic hit arriving exactly when the barrier refreshes still counts',()=>{
  const {g,u,v}=fight(110)
  v.bag=[indexOf(1335)]
  refreshGear(v)
  v.veil=0
  v.veilReady=g.time
  const before=v.hp
  basicHit(g,u,v,null,100,true)
  assert.equal(v.hp,before)
  assert.ok(v.veil>0)
  assert.equal(v.chillStacks,1)
})

test('rapid hits still stack slows during each target type’s burn refresh delay',()=>{
  for(const [buff,delay] of [[undefined,.35],['azure',.5]]){
    const {u,v}=fight(169)
    v.buff=buff
    crimsonHit(u,v,0)
    crimsonHit(u,v,delay-.01)
    assert.equal(v.chillStacks,2)
    assert.equal(v.burn.applied,0)
    crimsonHit(u,v,delay)
    assert.equal(v.burn.applied,delay)
    assert.equal(v.burn.next,1)
    assert.equal(crimsonPulse(v,.5,1).power,buff?60:35)
  }
})
