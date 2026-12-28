import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {vaultPlan} from '../web/vault-plan.js'
import {vaultForecast} from '../web/vault-forecast.js'
import {skillPath} from '../web/movement-preview.js'
import {requestSkill} from '../web/skill-buffer.js'
import {dist} from '../web/kits.js'
import {travel} from '../web/nav.js'
import {rideNimbus} from '../web/wukong.js'

const hero=id=>heroes.find(h=>h.id===id)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)

function duel(tier=0,d=6,speed=0,wait=0){
  const g=new Match(hero(174),{leadAim:true,autoAttack:false,arcana:{}},null,heroes,null,'Standard',null,hero(167))
  const [u,v]=g.heroes,hidden=new Set()
  g.time=20
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:44,y:50,ranks:[1,1,1],level:4,nextShop:100,shotReady:g.time+wait/30})
  u.bonus.speed=tier*40
  Object.assign(v,{x:44+d,y:50,hp:5000,max:5000,shield:0,nextShop:100,revealed:40})
  const dir={x:0,y:1}
  v.observed={life:v.life,at:g.time,x:v.x,y:v.y,dx:dir.x,dy:dir.y,speed}
  const aim={x:1,y:0,distance:d}
  Object.assign(g.input,{shape:shape(u.hero,2),preview:aim,castTarget:v})
  const preview=()=>{
    const plan=vaultPlan(g,hidden)
    return {plan,hit:vaultForecast(g,plan)}
  }
  const cast=()=>requestSkill(g,2,aim,null,{skill:2,target:v,life:v.life})
  const actual=[],land=g.landShot
  g.landShot=function(s){
    if(s.yuBolt)actual.push([this.time,s.damage])
    return land.call(this,s)
  }
  const step=(n=1)=>{
    while(n-->0){
      g.tick(1/30)
      if(v.hp&&speed&&!(v.stun>g.time))travel(v,dir,speed*(v.vaultSlow>g.time?.1:1)/30)
    }
  }
  return {g,u,v,hidden,preview,cast,step,actual}
}

test('each Vaulting Shot tier matches the live hit ticks and remaining HP, including shared launch ticks',()=>{
  for(let tier=0;tier<=5;tier++)for(const d of [1,6,11.9]){
    const {g,u,v,preview,cast,step,actual}=duel(tier,d)
    const {plan,hit}=preview()
    assert.equal(hit.bolts,tier+1)
    assert.equal(hit.hits.length,tier+2)
    assert.equal(hit.label,'Stun in 0.3s')
    assert.equal(plan.target,v)
    assert.ok(cast())
    assert.equal(u.vault.bolts,hit.bolts)
    step(8)
    assert.ok(!(v.stun>g.time))
    step()
    assert.ok(v.stun>g.time)
    assert.equal(g.time,plan.at)
    close(dist(plan.impact,u),0)
    step(41)
    assert.deepEqual(actual,hit.hits.slice(1).map(h=>[h.at,h.power]))
    close(hit.remaining,v.hp)
  }
})

test('a moving target shares one approach with tower warnings, the held gesture and the queued cast',()=>{
  for(const wait of [0,6,12]){
    const {g,u,v,preview,cast,step,actual}=duel(5,8,3,wait)
    const {plan,hit}=preview(),path=skillPath(g)
    assert.equal(hit.label,'Stun in '+(.3+wait/30).toFixed(1)+'s')
    assert.ok(plan.impact.y>v.y)
    assert.ok(path.returns)
    assert.deepEqual(path.end,plan.impact)
    assert.ok(cast())
    assert.equal(!!g.input.bufferedSkill,!!wait)
    step(wait)
    for(const point of path.steps){
      step()
      close(dist(point,u),0)
    }
    assert.equal(g.time,plan.at)
    step(42)
    assert.deepEqual(actual,hit.hits.slice(1).map(h=>[h.at,h.power]))
    close(hit.remaining,v.hp)
  }
})

test('an expiring Winds buff uses the tier at takeoff, before the landing buff',()=>{
  const {u,g,preview,cast,step,actual}=duel(0,7,0,6)
  u.bonus.speed=20-u.baseSpeed
  u.winds=g.time+.21
  assert.equal(preview().hit.bolts,2)
  u.winds=g.time+.2
  const {hit}=preview()
  assert.equal(hit.bolts,1)
  assert.ok(cast())
  step(6)
  assert.equal(u.vault.bolts,1)
  step(45)
  assert.equal(actual.length,1)
})

test('Vaulting Shot distinguishes Shroud, control resistance, shield absorption and physical immunity',()=>{
  for(const key of ['shroud','late','stun','shield','guard','immune','partial','lethal']){
    const {g,u,v,preview,cast,step,actual}=duel(5,8)
    if(key==='shroud')v.shroud=g.time+.31
    if(key==='late')v.shroud=g.time+.3
    if(key==='stun')v.indomitable=g.time+.5
    if(key==='shield')Object.assign(v,{shield:2000,shieldUntil:22})
    if(key==='guard')g.practice.guard.add(v)
    if(key==='immune')v.immune=g.time+2
    if(key==='partial')v.immune=g.time+.9
    if(key==='lethal')v.hp=10
    const before=[g.seed,u.mana,v.hp,v.shroud,v.shield,u.cd[2]]
    const {hit}=preview()
    assert.deepEqual([g.seed,u.mana,v.hp,v.shroud,v.shield,u.cd[2]],before)
    if(key==='shroud')assert.equal(hit.hint,'Shroud · No bolts')
    else if(key==='stun')assert.match(hit.label,/No stun/)
    else if(key==='shield')assert.match(hit.hint,/Shielded/)
    else if(key==='immune'||key==='guard')assert.match(hit.hint,/Immune/)
    else if(key==='lethal')assert.match(hit.hint,/KO/)
    else assert.match(hit.hint,/ HP/)
    assert.ok(cast())
    step(9)
    assert.equal(v.stun>g.time,!['shroud','stun'].includes(key))
    step(36)
    if(key==='shroud')assert.equal(actual.length,0)
    else close(hit.remaining,v.hp)
    if(key==='shield')close(hit.absorbed,2000-v.shield)
  }
})

