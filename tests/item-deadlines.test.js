import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {tickRate} from '../web/match-clock.js'
import {purchase,indexOf} from '../web/equipment.js'
import {maim} from '../web/active-items.js'
import {clearSlows} from '../web/traits.js'
import {defenseHit,defenseTick,attackSlow} from '../web/defense-items.js'
import {armSword,weaponRoll,weaponHit,weaponTick,punisher} from '../web/weapons.js'
import {magicHit,purgePierce} from '../web/magic-items.js'
import {applyImperil,recoveryRate} from '../web/kits.js'
import {statusList} from '../web/status-list.js'
import {healingForecast} from '../web/recovery.js'
import {healthSegments} from '../web/health.js'
import {projectSequence,projectHits} from '../web/team-aid.js'
import {traceTick,traceless} from '../web/traceless.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {adjustedDamage} from '../web/strikes.js'

function setup(...ids){
  const g=new Match(heroes.find(h=>h.id===109),{arcana:{}})
  const u=g.player,v=g.heroes[5]
  Object.assign(u,{x:50,y:50,gold:50000})
  Object.assign(v,{x:52,y:50,hp:20000,max:20000,exposed:100,invulnerable:0})
  for(const id of ids)assert.ok(purchase(u,indexOf(id)))
  return {g,u,v,effect:key=>statusList(g).find(e=>e.key===key)}
}

// These starts all cross a power of two in seconds. Adding the duration
// directly used to leave a positive fraction of a tick at the deadline.
test('Purge and Fearless restart from one hit on their exact expiry ticks',()=>{
  const {g,u,v,effect}=setup(1727,1338)
  for(const key of ['purge','fearless']){
    const magic=key==='purge',n=magic?1810:1840,stop=n+(magic?120:90)
    const hit=()=>magic?magicHit(g,u,v,'Basic attack'):defenseHit(g,u,v,10)
    g.time=n/tickRate
    hit();hit()
    g.time=(stop-1)/tickRate
    assert.ok(effect(key))
    g.time=stop/tickRate
    assert.equal(effect(key),undefined)
    if(magic)assert.equal(purgePierce(u,g.time),0)
    hit()
    assert.equal(magic?u.purgeStacks:u.fearless,magic?1:2)
  }
})

test('Maim releases the slow, damage protection and next proc on their own ticks',()=>{
  for(const n of [1810,1840]){
    const {g,u,v}=setup(11311)
    const mark=()=>maim(u,v,g.time,u.hero.skills[0][0])
    g.time=n/tickRate
    mark()
    g.time=(n+89)/tickRate
    assert.equal(adjustedDamage(g,v,u,100),80)
    g.time=(n+90)/tickRate
    assert.equal(adjustedDamage(g,v,u,100),100)
    assert.equal(v.maimSlow,g.time)
    g.time=(n+239)/tickRate
    mark()
    assert.equal(u.maimReady,(n+240)/tickRate)
    g.time=(n+240)/tickRate
    mark()
    assert.equal(v.maimSlow,(n+330)/tickRate)
  }
})

test('Frostscar, Cold Steel, Frost Shock and Imperil end on the displayed tick',()=>{
  const {g,u,v}=setup(13310,1333,1336)
  g.time=1855/tickRate
  applyImperil(v,g.time,11210)
  defenseHit(g,u,v,10)
  assert.ok(attackSlow(v,1929/tickRate))
  assert.equal(attackSlow(v,1930/tickRate),0)
  assert.equal(recoveryRate(v,1930/tickRate),1)
  g.time=1870/tickRate
  defenseHit(g,u,v,u.hp/2)
  assert.equal(u.shockReady,1930/tickRate)
  g.time=1915/tickRate
  armSword(u,g.time)
  weaponHit(g,u,v,weaponRoll(u,g.time))
  assert.equal(v.scarSlow,1930/tickRate)
  g.time=1930/tickRate
  defenseHit(g,u,v,u.hp/2)
  assert.equal(u.shockReady,1990/tickRate)
})

test('Guardian counts an exact three-second pair but discards a hit one tick older',()=>{
  for(const late of [0,1]){
    const {g,u,v}=setup(1347)
    g.time=1834/tickRate
    defenseHit(g,u,v,u.max*.16)
    g.time=(1834+90+late)/tickRate
    defenseHit(g,u,v,u.max*.16)
    assert.equal(!!u.guardHeal,!late)
  }
})

