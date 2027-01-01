import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {preset,bonuses} from '../web/arcana.js'
import {refreshGear,indexOf} from '../web/equipment.js'
import {reportAttributes} from '../web/report-attributes.js'
import {criticalRate,criticalMultiplier} from '../web/attack-limits.js'
import {attackRate,yuSpeed} from '../web/attack-speed.js'
import {yuTier} from '../web/consort-yu.js'
import {lastHitDamage} from '../web/strikes.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b)
function arena(id){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],points:0})
  const v=g.add(1,'minion',{x:52,y:50},30000,0,0)
  return {g,u,v}
}

test('Dian Wei caps a full Outburst at +200% after gear and slow effects',()=>{
  const {g,u,v}=arena(129)
  u.bag=[indexOf(1425)]
  refreshGear(u)
  assert.ok(g.cast(u,1))
  for(let i=0;i<24;i++)g.tick(1/30)
  assert.equal(u.intensity,1)
  assert.equal(attackRate(u,g.time),3)
  g.attack(u,v)
  near(u.next-g.time,1.05/3)
  Object.assign(u,{coldUntil:2,coldAttack:.4})
  near(attackRate(u,g.time),3+(u.baseSpeed+u.bonus.speed)/100-.4)
  near(u.next-g.time,1.05/3)
  near(attackRate(u,4),1+(u.baseSpeed+u.bonus.speed)/100)
})

test('overcapped gear, Consort Yu attack and bolt tiers and Ying conversion use one limit',()=>{
  for(const id of [174,538,169]){
    const {u}=arena(id)
    u.bag=Array(6).fill(indexOf(1136))
    refreshGear(u)
    assert.ok(u.bonus.speed>=210)
    near(u.interval,(id===169?.95:1)/3)
    assert.equal(attackRate(u,0),3)
    if(id===174){
      assert.equal(yuSpeed(u,0),2)
      assert.equal(yuTier(u,0),5)
    }
    if(id===538){
      Object.assign(u,{stacks:2,willUntil:2})
      assert.equal(attackRate(u,0),2)
      assert.equal(attackRate(u,2),3)
    }
  }
})

test('each hero uses the actor critical rate and damage before Arcana and equipment',()=>{
  for(const hero of heroes){
    const {u}=arena(hero.id),special=hero.id===167
    const chance=special?20:0,damage=special?150:185
    assert.equal(criticalRate(u),chance)
    near(criticalMultiplier(u),damage/100)
    const rows=Object.fromEntries(reportAttributes(u).map(([key,base,build])=>[key,[base,build]]))
    assert.deepEqual(rows['Critical damage'],[damage+'%',damage+'%'])
    assert.deepEqual(rows['Critical rate'],[chance+'%',chance+'%'])
    u.bonus.critDamage=36
    near(criticalMultiplier(u),(damage+36)/100)
  }
})

test('gear and Unparalleled stop at 250% on ordinary heroes while Wukong starts at 150%',()=>{
  for(const id of [169,167]){
    const {g,u,v}=arena(id)
    u.bag=[1133,1136,1134,1161,1136,1136].map(indexOf)
    u.arcana=preset('Critical')
    u.arcanaStats=bonuses(u.arcana)
    refreshGear(u)
    assert.equal(u.bonus.critDamage,86)
    assert.equal(criticalRate(u),100)
    const multiplier=id===167?2.36:2.5
    near(criticalMultiplier(u),multiplier)
    const report=Object.fromEntries(reportAttributes(u).map(([k,a,b])=>[k,[a,b]]))
    assert.deepEqual(report['Critical rate'],[id===167?'20%':'0%','100%'])
    assert.deepEqual(report['Critical damage'],id===167?['150%','236%']:['185%','250%'])
    g.attack(u,v)
    const shot=g.shots.find(s=>s.u===u)
    assert.ok(shot.critical)
    near(shot.damage,u.atk*multiplier)
  }
})

for(const n of [1,2,3])test('Spear Will '+n+' counts critical contacts and preserves the preview',()=>{
  const {g,u,v}=arena(538)
  Object.assign(u,{critCharge:35,stacks:n,willUntil:5,ripper:true})
  Object.assign(u.bonus,{crit:n===3?130:45,critDamage:86})
  const predicted=lastHitDamage(g,v)
  assert.equal(u.critCharge,35)
  assert.equal(lastHitDamage(g,v),predicted)
  g.attack(u,v)
  for(let i=0;i<=[0,23,24,30][n];i++)g.tick(1/30)
  near(v.max-v.hp,predicted)
  near(u.critCharge,[0,15,70,35][n])
  assert.ok(u.stormStrike>g.time)
  assert.ok(g.fx.some(f=>f.target===v&&f.key==='physicalCrit'))
})

