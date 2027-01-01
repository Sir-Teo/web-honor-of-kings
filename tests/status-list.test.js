import {chill} from '../web/zhaojun.js'
import {attackPenalty} from '../web/attack-speed.js'
import {clearSlows} from '../web/traits.js'
import {capeTick} from '../web/blazing-cape.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes,skillImage} from '../web/heroes.js'
import {statusList} from '../web/status-list.js'
import {heroWalkSpeed} from '../web/movement.js'
import {items,indexOf,purchase} from '../web/equipment.js'
import {castDaji,captivatePenalty} from '../web/daji.js'
import {activateRoam,roamTick} from '../web/roaming.js'
import {startHunt,huntTick} from '../web/hunting.js'
import {chargeImpact} from '../web/arthur.js'
import {resetDefense} from '../web/defense-items.js'

const hero=id=>heroes.find(h=>h.id===id)
const find=(g,key)=>statusList(g).find(e=>e.key===key)
function check(entries){
  assert.equal(new Set(entries.map(e=>e.key)).size,entries.length)
  for(const e of entries){
    assert.ok(e.name&&e.label&&e.detail,e.key)
    assert.ok(existsSync('web/'+e.icon),e.icon)
    assert.ok(e.end==null||Number.isFinite(e.end),e.key)
  }
}

test('Smite Aura speed and slow count down in tenths through their last tick',()=>{
  const g=new Match(heroes[0])
  for(const [key,amount] of [['smiteSpeed','+30%'],['smiteSlow','−30%']]){
    g.player[key]=62
    for(let ticks=60;ticks>=1;ticks--){
      g.time=(62*30-ticks)/30
      assert.equal(find(g,key).label,amount+' speed · '+Math.ceil(ticks/3)/10+'s')
    }
    g.time=62
    assert.equal(find(g,key),undefined)
  }
})

test('Chill shows the movement and attack penalties on a shared, resistible timer',()=>{
  const g=new Match(hero(166)),p=g.player
  p.boots=1422
  g.time=31
  chill({level:8},p,g.time)
  assert.equal(find(g,'chill').label,'Chill 1.5s')
  assert.equal(find(g,'chill').timer,'1.5s')
  assert.match(find(g,'chill').detail,/Movement speed −25%.*Attack speed −39%/)
  g.time+=.75
  assert.match(find(g,'chill').detail,/Movement speed −12.5%.*Attack speed −19.5%/)
  assert.equal(attackPenalty(p,g.time),.195)
  chill({level:1},p,g.time)
  assert.equal(attackPenalty(p,g.time),.25)
  assert.equal(find(g,'chill').end,g.time+1.5)
  clearSlows(p)
  assert.equal(attackPenalty(p,g.time),0)
  assert.equal(find(g,'chill'),undefined)
})

test('each hero has a source image for every skill and valid starting effects',()=>{
  for(const h of heroes){
    for(const i of [0,1,2])assert.ok(existsSync('web/'+skillImage(h,i)))
    const g=new Match(h)
    check(statusList(g))
    for(const key of ['azure','crimson','wounded','stormUntil','primalUntil','reign','baseGuardUntil',
      'dread','chill','dewUntil','recoverUntil','smiteSpeed','tempestUntil','purgeUntil','traceUntil',
      'counterUntil','manaShieldUntil','skyUntil','weakenedUntil','frostEnd','blazeUntil'])g.player[key]=8
    Object.assign(g.player,{chillStacks:1,tempestCount:3,purgeStacks:2,blaze:5})
    check(statusList(g))
  }
})

test('Captivate reflects actual hits, reduction per stack, refresh and expiration',()=>{
  const g=new Match(hero(166)),p=g.player,daji=g.heroes[5]
  Object.assign(daji,{hero:hero(109),level:15})
  for(let i=0;i<4;i++){
    g.time++
    castDaji(g,daji,0,{start:daji,v:{x:1,y:0},hit:()=>true})
    g.dajiShots.pop().impact(p)
    const effect=find(g,'captivated')
    assert.ok(effect.negative)
    assert.equal(effect.name,'Daji · Captivate')
    assert.ok(effect.detail.startsWith(Math.min(i+1,3)+'/3 · −'+captivatePenalty(p,g.time)+' magic defense.'))
    assert.match(effect.detail,/Each stack removes 72 magic defense/)
    assert.equal(effect.label,'Captivate −'+captivatePenalty(p,g.time)+' · 3s')
    assert.equal(effect.end,g.time+3)
  }
  assert.equal(captivatePenalty(p,g.time),216)
  g.time+=3
  assert.equal(find(g,'captivated'),undefined)
})