test('Guardian and Mortal Punisher display the final healing tick and pay exactly once',()=>{
  for(const [key,item,n,ticks] of [['guardian',1347,1840,90],['punisher',11210,1810,150]]){
    const {g,u,v,effect}=setup(item)
    const guard=key==='guardian',step=guard?defenseTick:weaponTick
    const expected=guard?320+.08*u.max:375
    const start=u.hp=300
    g.time=n/tickRate
    const trigger=()=>guard?defenseHit(g,u,v,u.max*.35):punisher(u,g.time)
    trigger()
    for(let i=0;i<ticks;i++){
      assert.equal(effect(key).timer,(Math.ceil((ticks-i)/3)/10).toFixed(1)+'s')
      g.time=(n+i+1)/tickRate
      step(g,u,1/tickRate)
    }
    assert.equal(effect(key),undefined)
    assert.ok(Math.abs(u.hp-start-expected)<1e-6)
    g.time=(n+(guard?210:600)-1)/tickRate
    trigger()
    assert.equal(effect(key),undefined)
    g.time=(n+(guard?210:600))/tickRate
    trigger()
    assert.ok(effect(key))
  }
})

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)

test('the pending strip shares missing HP across three items and adjusts as healing penalties expire',()=>{
  const {g,u,v}=setup(11210,1347,1334,1161)
  u.hp=450
  g.hurt(v,u,10,false,true)
  defenseHit(g,u,v,u.max*.4)
  traceless(u,0)
  u.wounded=1
  applyImperil(u,0,11210)
  const totals={trace:0,punisher:0,guardian:0}
  for(let n=0;n<150;n++){
    const plan=healingForecast(u,g.time)
    const hp=u.hp
    near(plan.hp,plan.trace+plan.punisher+plan.guardian)
    near(healthSegments(u,g.time).pending,plan.hp)
    assert.equal(healthSegments(u,g.time,false).pending,0)
    assert.equal(u.hp,hp)
    if(!n)Object.assign(totals,plan)
    g.time=(n+1)/tickRate
    for(const [key,step] of [['trace',traceTick],['punisher',weaponTick],['guardian',defenseTick]]){
      const before=u.hp
      step(g,u,1/tickRate)
      totals[key]-=u.hp-before
    }
  }
  for(const key of ['trace','punisher','guardian'])near(totals[key],0)
  assert.equal(healingForecast(u,g.time),undefined)
})

test('pending heals respect shields, the actual HP cap and weapon-first ordering',()=>{
  const {g,u,v}=setup(11210,1347)
  g.hurt(v,u,u.max*.8,false,true)
  u.hp=u.max-4
  u.shield=3
  u.shieldUntil=2
  const plan=healingForecast(u,g.time)
  near(plan.punisher,2.5)
  near(plan.guardian,1.5)
  near(healthSegments(u,g.time).preview,1)
})

test('both incoming damage and aimed casts count earlier healing but cannot save a lethal hit on the same tick',()=>{
  const {g,u,v}=setup(11210)
  u.hp=30
  punisher(u,0)
  for(const damage of [34,35,36]){
    const hits=[{at:3/tickRate,power:damage,pure:true,u:v}]
    const after=Math.max(0,35-damage)
    near(projectHits(g,u,hits).health,after)
    near(projectSequence(g,u,hits)[0].hp,after)
    assert.equal(u.hp,30)
  }
})

test('seeking through both passive heals restores the exact green strip and its expiry',()=>{
  const {g,u,v}=setup(11210,1347)
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  beginRecording(g)
  const samples=[]
  for(let i=0;i<154;i++){
    g.tick(1/tickRate)
    if(i===1)g.hurt(v,u,u.max*.8,false,true)
    captureFrame(g)
    samples.push([g.time,healthSegments(u,g.time).pending])
  }
  assert.ok(samples[1][1]>700)
  assert.equal(samples.at(-1)[1],0)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [at,amount] of samples.reverse()){
    seek(at,0)
    near(healthSegments(game.player,at).pending,amount)
  }
})

