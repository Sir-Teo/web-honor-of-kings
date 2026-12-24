import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {rangePose} from '../web/attack-range.js'
import {targetMarker} from '../web/target-rings.js'
import {statusList} from '../web/status-list.js'
import {useActive} from '../web/active-items.js'
import {indexOf,purchase,sell} from '../web/equipment.js'
import {sunpoolTarget} from '../web/daybreak.js'
import {weaponRoll,weaponHit} from '../web/weapons.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const buff=g=>statusList(g).find(s=>s.key==='daybreakUntil')
function setup(hero=169,item=1156){
  const g=new Match(heroes.find(h=>h.id===hero)),u=g.player,[v,a,b]=g.heroes.slice(5)
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,gold:50000,roamClock:1200})
  for(const [i,e] of [v,a,b].entries())Object.assign(e,{x:55+i,y:50,hp:30000,max:30000,exposed:100})
  assert.ok(purchase(u,indexOf(item)))
  g.input.hover=v
  return {g,u,v,a,b}
}

test('Daybreak shows only the active reach and yields to the player’s aim',()=>{
  for(const hero of heroes){
    const {g,u}=setup(hero.id,1141)
    g.time=13115/30
    assert.ok(useActive(g,u))
    g.time=13124/30
    assert.equal(buff(g).timer,'4.7s')
    const ranged=u.hero.range>4
    assert.equal(buff(g).label[1],ranged?'+20% move · +125 range':'+20% move')
    const expected=u.range+(ranged?1.25:0)
    assert.equal(g.attackReach(),expected)
    assert.equal(rangePose(g)?.radius,ranged?expected:undefined)
    g.input.attack=true
    assert.equal(rangePose(g).radius,expected)
    assert.equal(rangePose(g).daybreak,undefined)
    g.input.attack=false
    for(const key of ['preview','aiming']){
      g.input[key]={}
      assert.equal(rangePose(g),undefined)
      g.input[key]=null
    }
    g.time=13265/30
    assert.equal(rangePose(g),undefined)
    assert.equal(buff(g),undefined)
    assert.equal(g.attackReach(),u.range)
  }
})

test('a fixed Strafe lane suppresses only the bonus reach until the charge expires',()=>{
  const {g,u}=setup(112)
  useActive(g,u)
  Object.assign(u,{hits:4,barrageUntil:3})
  assert.equal(rangePose(g),undefined)
  assert.equal(buff(g).label[1],'+40% move')
  g.time=3
  assert.equal(rangePose(g).radius,9.5)
  assert.match(buff(g).label[1],/125 range/)
})

test('Sunpool keeps its cast identity after sale and can still proc once per attack',()=>{
  const {g,u,v,a}=setup()
  useActive(g,u)
  sell(u,0)
  assert.match(buff(g).icon,/1156.png/)
  assert.equal(rangePose(g).radius,9.5)
  const roll=weaponRoll(u,g.time)
  weaponHit(g,u,v,roll)
  const after=a.hp
  assert.ok(after<a.max)
  weaponHit(g,u,v,roll)
  assert.equal(a.hp,after)
  assert.equal(weaponRoll(u,5),undefined)
})

test('upgrading Sunchaser keeps the weaker cast and shared cooldown until recast',()=>{
  const {g,u}=setup(169,1141)
  useActive(g,u)
  assert.ok(purchase(u,indexOf(1156)))
  assert.match(buff(g).icon,/1141.png/)
  assert.equal(targetMarker(g).sunpool,undefined)
  assert.equal(useActive(g,u),false)
  g.time=u.bowReady
  assert.ok(useActive(g,u))
  assert.match(buff(g).icon,/1156.png/)
  assert.ok(targetMarker(g).sunpool)
})

test('the preview follows visible movement and reselects on contact after a lethal first hit',()=>{
  const {g,u,v,a,b}=setup()
  useActive(g,u)
  assert.equal(targetMarker(g).sunpool===a,true)
  assert.equal(targetMarker(g,null,null,new Set([a])).sunpool===b,true)
  assert.equal(targetMarker(g,null,null,new Set([a,b])).sunpool,undefined)
  g.attack(u,v)
  assert.ok(u.lastStrike.sunpoolAt>g.time)
  b.x=v.x+.5
  assert.equal(targetMarker(g).sunpool===b,true)
  v.hp=0
  weaponHit(g,u,v,u.weaponRoll)
  assert.equal(a.hp,a.max)
  assert.ok(b.hp<b.max)
})