test('Rage and Chastising Shot descriptions follow stack count, level and expiry',()=>{
  for(const [id,key,fields,expected] of [
    [129,'rage',{rageEnd:5,rage:4},['4/6 · +60 physical attack','4/6 · +116 physical attack']],
    [169,'shot',{chastiseUntil:5,chastise:3},['3/3 · +6% attack speed','3/3 · +12% attack speed']]
  ]){
    const g=new Match(hero(id))
    Object.assign(g.player,fields)
    for(const [index,level] of [1,15].entries()){
      g.player.level=level
      assert.ok(find(g,key).detail.startsWith(expected[index]))
    }
    g.time=5
    assert.equal(find(g,key),undefined)
  }
})

test('equipment uses the owned upgrade and enemy debuffs never inspect a hidden inventory',()=>{
  const g=new Match(hero(169)),p=g.player
  const id=indexOf(1156)
  p.bag.push(id)
  Object.assign(p,{daybreakUntil:2,maimSlow:3,imperil:3,weakenedUntil:2,weakness:.125})
  for(const e of g.heroes.slice(5))Object.defineProperty(e,'bag',{get(){throw Error('enemy inventory queried')}})
  check(statusList(g))
  assert.equal(find(g,'daybreakUntil').icon,items[id].icon)
  assert.match(find(g,'imperil').name,/or/)
  assert.match(find(g,'weakenedUntil').detail,/12\.5%/)
  g.time=2
  assert.equal(find(g,'daybreakUntil'),undefined)
  assert.equal(find(g,'maimSlow').negative,true)
})

test('equipment tooltips isolate the active effect while shop notes retain both abilities',()=>{
  const g=new Match(hero(169)),p=g.player
  p.iceBarrier=100
  for(const [key,id,power,other] of [
    ['bloodUntil',1328,'40% max HP','Apoplexy'],
    ['bloodUntil',1350,'50% max HP','Apoplexy'],
    ['skyUntil',11311,'30%','Maim'],
    ['skyUntil',1157,'35%','Maim'],
    ['daybreakUntil',1141,'20% movement speed','Precision'],
    ['daybreakUntil',1156,'hit a second enemy','Precision'],
    ['iceUntil',1341,'10% max HP shield','Impact'],
    ['iceUntil',1351,'10% max HP shield','Impact']
  ]){
    p.bag=[indexOf(id)]
    p[key]=5
    const item=items[p.bag[0]],effect=find(g,key)
    assert.equal(effect.icon,item.icon)
    assert.ok(effect.detail.includes(power))
    assert.ok(!effect.detail.includes(other))
    assert.ok(item.note.includes(other)&&item.note.includes(effect.detail))
  }
})

test('attack bonuses show the current buff without purchase stats or passive hit damage',()=>{
  const g=new Match(hero(112))
  Object.assign(g.player,{stormStrike:3,excaliburUntil:5,excaliburStacks:2})
  const storm=find(g,'stormStrike'),blade=find(g,'excalibur')
  assert.match(storm.detail,/20% attack speed/)
  assert.doesNotMatch(storm.detail,/Attack \+/)
  assert.match(blade.detail,/30% magic attack/)
  assert.doesNotMatch(blade.detail,/Precision/)
  assert.match(items[indexOf(1728)].note,/Precision/)
})

test('stacked effects keep distinct keys and retain their own clocks',()=>{
  const g=new Match(hero(169)),p=g.player
  Object.assign(p,{sharedDewUntil:3,dewUntil:5,mark:{left:3,until:4}})
  const a=find(g,'mark')
  p.mark.left--
  assert.notEqual(a.label,find(g,'mark').label)
  assert.ok(find(g,'mark').negative)
  assert.deepEqual(statusList(g).map(e=>e.end),[4,5,3])
  g.time=4
  assert.deepEqual(statusList(g).map(e=>e.label),['Dew 1s'])
})