test('a tower does not spend or advance Spear Will critical charge',()=>{
  const {g,u}=arena(538)
  const tower=g.defenses.find(d=>d.team===1&&d.tier===3)
  Object.assign(u,{x:tower.x-1,y:tower.y,critCharge:80,stacks:1,willUntil:5,ripper:true})
  u.bonus.crit=100
  g.attack(u,tower)
  for(let i=0;i<19;i++)g.tick(1/30)
  assert.ok(tower.hp<tower.max)
  assert.equal(u.critCharge,80)
  assert.ok(!u.stormStrike)
})

test('continuous 30 Hz attacks stay within one tick of the shown rate for ten seconds',()=>{
  for(const [id,speed,distance,expected] of [[166,0,2,10],[166,72,2,18],[166,200,2,30],
    [537,200,2,34],[537,200,5,30],[538,80,2,18]]){
    const {g,u,v}=arena(id)
    Object.assign(u,{baseSpeed:0,bonus:{speed}})
    v.x=u.x+distance
    v.hp=v.max=1e7
    g.input.attack=true
    let count=0,contacts=0
    const step=()=>{
      const hp=v.hp
      g.tick(1/30)
      if(v.hp<hp)contacts++
    }
    let due=1/30
    for(let i=0;i<300;i++){
      step()
      if(u.attackAt!==g.time)continue
      const interval=1/(1+speed/100)*(id===537&&distance===2?(count%3?.925:.85):1)
      assert.ok(g.time>=due-1e-8&&g.time<=due+1/30+1e-8,id+' '+speed+' at '+g.time+' due '+due)
      due+=interval
      near(u.next,due)
      count++
    }
    assert.equal(count,expected,id+' '+speed+' distance '+distance)
    // Let a final punch or projectile finish after releasing attack.
    g.input.attack=false
    for(let i=0;i<22;i++)step()
    assert.equal(contacts,count,id+' contacts at '+speed+' distance '+distance)
  }
})

test('stopping, changing target, reviving or resetting an attack cannot bank a shorter cooldown',()=>{
  for(const change of ['delay','target','life','respawn','reset','lock']){
    const {g,u,v}=arena(166)
    Object.assign(u,{baseSpeed:0,bonus:{speed:170}})
    g.attack(u,v)
    for(let i=0;i<12;i++)g.tick(1/30)
    if(change==='delay')g.tick(1/30)
    if(change==='life')u.life++
    if(change==='respawn')v.life++
    if(change==='reset')u.next=g.time-.01
    if(change==='lock')u.busy=g.time
    g.attack(u,change==='target'?g.add(1,'minion',{x:51,y:50},4000,0,0):v)
    near(u.next,g.time+1/2.7)
  }
})

test('a speed buff affects only the new swing while preserving the previous scheduled deadline',()=>{
  const {g,u,v}=arena(166)
  Object.assign(u,{baseSpeed:0,bonus:{speed:72}})
  g.attack(u,v)
  const due=u.next
  for(let i=0;i<18;i++)g.tick(1/30)
  u.bonus.speed=100
  g.attack(u,v)
  near(u.next,due+1/2)
  assert.equal(u.attackAt,g.time)
  assert.ok(g.shots[0].meleeAt>g.time&&g.shots[0].meleeAt<u.next)
})

test('a one-second repeat is ready on tick 30 for held, tapped and automatic attacks',()=>{
  for(const input of ['hold','tap','automatic']){
    const {g,u}=arena(166)
    g.settings.autoAttack=input==='automatic'
    for(let i=1;i<=91;i++){
      g.input.attack=input==='hold'||input==='tap'&&i%30===1
      g.input.attackPressed=input==='tap'&&g.input.attack
      g.tick(1/30)
      assert.equal(u.attackAt===g.time,i%30===1,input+' tick '+i)
    }
  }
})

test('moving through one, two or three attacks per second loses only the scaled contact time of each clip',()=>{
  for(const id of [166,109])for(const swings of [1,2,3]){
    const {g,u,v}=arena(id)
    u.baseSpeed=0
    u.bonus.speed=(swings-1)*100
    u.x=48
    g.input.move={x:1,y:0}
    g.input.attack=true
    let started=0
    for(let i=0;i<30;i++){
      v.x=u.x+1.5
      g.tick(1/30)
      if(u.attackAt===g.time)started++
    }
    assert.equal(started,swings)
    // Arthur and Daji each hold for 200 ms total across all swings.
    near(u.x-48,u.speed*.8)
  }
})
