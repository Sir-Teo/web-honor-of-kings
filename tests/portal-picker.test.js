import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {firstDestination,cycleDestination,mapDestination,portalRows,destinationInfo} from '../web/portal-picker.js'
import {botTeleport,teleportResponder,teleportPressure,cancelTeleport} from '../web/portal.js'
import {sendSignal,trackCall,activeCall} from '../web/signals.js'

function scene(){
  const g=new Match(heroes.find(h=>h.id===166))
  g.time=400
  g.wave=Infinity
  const u=g.heroes[1],base=g.bases[0]
  u.common='teleport'
  for(const h of g.heroes)if(!h.team)Object.assign(h,{x:47,y:55})
  const tower=(lane,tier)=>g.defenses.find(d=>!d.team&&d.lane===lane&&d.tier===tier)
  const troop=(team,lane,x,y)=>Object.assign(g.add(team,'minion',{x,y},1500,250,8),{lane})
  const breach=()=>{
    for(const i of [1,2,3])tower(1,i).hp=0
    return troop(1,1,base.x+5,base.y)
  }
  return {g,u,base,tower,troop,breach}
}

test('lane keys wrap by lane, skip missing portal rows and reserve Home for the common spell',()=>{
  const {g,base,tower}=scene()
  const outer=tower(0,3)
  assert.equal(firstDestination(g,true),outer)
  assert.equal(cycleDestination(g,true,outer,'arrowup'),base)
  assert.equal(cycleDestination(g,false,outer,'arrowup'),tower(2,3))
  for(const n of [1,2,3])tower(1,n).hp=0
  assert.equal(cycleDestination(g,true,outer,'arrowdown'),tower(1,3))
  assert.equal(cycleDestination(g,false,outer,'arrowdown'),tower(2,3))
  for(const d of g.defenses)d.hp=0
  assert.equal(firstDestination(g,false),undefined)
  assert.equal(cycleDestination(g,false,outer,'arrowdown'),undefined)
})

test('every live destination can be reached in both directions even when wave icons overlap',()=>{
  const {g,tower,base,troop}=scene()
  const a=troop(0,1,46,54),b=troop(0,1,46,54)
  troop(1,2,70,71)
  tower(2,3).hp=0
  for(const spell of [true,false]){
    const units=portalRows(g,spell).flat()
    assert.equal(units.length,spell?12:10)
    assert.equal(units.includes(base),spell)
    assert.equal(units.includes(tower(2,3)),spell)
    for(const key of ['arrowleft','arrowright']){
      let current=a
      const visited=new Set()
      for(let i=0;i<units.length;i++){
        visited.add(current)
        current=cycleDestination(g,spell,current,key)
      }
      assert.equal(current,a)
      assert.deepEqual(visited,new Set(units))
    }
    assert.equal(mapDestination(g,spell,46,54),a)
    assert.equal(cycleDestination(g,spell,a,'arrowright'),b)
  }
  a.hp=0
  assert.equal(mapDestination(g,true,46,54),b)
  b.x=62
  assert.equal(mapDestination(g,true,46,54),undefined)
  assert.equal(mapDestination(g,true,62,54),b)
  assert.equal(mapDestination(g,true,-.1,tower(0,3).y),undefined)
})

test('the initial target prioritizes attacks on the crystal, then high ground and the weaker tower',()=>{
  const {g,tower,base}=scene()
  const high=tower(1,1),side=tower(2,1)
  for(const d of [tower(0,3),high,side,base])d.underAttackUntil=g.time+1
  side.hp=3600
  assert.equal(firstDestination(g,true),base)
  assert.equal(firstDestination(g,false),side)
  base.underAttackUntil=g.time
  side.hp=0
  assert.equal(firstDestination(g,true),high)
  g.time++
  assert.equal(firstDestination(g,true),tower(0,3))
})

test('a ruin preview cannot reveal a hidden opponent or promise a safe landing',()=>{
  const {g,tower,troop}=scene()
  const d=tower(2,2),e=g.heroes[5]
  d.hp=0
  Object.assign(e,{x:d.x,y:d.y,hiddenUntil:g.time+2})
  assert.match(destinationInfo(g,d).name,/ruins/)
  assert.equal(destinationInfo(g,d).risk,'No visible heroes nearby')
  e.revealed=g.time+1
  assert.equal(destinationInfo(g,d).risk,'1 visible enemy')
  const enemy=g.defenses.find(d=>d.team&&d.tier===3)
  const m=troop(0,0,enemy.x-2,enemy.y)
  assert.equal(destinationInfo(g,m).risk,'Tower range')
  m.moving=m.vanguard=true
  assert.equal(destinationInfo(g,m).state,'Moving')
  assert.equal(destinationInfo(g,m).name,'Vanguard')
  m.teleportGuards=1
  assert.equal(destinationInfo(g,m).state,'Protected')
})