test('Rescue shows the remaining shield and keeps the source item across a swap',()=>{
  const g=new Match(hero(169)),[p,a]=g.heroes
  Object.assign(a,{gold:10000,x:p.x,y:p.y})
  assert.ok(purchase(a,indexOf(1721)))
  assert.ok(activateRoam(g,a))
  assert.ok(purchase(a,indexOf(1737)))
  const shield=find(g,'rescue')
  assert.equal(shield.icon,items[indexOf(1721)].icon)
  assert.equal(shield.end,4)
  g.hurt(g.heroes[5],p,100,false,true)
  assert.equal(find(g,'rescue').label,'Rescue · '+Math.ceil(p.rescue)+' shield')
  assert.notEqual(find(g,'rescue').label,shield.label)
  g.hurt(g.heroes[5],p,p.rescue,false,true)
  assert.equal(find(g,'rescue'),undefined)
})

test('Starburst shows the same remaining pulses at both ends until the link breaks',()=>{
  const g=new Match(hero(169)),[p,a]=g.heroes
  Object.assign(a,{gold:10000,x:p.x,y:p.y})
  p.hp=200
  assert.ok(purchase(a,indexOf(1725)))
  assert.ok(activateRoam(g,a))
  g.time=1.5
  roamTick(g,0)
  const effect=find(g,'starburst')
  assert.equal(effect.end,5)
  assert.equal(effect.label,'Starburst ×7')
  assert.equal(effect.icon,items[indexOf(1725)].icon)
  assert.deepEqual(effect,find({...g,player:a},'starburst'))
  p.x+=18
  roamTick(g,0)
  assert.equal(find(g,'starburst'),undefined)
})

test('Holy Mark, Crimson slow, true damage and Hunter can end independently',()=>{
  const g=new Match(hero(169)),p=g.player,enemy=g.heroes[5]
  enemy.hero=hero(166)
  chargeImpact(g,enemy,p)
  assert.equal(find(g,'holyMark').end,5)
  Object.assign(p,{chill:2,chillStacks:2,burn:{next:.8,left:2}})
  Object.assign(enemy,{common:'smite',gold:5000})
  assert.ok(purchase(enemy,indexOf(1533)))
  startHunt(g,enemy,p)
  check(statusList(g))
  assert.equal(find(g,'crimsonSlow').end,2)
  assert.equal(find(g,'crimsonBurn').end,1.8)
  assert.equal(find(g,'huntBurn').end,2)
  g.time=1
  huntTick(g,p)
  assert.equal(find(g,'huntBurn').label,'Hunt ×2')
  g.time=2
  huntTick(g,p)
  assert.equal(find(g,'huntBurn'),undefined)
  assert.equal(find(g,'crimsonSlow'),undefined)
  assert.equal(find(g,'crimsonBurn'),undefined)
  assert.equal(find(g,'holyMark').negative,true)
  g.time=5
  assert.equal(find(g,'holyMark'),undefined)
})

test('Lu Bu shows both leap phases and keeps a previous arena during unlimited Practice',()=>{
  const h=hero(123),g=new Match(h,{},null,heroes,null,undefined,null,hero(166))
  const p=g.player
  g.practice.unlimited.add(p)
  const advance=count=>{for(let i=0;i<count;i++)g.tick(1/30)}
  const leap=()=>g.cast(p,2,{x:1,y:0,distance:2})
  assert.ok(leap())
  const prep=find(g,'leap')
  assert.equal(prep.icon,skillImage(h,2))
  assert.equal(prep.label,'Takeoff in 0.6s')
  advance(17)
  assert.equal(find(g,'leap').timer,'0.1s')
  advance(1)
  assert.equal(find(g,'leap').label,'Landing in 0.9s')
  advance(27)
  assert.equal(find(g,'leap'),undefined)
  const ring=find(g,'arena')
  assert.equal(ring.end,p.arena.until)
  advance(20)
  assert.ok(leap())
  advance(18)
  assert.equal(find(g,'arena').end,ring.end)
  assert.equal(find(g,'leap').timer,'0.9s')
  check(statusList(g))
  advance(27)
  assert.equal(find(g,'leap'),undefined)
  assert.ok(find(g,'arena').end>ring.end)
})