test('the extra marker honors contact time, cooldown, immunity and structure exclusions',()=>{
  const {g,u,v,a}=setup(109)
  useActive(g,u)
  for(const key of ['preview','aiming','cancel']){
    g.input[key]=true
    assert.equal(targetMarker(g).sunpool,undefined)
    g.input[key]=false
  }
  a.invulnerable=2
  assert.equal(targetMarker(g).sunpool,undefined)
  a.invulnerable=0
  assert.equal(targetMarker(g).sunpool===a,true)
  assert.equal(sunpoolTarget(g,u,g.defenses[0]),undefined)
  u.next=4.99
  assert.equal(targetMarker(g).sunpool,undefined)
  u.next=0
  g.time=4.99
  assert.equal(targetMarker(g).sunpool,undefined)
  g.attack(u,v)
  assert.equal(targetMarker(g).sunpool,undefined)
  g.time=5
  weaponHit(g,u,v,u.weaponRoll)
  assert.equal(a.hp,a.max)
})

test('Sunpool chooses by distance from the victim with stable ties and an inclusive boundary',()=>{
  const {g,u,v,a,b}=setup()
  useActive(g,u)
  a.x=v.x+4
  b.x=v.x-4
  assert.equal(sunpoolTarget(g,u,v)===a,true)
  a.x+=.001
  assert.equal(sunpoolTarget(g,u,v)===b,true)
  b.untargetableUntil=1
  assert.equal(sunpoolTarget(g,u,v),undefined)
})

test('a marksman bot opens on a visible opponent just beyond its usual reach',()=>{
  for(const state of ['visible','hidden','out of reach','protected','recovering']){
    const {g,u,v,a,b}=setup(169,1141)
    g.player=v
    g.time=80
    u.gold=0
    u.cd.fill(100)
    v.x=u.x+(state==='out of reach'?9.6:9.4)
    a.hp=b.hp=0
    if(state==='hidden')g.concealed=e=>e===v
    if(state==='protected')v.invulnerable=90
    if(state==='recovering')u.next=81
    g.bot(u,1/30)
    assert.equal(u.daybreakUntil>g.time,state==='visible',state)
    if(state==='visible')assert.equal(g.shots.some(s=>s.u===u&&s.v===v),true)
  }
})

test('forward and reverse replay use the followed hero’s reach at each tick',()=>{
  const {g,u}=setup(112)
  g.bot=g.defend=()=>{}
  beginRecording(g)
  const samples=[]
  for(let i=0;i<165;i++){
    g.tick(1/30)
    if(i===4)useActive(g,u)
    if(i===35)Object.assign(u,{barrage:true,barrageUntil:2})
    captureFrame(g)
    samples.push([g.time,rangePose(g)?.radius])
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,radius] of [...samples,...samples.reverse()]){
    seek(t,0)
    assert.equal(rangePose(game)?.radius,radius)
    seek(t,1)
    assert.equal(rangePose(game),undefined)
  }
})

test('a bot can fire at an unsupported tower only from the boosted safe band',()=>{
  for(const distance of [8.8,9,9.5,9.6]){
    const g=new Match(heroes.find(h=>h.id===169)),u=g.player
    g.time=80
    g.player=g.heroes[5]
    const tower=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
    Object.assign(u,{x:tower.x,y:tower.y+distance,lane:1,gold:0,daybreakUntil:85})
    g.bot(u,1/30)
    const safe=distance>tower.range&&distance<=g.attackReach(u)
    assert.equal(g.shots.some(s=>s.u===u&&s.v===tower),safe)
    if(safe)assert.equal(u.y,tower.y+distance)
  }
})

test('Sunpool refuses a shot arriving on the expiry tick and accepts one tick earlier',()=>{
  const {g,u,v,a}=setup()
  useActive(g,u)
  const seen=targetMarker(g).sunpool
  assert.equal(seen===a,true)
  g.attack(u,v)
  const at=u.lastStrike.sunpoolAt
  u.daybreakUntil=at
  assert.equal(targetMarker(g).sunpool,undefined)
  u.daybreakUntil=at+1/30
  assert.equal(targetMarker(g).sunpool===a,true)
  weaponHit(g,u,v,u.weaponRoll)
  assert.equal(targetMarker(g).sunpool,undefined)
})