test('invalid, canceled and walk-to-cast gestures never display a volley',()=>{
  const {g,u,v,hidden,preview}=duel()
  for(const [obj,key,value] of [
    [g.input,'preview',null],[g.input,'cancel',true],[g.input,'castError','Target lost'],
    [g.input,'skillIndicator',{approach:2}],[g.input,'castTarget',null],[g.input,'shape',shape(u.hero,0)],
    [v,'retired',true],[v,'hp',0],[v,'invulnerable',21],[v,'untargetableUntil',21],
    [u,'mana',0],[u,'stun',21],[u.cd,2,21],[u.ranks,2,0],[g,'replay',{}],[g,'winner',0]
  ]){
    const old=obj[key]
    obj[key]=value
    assert.equal(preview().hit,undefined,key)
    obj[key]=old
  }
  hidden.add(v)
  assert.equal(preview().hit,undefined)
})

test('queued aim warns when visible steps take the target outside reach, without spending anything',()=>{
  const {g,u,v,preview}=duel(0,11.8,5,12)
  // Keep the outward stride clear of the river bank.
  u.x-=4
  v.x-=4
  Object.assign(v.observed,{x:v.x,dx:1,dy:0})
  assert.equal(preview().hit.hint,'Out of range at release')
  assert.equal(skillPath(g),undefined)
  g.settings.leadAim=false
  assert.equal(preview().hit.bolts,1)
  assert.equal(u.cd[2],0)
})

test('the remaining HP preview includes a regeneration tick between bolts',()=>{
  const {g,v,preview,cast,step,actual}=duel(1,6)
  g.time=24+5/30
  const {hit}=preview()
  assert.ok(hit.hits[1].at<=25&&hit.hits[2].at>25)
  assert.ok(cast())
  step(45)
  assert.equal(actual.length,2)
  close(hit.remaining,v.hp)
})

test('Vault follows a visible cloud through queued takeoff, contact and a forced landing over a wall',()=>{
  for(const lead of [true,false])for(const [gap,wait,age,y] of [[6,6,.4,50],[3,0,.65,42]]){
    const {g,u,v,preview,cast,step,actual}=duel(5,gap,0,wait)
    g.settings.leadAim=lead
    v.y=u.y=y
    v.recall=g.time+5
    assert.ok(rideNimbus(v,g.time-age))
    const saved=structuredClone(v.nimbus)
    const {plan,hit}=preview()
    assert.deepEqual(skillPath(g).end,plan.impact)
    assert.deepEqual(v.nimbus,saved)
    assert.ok(dist(v,plan.impact)>3)
    assert.ok(cast())
    step(wait)
    for(const point of plan.steps){
      step()
      close(dist(point,u),0)
    }
    assert.equal(g.time,plan.at)
    assert.ok(!v.nimbus&&v.stun>g.time)
    if(y===42)assert.ok(dist(v,plan.impact)>.5)
    step(50)
    assert.deepEqual(actual,hit.hits.slice(1).map(h=>[h.at,h.power]))
    close(hit.remaining,v.hp)
  }
})

test('a missed takeoff and a broken approach have different cooldown costs',()=>{
  for(const wait of [0,6]){
    const {g,u,v,preview,cast,step,actual,hidden}=duel(5,11,0,wait)
    v.recall=g.time+5
    rideNimbus(v,g.time-.65)
    hidden.add(v)
    assert.equal(preview().plan,undefined)
    hidden.clear()
    const {hit}=preview()
    assert.equal(hit.hint,wait?'Out of range at release':'Lock breaks before contact')
    assert.equal(hit.remaining,undefined)
    assert.equal(skillPath(g),undefined)
    assert.ok(cast())
    step(wait+12)
    assert.equal(u.cd[2]>g.time,!wait)
    assert.ok(!u.vault&&v.nimbus&&!v.stun)
    assert.deepEqual(actual,[])
  }
})

test('a control-immune cloud can escape the whole volley or be stopped by a shielded bolt',()=>{
  for(const age of [0,.65]){
    const {g,v,preview,cast,step,actual}=duel(5,3)
    Object.assign(v,{recall:g.time+5,indomitable:30,shield:1500,shieldUntil:30})
    rideNimbus(v,g.time-age)
    const {hit}=preview()
    assert.match(hit.label,/No stun/)
    assert.equal(hit.hint,age?'No bolts before landing':'6 bolts · Shielded')
    assert.ok(cast())
    step(50)
    assert.equal(actual.length,age?0:6)
    assert.deepEqual(actual,hit.hits.slice(1).map(h=>[h.at,h.power]))
    assert.equal(!!v.nimbus,!!age)
    assert.equal(v.hp,5000)
  }
})