test("Lian Po's protection, full speed bonus and heavy strike are separate effects",()=>{
  const g=new Match(hero(105)),p=g.player
  assert.equal(find(g,'spirit'),undefined)
  p.spirit=50
  assert.equal(find(g,'spirit').label,'Damage −10%')
  assert.equal(find(g,'spirit').icon,'assets/status-10501.png')
  assert.equal(find(g,'heavy'),undefined)
  Object.assign(p,{level:4,ranks:[1,2,1],spirit:100,ramHits:2,tremor:{stage:1}})
  check(statusList(g))
  assert.deepEqual(find(g,'spirit').label,['Damage −20%','Attack speed +30%'])
  assert.match(find(g,'heavy').name,/Burst Ram/)
  assert.ok(find(g,'tremor'))
  p.spirit=90
  assert.equal(find(g,'spirit').label,'Damage −18%')
  p.spirit=0
  assert.equal(find(g,'spirit'),undefined)
  assert.ok(find(g,'heavy'))
  p.ranks[0]=0
  assert.equal(find(g,'heavy'),undefined)
})

test('Imperil identifies the most recent item hit and shows the effective healing rate',()=>{
  const g=new Match(hero(166)),p=g.player
  const [cape,staff,blade]=g.heroes.slice(5,8)
  Object.assign(p,{x:50,y:50,hp:30000,max:30000,invulnerable:0})
  for(const [u,id] of [[cape,1331],[staff,12211],[blade,11210]]){
    Object.assign(u,{x:52,y:50,gold:5000})
    assert.ok(purchase(u,indexOf(id)))
  }
  function verify(id,rate){
    const info=find(g,'imperil'),item=items[indexOf(id)]
    assert.equal(info.icon,item.icon)
    assert.equal(info.name,item.name)
    assert.ok(info.detail.includes(rate+'% of normal'))
    assert.equal(info.end,g.time+2.5)
  }
  g.time=30
  capeTick(g,cape,1)
  verify(1331,65)
  g.time=31
  p.wounded=32
  g.hurt(staff,p,100,true,false,false,staff.hero.skills[0][0])
  verify(12211,10)
  assert.match(find(g,'imperil').detail,/takes priority/)
  g.time=32
  g.hurt(blade,p,100)
  Object.defineProperty(blade,'bag',{get(){throw Error('read inventory after hit')}})
  verify(11210,65)
  resetDefense(p)
  assert.equal(p.imperilItem,null)
  assert.equal(find(g,'imperil'),undefined)
})

test('charge labels stay on the exact percentage boundary after fractional ticks',()=>{
  for(const id of [174,538]){
    const g=new Match(hero(id)),p=g.player
    const key=id===174?'oak':'chargeLevel'
    const start=g.time=40
    if(id===174)p.oak={start,rate:1.2,release:start+.66/1.2}
    else p.chargingAt=start
    const ticks=id===174?15:18
    for(let i=0;i<ticks;i++)g.time+=1/30
    assert.deepEqual(find(g,key).label,id===174?'Oak Bolt 90%':['Charge 40%','Auto in 2.4s'])
    if(id===538){
      assert.equal(find(g,key).timer,'40%')
      g.time=start+1.5
      assert.equal(find(g,key).timer,'1.5s')
      g.time=start+2.999
      assert.equal(find(g,key).timer,'0.1s')
    }
    p.oak=p.chargingAt=null
    assert.equal(find(g,key),undefined)
  }
})

test('nearby ally auras show the actual shared stats and disappear outside the aura',()=>{
  for(const [id,label,detail] of [
    [1714,'Defense +18',/0.2% max HP/],[1711,'Attack speed +6%',/4.5% cooldown reduction/],
    [1724,'Defense +33',/0.3% max HP/],[1721,'Attack speed +10%',/7.5% cooldown reduction/]
  ]){
    const g=new Match(hero(166)),p=g.player,a=g.heroes[1]
    Object.assign(a,{x:p.x,y:p.y,gold:5000})
    assert.ok(purchase(a,indexOf(id)))
    roamTick(g,0)
    const entry=find(g,'sharedAura')
    check([entry])
    assert.equal(entry.label,label)
    assert.match(entry.detail,detail)
    a.x+=9
    g.time+=.4
    roamTick(g,0)
    assert.equal(find(g,'sharedAura').label,label)
    g.time+=.1
    roamTick(g,0)
    assert.equal(find(g,'sharedAura'),undefined)
  }
})