test('an earlier hit can trigger healing before a lethal follow-up without spending the real cooldown',()=>{
  for(const blocked of [false,true])for(const item of [11210,1347]){
    const {g,u,v}=setup(item)
    // The first hit crosses the health or rolling damage threshold.
    if(item===1347)defenseHit(g,u,v,u.max*.12)
    const before=JSON.stringify([u.guardHits,u.guardReady,u.punisherReady])
    const start=u.hp=u.max*(item===1347?.45:.4),damage=u.max*.2
    const follow=start-damage+10
    const hits=[{at:1/tickRate,u:v,power:damage,pure:true},{at:8/tickRate,u:v,power:follow,pure:true}]
    if(blocked)u.shield=u.max*.15
    if(blocked)u.shieldUntil=2
    const expected=projectSequence(g,u,hits)
    const forecast=projectHits(g,u,hits)
    assert.equal(u.hp,start)
    assert.equal(JSON.stringify([u.guardHits,u.guardReady,u.punisherReady]),before)
    assert.ok(!u.guardHeal&&!u.punisherHeal)
    for(let i=1;i<=8;i++){
      g.time=i/tickRate
      if(i===1||i===8){
        g.hurt(v,u,i===1?damage:follow,false,true)
        near(expected[Number(i===8)].hp,u.hp)
      }
      if(i<8){
        if(u.weapons)weaponTick(g,u,1/tickRate)
        if(u.defenseItems)defenseTick(g,u,1/tickRate)
      }
    }
    assert.ok(u.hp>0)
    near(forecast.health,u.hp)
  }
})

test('a new Guardian proc preserves the current Punisher tick under incoming Imperil',()=>{
  const {g,u,v}=setup(11210,1347)
  u.hp=u.max*.28
  punisher(u,0)
  defenseHit(g,u,v,u.max*.2)
  v.weapons=new Set([11210])
  const hits=[{at:1/tickRate,u:v,power:u.max*.13,pure:true},{at:6/tickRate,u:v,power:40,pure:true}]
  const before=u.imperil
  const estimate=projectSequence(g,u,hits)
  assert.equal(u.imperil,before)
  for(let i=1;i<=6;i++){
    g.time=i/tickRate
    if(i===1||i===6)g.hurt(v,u,hits[Number(i===6)].power,false,true)
    if(i<6){
      weaponTick(g,u,1/tickRate)
      defenseTick(g,u,1/tickRate)
    }
  }
  assert.ok(u.imperil>g.time&&u.guardHeal)
  near(estimate[1].hp,u.hp)
})

test('resistance, cleansing and control immunity shorten only the movement part of Maim',()=>{
  for(const mode of ['resist','cleanse','immune']){
    const {g,u,v,effect}=setup(1422)
    v.weapons=new Set([11311])
    if(mode==='immune')u.indomitable=5
    maim(v,u,0,v.hero.skills[0][0])
    if(mode!=='immune'){
      const entry=effect('maimSlow')
      assert.equal(entry.end,3)
      assert.deepEqual(entry.label,['Maim · 3.0s','Slow · 2.3s'])
      assert.match(entry.detail,/10% slower/)
    }
    if(mode==='cleanse')clearSlows(u)
    g.time=mode==='resist'?68/tickRate:.1
    const active=effect('maimSlow')
    assert.match(active.detail,/20% less/)
    assert.ok(!active.detail.includes('slower'))
    assert.equal(adjustedDamage(g,u,v,100),80)
    g.time=89/tickRate
    assert.equal(effect('maimSlow').timer,'0.1s')
    g.time=3
    assert.equal(effect('maimSlow'),undefined)
    assert.equal(adjustedDamage(g,u,v,100),100)
  }
})

test('Maim exposes only visible names, survives overlapping casters and respects the marked life',()=>{
  const {g,u,v,effect}=setup()
  const other=g.heroes[6]
  for(const [i,e] of [v,other].entries()){
    Object.assign(e,{x:52,y:50,weapons:new Set([1157]),revealed:5})
    maim(e,u,i,e.hero.skills[0][0])
    Object.defineProperty(e,'bag',{get(){throw Error('enemy inventory queried')}})
  }
  g.time=1
  const entry=effect('maimSlow')
  assert.equal(entry.end,4)
  assert.ok(entry.detail.includes(v.hero.name))
  assert.ok(entry.detail.includes(other.hero.name))
  Object.assign(other,{revealed:0,hiddenUntil:5})
  assert.ok(g.concealed(other,u.team))
  assert.ok(!effect('maimSlow').detail.includes(other.hero.name))
  g.time=3
  assert.ok(!effect('maimSlow').detail.includes(v.hero.name))
  assert.equal(effect('maimSlow').timer,'1.0s')
  u.life++
  clearSlows(u)
  assert.equal(effect('maimSlow'),undefined)
})