test('a remote Defend responder protects the crystal against an unescorted wave for all sixty channel ticks',()=>{
  const {g,u,base,breach}=scene()
  const m=breach()
  m.skin='archer1'
  g.attack(m,base)
  assert.ok(g.shots.some(s=>s.u===m&&s.v===base))
  assert.ok(dist(u,base)>34)
  assert.ok(sendSignal(g,'objective',base))
  assert.equal(g.call.responders.size,1)
  assert.equal(activeCall(g,u).objective,base)
  g.tick(1/30)
  assert.equal(u.teleport.v,base)
  assert.equal(base.teleportGuards,1)
  for(let n=0;n<59;n++)g.tick(1/30)
  assert.equal(base.teleportGuards,1)
  assert.equal(base.hp,base.max)
  assert.ok(m.attackAt!=null)
  g.tick(1/30)
  assert.equal(u.teleport,null)
  assert.equal(base.teleportGuards,0)
  assert.ok(dist(u,base)<1.2)
  assert.equal(u.commonDuration,75)
  assert.equal(g.portal.ready,0)
})

test('a bot can defend high ground on either team without spending Teleport on a routine outer wave',()=>{
  for(const team of [0,1]){
    const {g,troop}=scene()
    for(const h of g.heroes)Object.assign(h,h.spawn)
    const u=g.heroes[1+team*5]
    Object.assign(u,{x:50,y:50,common:'teleport'})
    const tower=tier=>g.defenses.find(d=>d.team===team&&d.lane===1&&d.tier===tier)
    const outer=tower(3),high=tower(1)
    const m=troop(1-team,1,outer.x+2,outer.y)
    assert.equal(teleportPressure(g,outer),false)
    outer.hp=outer.max*.35
    outer.underAttackUntil=g.time+1
    assert.equal(teleportPressure(g,outer),true)
    assert.equal(botTeleport(g,u,{type:'gather',objective:outer}),false)
    outer.hp=tower(2).hp=0
    Object.assign(m,{x:high.x+2,y:high.y})
    g.time++
    assert.equal(teleportPressure(g,high),true)
    assert.ok(botTeleport(g,u))
    assert.equal(u.teleport.v,high)
  }
})

test('a threatened crystal takes priority and only one bot spends the cooldown on it',()=>{
  const {g,u,base,breach,tower}=scene()
  breach()
  const other=g.heroes[2]
  other.common='teleport'
  const side=tower(2,1)
  Object.assign(g.heroes[5],{x:side.x+1,y:side.y})
  assert.ok(botTeleport(g,u))
  assert.equal(u.teleport.v,base)
  assert.ok(botTeleport(g,other))
  assert.equal(other.teleport.v,side)
  assert.equal(base.teleportGuards,1)
})

test('a remote helper drops the assignment after cancellation, a lost wave or a threat to its channel',()=>{
  for(const reason of ['cancel','wave','attack','stun','cooldown','shot','retreat','recall','nearby','low']){
    const {g,u,base,breach}=scene()
    const m=breach()
    assert.ok(sendSignal(g,'objective',base))
    assert.equal(g.call.teleportHelper,u)
    if(reason==='cancel'){
      assert.ok(botTeleport(g,u,g.call))
      trackCall(g)
      assert.ok(activeCall(g,u))
      cancelTeleport(u)
    }
    if(reason==='wave')m.hp=0
    if(reason==='attack')u.lastFight=g.time
    if(reason==='stun')u.stun=g.time+1
    if(reason==='cooldown')u.commonReady=g.time+1
    if(reason==='shot')g.shots.push({v:u,life:u.life})
    if(reason==='retreat')u.retreat=true
    if(reason==='recall')u.recall=g.time+6
    if(reason==='nearby')Object.assign(g.heroes[5],{x:u.x+1,y:u.y})
    if(reason==='low')u.hp=u.max*.4
    trackCall(g)
    assert.equal(g.call.responders.has(u),false,reason)
    assert.equal(teleportResponder(g,u,base),false,reason)
    assert.equal(botTeleport(g,u,g.call),false,reason)
    assert.equal(base.teleportGuards||0,0,reason)
  }
})

test('cycling after a target falls stays with its wave before changing lanes',()=>{
  const {g,troop,tower}=scene()
  const left=troop(0,1,52,48),selected=troop(0,1,52,48),right=troop(0,1,52,48)
  const before=portalRows(g,false)[1]
  const cycle=key=>cycleDestination(g,false,selected,key,before)
  selected.hp=0
  g.units.splice(g.units.indexOf(selected),1)
  assert.equal(cycle('arrowleft'),left)
  assert.equal(cycle('arrowright'),right)
  left.hp=0
  assert.equal(cycle('arrowleft'),right)
  right.hp=0
  assert.equal(cycle('arrowright'),tower(1,3))
  for(const tier of [1,2,3])tower(1,tier).hp=0
  assert.equal(cycle('arrowleft'),tower(0,3))
  assert.equal(cycle('arrowright'),tower(2,3))
})