test('Shadow proximity warnings count down in tenths without an early zero',()=>{
  const g=new Match(hero(153))
  for(const start of [64,158]){
    Object.assign(g.player,{hiddenUntil:60,detected:start/30})
    for(let tick=0;tick<90;tick++){
      g.time=(start+tick)/30
      const expected=(Math.ceil((90-tick)/3)/10).toFixed(1)+'s'
      assert.equal(find(g,'warning').label,'Revealed in '+expected)
      assert.equal(find(g,'warning').timer,expected)
    }
  }
})

test('Frozen Heart countdown drops on the same ticks as other timed effects',()=>{
  const g=new Match(hero(152))
  Object.assign(g.player,{shield:0,combatUntil:154/30})
  for(let tick=4;tick<154;tick++){
    g.time=tick/30
    assert.equal(find(g,'heart').label[0],'Shield in '+Math.ceil((154-tick)/30)+'s')
  }
})

test('Sling counts down to detonation in both badge layouts and tracks the spent stun',()=>{
  const g=new Match(hero(174))
  Object.assign(g.player,{max:5000,hp:4000,daggerSlowAt:0,daggerSlow:.75,
    dagger:{until:1,base:140,rate:.125}})
  g.time=10/30
  const badge=find(g,'dagger')
  assert.equal(badge.label,'Sling 0.7s')
  assert.equal(badge.timer,'0.7s')
  assert.match(badge.detail,/next hit can stun/)
  assert.match(badge.detail,/Slow now 90%/)
  assert.match(badge.detail,/265 physical damage before defenses/)
  g.player.hp=4800
  g.player.dagger.triggered=true
  g.time=29/30
  const spent=find(g,'dagger')
  assert.equal(spent.timer,'0.03s')
  assert.match(spent.detail,/spent its stun/)
  assert.doesNotMatch(spent.detail,/Slow now/)
  assert.match(spent.detail,/165 physical damage before defenses/)
  g.time=1
  assert.ok(!find(g,'dagger'))
})

test('equipment shields show remaining absorption and tenths, retaining Mana Shield speed when broken',()=>{
  const g=new Match(hero(118)),p=g.player
  Object.assign(p,{lightUntil:3,iceUntil:3,manaShieldUntil:3,lightShield:94.4,iceBarrier:180,manaShield:25})
  g.time=3-1/30
  for(const [key,label,n] of [['lightUntil','Firstlight',95],['iceUntil','Ice Armor',180],['manaShieldUntil','Mana Shield',25]]){
    assert.deepEqual(find(g,key).label,[label+' · 0.1s',n+' shield'])
    assert.equal(find(g,key).timer,'0.1s')
  }
  g.hurt(g.heroes[5],p,105,false,true)
  assert.equal(find(g,'lightUntil'),undefined)
  assert.equal(find(g,'iceUntil').label[1],'170 shield')
  g.hurt(g.heroes[5],p,200,false,true)
  assert.equal(find(g,'iceUntil'),undefined)
  assert.equal(find(g,'manaShieldUntil').label[1],'+30% move')
  g.time=3
  assert.equal(find(g,'manaShieldUntil'),undefined)
})

function monkey(){
  const g=new Match(hero(167),{autoAttack:false},null,heroes,null,'Standard',null,hero(152))
  const [u,a]=g.heroes
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(a,{x:43,y:50})
  const step=n=>{while(n-->0)g.tick(1/30)}
  return {g,u,a,step}
}

test('Shroud tracks its 1.5s block and 1s haste independently when Prison lands',()=>{
  for(const block of [true,false]){
    const {g,u,a,step}=monkey()
    if(block)assert.ok(g.cast(a,1,{x:1,y:0,distance:7}))
    step(20)
    assert.ok(g.cast(u,0))
    const tile=()=>find(g,'shroud')
    assert.equal(tile().timer,'1.5s')
    assert.match(tile().detail,/Speed \+40% for 1.0s/)
    step(16)
    assert.equal(!!u.shield,block)
    assert.equal(tile().label,block?'Speed +40% · 0.5s':'Block · 1.0s')
    assert.equal(g.walkSpeed(u),heroWalkSpeed(u,0,.4,1))
    step(14)
    assert.equal(g.walkSpeed(u),heroWalkSpeed(u,0,0,1))
    assert.equal(tile()?.label,block?undefined:'Block · 0.5s')
    if(!block)assert.doesNotMatch(tile().detail,/Speed/)
    step(15)
    assert.ok(!tile())
  }
})

test('the vault timer becomes a fading speed bonus on landing or early cancellation',()=>{
  for(const cancel of [false,true]){
    const {g,u,step}=monkey()
    g.add(1,'minion',{x:u.x+1.7,y:u.y},5000,0,0)
    assert.ok(g.cast(u,1,{x:1,y:0}))
    const tile=()=>find(g,'leapSpeed')
    assert.ok(!tile())
    step(2)
    assert.equal(tile().label,'Vault · 0.5s')
    assert.equal(tile().end,17/30)
    assert.match(tile().detail,/Attack or cast to land early/)
    if(cancel){
      assert.ok(g.cast(u,0))
      assert.equal(tile().timer,'90%')
      assert.ok(find(g,'shroud'))
    }
    step(14)
    if(!cancel)assert.equal(tile().timer,'0.1s')
    step(1)
    assert.ok(!u.leap)
    assert.equal(tile().label,'Speed +45% · 0.5s')
    assert.equal(g.walkSpeed(u),heroWalkSpeed(u,0,(cancel?.4:0)+.9*(u.leapSpeed-g.time),1))
    step(14)
    assert.equal(tile().timer,'3%')
    step(1)
    assert.ok(!tile())
  }
})

test('the aura owner sees the applied bonus and the number of teammates receiving it',()=>{
  for(const [id,label,detail] of [[1714,'Defense +36',/0.4% max HP/],[1721,'Attack speed +20%',/15% cooldown reduction/]]){
    const g=new Match(hero(166)),[p,a,b]=g.heroes
    Object.assign(p,{x:50,y:50,gold:5000})
    Object.assign(a,{x:50,y:58})
    Object.assign(b,{x:50,y:59})
    assert.ok(purchase(p,indexOf(id)))
    roamTick(g,0)
    const entry=find(g,'roamAura')
    check([entry])
    assert.equal(entry.label,label)
    assert.match(entry.detail,detail)
    assert.match(entry.detail,/1 ally receives half/)
    assert.equal(find(g,'sharedAura'),undefined)
    b.y=50
    g.time=.3
    roamTick(g,0)
    assert.match(find(g,'roamAura').detail,/1 ally receives half/)
    g.time=.5
    roamTick(g,0)
    assert.match(find(g,'roamAura').detail,/2 allies receive half/)
    p.hp=0
    roamTick(g,0)
    assert.equal(find(g,'roamAura'),undefined)
  }
})

test('Shadow entry and exit bonuses keep independent timers through a quick reveal',()=>{
  const g=new Match(hero(153)),u=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.shadow(u)
  for(let i=0;i<45;i++)g.tick(1/30)
  assert.equal(find(g,'fadeSpeed').end,6.5)
  assert.equal(find(g,'shadowSpeed'),undefined)
  g.time=2
  g.reveal(u)
  assert.equal(find(g,'fadeSpeed').end,6.5)
  assert.equal(find(g,'shadowSpeed').end,7)
  assert.notEqual(find(g,'fadeSpeed').icon,find(g,'shadowSpeed').icon)
  assert.match(find(g,'fadeSpeed').detail,/15% movement speed/)
  assert.match(find(g,'shadowSpeed').detail,/30% attack speed/)
  g.time=6.5
  assert.equal(find(g,'fadeSpeed'),undefined)
  assert.equal(find(g,'shadowSpeed').end,7)
  g.time=7
  assert.equal(find(g,'shadowSpeed'),undefined)
})
