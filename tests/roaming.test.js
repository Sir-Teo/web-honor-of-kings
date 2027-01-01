import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {indexOf,purchase,quote,replaceGear,sell,teamPickups} from '../web/equipment.js'
import {activateRoam,roamCooldown,roamDuration,roamTick,pickupRemaining,nearbyGold} from '../web/roaming.js'
import {monsterReward} from '../web/hunting.js'

function setup(id){
  const g=new Match(heroes.find(h=>h.id===184))
  const [p,a]=g.heroes,e=g.heroes.find(h=>h.team===1)
  for(const h of [p,a,e])Object.assign(h,{x:50,y:50,gold:10000})
  assert.ok(purchase(p,indexOf(id)))
  const at=t=>{g.time=t;roamTick(g,0)}
  at(0)
  return {g,p,a,e,at}
}

test('shared buttons unlock and Starburst restores its charge on the displayed tick',()=>{
  for(const [id,start] of [[1724,13565],[1753,12665],[1747,13865]]){
    const {g,p,at}=setup(id)
    at(start/30)
    assert.ok(activateRoam(g,p))
    if(id===1747){
      at((start+150)/30)
      assert.ok(activateRoam(g,p))
      assert.equal(p.stars,0)
    }
    at(15364/30)
    assert.equal(activateRoam(g,p),false)
    at(15365/30)
    assert.equal(roamCooldown(g,p),0)
    if(id===1747)assert.equal(p.stars,1)
    assert.ok(activateRoam(g,p))
  }
})

test('Guardian shares half defenses and stops on separation or sale',()=>{
  const {p,a,at}=setup(1714)
  assert.equal(p.auraDefense,36)
  assert.equal(a.auraDefense,18)
  a.x+=9;at(1)
  assert.equal(a.auraDefense,0)
  sell(p,0);at(2)
  assert.equal(p.auraDefense,0)
})

test('Agility aura cuts cooldowns and restores mana without stacking',()=>{
  const {g,p,a}=setup(1721)
  assert.ok(purchase(a,indexOf(1711)))
  p.mana=0;roamTick(g,5)
  assert.equal(p.mana,15)
  assert.equal(a.roam,undefined)
  assert.equal(a.auraSpeed,10)
  assert.equal(p.auraSpeed,20)
  assert.equal(g.cooldown(p,0),p.hero.skills[0][1]*.85)
})

test('Rescue shields coexist and switching keeps the team cooldown',()=>{
  const {g,p,a,e,at}=setup(1724)
  a.shield=40
  assert.ok(purchase(a,indexOf(1721)))
  assert.ok(activateRoam(g,p))
  assert.equal(activateRoam(g,a),false)
  g.hurt(e,a,90,false,true)
  assert.equal(a.shield,40)
  assert.equal(a.rescue,240+p.max*.1-90)
  assert.ok(purchase(p,indexOf(1753)))
  assert.equal(quote(p,indexOf(1724)).swapWait,300)
  assert.equal(roamCooldown(g,p),60)
  assert.equal(roamDuration(g,p),60)
  at(4);assert.equal(a.rescue,0)
  at(300);assert.equal(quote(p,indexOf(1724)).cost,0)
  assert.equal(quote(p,indexOf(1721)).allowed,false)
})

test('Starburst fails without an ally, breaks at distance and recharges',()=>{
  const {g,p,a,at}=setup(1747)
  a.x=80
  assert.equal(activateRoam(g,p),false)
  a.x=50;p.hp=a.hp=200;p.mana=0
  assert.ok(activateRoam(g,p))
  at(.5);assert.ok(a.hp>200&&p.hp>200&&p.mana>0)
  a.x=65;at(1);assert.equal(p.link,null)
  a.x=50;at(5);assert.ok(activateRoam(g,p))
  assert.equal(roamCooldown(g,p),45)
  assert.equal(roamDuration(g,p),50)
  at(50);assert.equal(p.stars,1)
  at(100);assert.equal(p.stars,2)
})

test('Rally ramps up and picks up allies arriving late',()=>{
  const {g,p,a,at}=setup(1753)
  a.x=60;activateRoam(g,p)
  at(1);assert.equal(p.rallyRate,.5)
  assert.ok(!a.rallyUntil)
  a.x=51;at(2);assert.equal(a.rallyRate,1)
  assert.equal(a.rallyUntil,5)
})

test('Mirror Domain reveals stealth and refunds only a complete miss',()=>{
  const {g,p,e,at}=setup(1737)
  e.hiddenUntil=10;e.shield=0
  const hp=e.hp
  assert.ok(activateRoam(g,p))
  assert.equal(g.concealed(e,p.team),false)
  assert.equal(e.mirrorRate,.25)
  at(2);assert.ok(e.hp<hp*.9)
  assert.equal(roamCooldown(g,p),73)
  at(75);e.x=80;activateRoam(g,p)
  at(77);assert.equal(roamCooldown(g,p),16.75)
  assert.equal(roamDuration(g,p),75)
})

test('Guerrilla pays the poorest ally and grants separate monster earnings',()=>{
  const {g,p,a,at}=setup(1701)
  a.gold=0;const gold=p.gold,xp=p.xp
  at(3);assert.equal(a.gold,5);assert.equal(p.xp,xp+5)
  monsterReward(g,a,p,100,100)
  assert.equal(a.gold,105);assert.equal(p.gold,gold+25)
  at(1200);assert.equal(monsterReward(g,p,a,100,100),50)
})

test('Unclaimed minion gold is collected once up to the tier limit',()=>{
  const {g,p,at}=setup(1714)
  const pos={x:70,y:50}
  const m=g.add(1,'minion',pos,1,1,1)
  g.hurt(g.add(0,'minion',pos,1,1,1),m,10)
  assert.equal(g.roaming[0].drops.length,1)
  p.collected=440;p.x=70
  const gold=p.gold
  at(1);at(2)
  assert.equal(p.gold,gold+10)
  assert.equal(g.fx.find(f=>f.text==='+10g')?.curve,'roamGold')
  assert.equal(g.roaming[0].drops.length,0)
})

test('roam bots collect safe coins between fights and ignore expired or guarded pickups',()=>{
  const {g,p,a,e}=setup(1714)
  Object.assign(a,a.spawn)
  Object.assign(e,e.spawn)
  const drops=g.roaming[0].drops
  drops.push({x:48,y:52,gold:21,until:0},{x:47,y:53,gold:24,until:30})
  const coin=drops[1]
  assert.equal(nearbyGold(g,p),coin)
  p.lastFight=g.time
  assert.equal(nearbyGold(g,p),undefined)
  g.time=4
  const tower=g.defenses.find(d=>d.team===1&&d.kind==='tower')
  const {x,y}=tower
  Object.assign(tower,coin)
  assert.equal(nearbyGold(g,p),undefined)
  Object.assign(tower,{x,y})
  p.gold=0
  for(let i=0;i<40&&!p.collected;i++){
    g.bot(p,1/30)
    roamTick(g,1/30)
    g.time+=1/30
  }
  assert.equal(p.collected,24)
  assert.equal(g.roaming[0].drops.length,0)
  p.collected=450
  assert.equal(pickupRemaining(p),0)
  p.gold=10000
  assert.ok(purchase(p,indexOf(1724)))
  assert.equal(pickupRemaining(p),150)
})

test('unclaimed gold is half the actual minion reward, fixed at death and capped at pickup',()=>{
  const {g,p,at}=setup(1714)
  const spot={x:70,y:50}
  const killer=g.add(0,'minion',spot,1,1,1)
  const drop=gold=>{
    const m=g.add(1,'minion',spot,1,1,1)
    m.reward={gold,xp:40}
    g.hurt(killer,m,10)
  }
  drop(35);drop(42);drop(49);drop(91);drop(120)
  assert.deepEqual(g.roaming[0].drops.map(d=>d.gold),[17,21,24,45,60])
  at(29)
  const before=p.gold
  p.x=70
  at(29.5)
  assert.equal(p.gold-before,167)
  assert.equal(p.collected,167)
  assert.equal(g.roaming[0].drops.length,0)
  p.collected=420
  p.x=50;drop(91)
  p.x=70;at(29.9)
  assert.equal(p.collected,450)
  assert.equal(p.gold-before,197)
})

test('a missed wave can be collected after the next spawn and after an upgrade',()=>{
  const {g,p,at}=setup(1714)
  const spot={x:70,y:50}
  for(const x of [70,85]){
    const m=g.add(1,'minion',{...spot,x},1,1,1)
    m.reward={gold:49,xp:40}
    g.hurt(g.defenses[0],m,10)
  }
  at(33)
  assert.equal(g.roaming[0].drops.length,2)
  p.x=70
  at(34)
  assert.equal(p.collected,24)
  assert.ok(purchase(p,indexOf(1724)))
  at(43.99)
  assert.equal(p.collected,24)
  at(44)
  assert.equal(p.collected,48)
  assert.equal(g.roaming[0].drops.length,0)
})

test('the team pickup budget survives a sale, an upgrade and a change of holder',()=>{
  const {g,p,a,e,at}=setup(1714)
  const pos={x:70,y:50}
  const drop=()=>{
    const m=g.add(1,'minion',pos,1,1,1)
    m.reward={gold:120,xp:195}
    g.hurt(g.defenses[0],m,10)
  }
  for(let i=0;i<7;i++)drop()
  p.x=70
  at(1)
  assert.equal(p.collected,420)
  assert.ok(sell(p,0))
  p.x=50
  assert.ok(purchase(a,indexOf(1714)))
  drop();drop()
  a.x=70
  const before=a.gold
  at(2)
  assert.equal(a.gold-before,30)
  assert.equal(teamPickups(a),450)
  assert.equal(teamPickups(e),0)
  assert.equal(pickupRemaining(a),0)
  assert.equal(g.roaming[0].drops.length,1)
  assert.ok(purchase(a,indexOf(1724)))
  assert.equal(pickupRemaining(a),150)
  at(2.1)
  assert.equal(teamPickups(a),510)
  a.x=50
  drop();drop();drop()
  at(12);at(22)
  assert.equal(a.collected,180)
  assert.equal(teamPickups(p),600)
  assert.equal(pickupRemaining(a),0)
  drop()
  assert.equal(g.roaming[0].drops.length,0)
  assert.ok(purchase(e,indexOf(1724)))
  assert.equal(pickupRemaining(e),600)
})

test('a coin can transfer the active item before a second pickup on the same tick',()=>{
  const {g,p,a,at}=setup(1714)
  a.gold=10001
  assert.ok(purchase(a,indexOf(1714)))
  assert.equal(p.roam.tier,2)
  g.roaming[0].drops.push({x:51,y:50,gold:21,start:0},{x:49,y:50,gold:24,start:0})
  at(1)
  assert.equal(p.collected,21)
  assert.equal(a.collected,24)
  assert.equal(teamPickups(p),45)
  assert.equal(pickupRemaining(p),405)
})

test('Guerrilla includes the holder, reranks on each pulse and pays each deadline only once',()=>{
  const {g,p,a,at}=setup(1701)
  for(const h of g.heroes)if(h.team===p.team)h.gold=1000
  p.gold=0
  a.gold=303
  at(3-1e-6)
  assert.equal(p.gold,0)
  at(3-1e-12)
  at(3)
  assert.equal(p.gold,5)
  assert.equal(p.xp,5)
  at(12)
  assert.equal(p.gold,10)
  assert.equal(a.gold,313)
  assert.equal(p.xp,20)
  assert.equal(a.xp,0)
})

test('two roaming items share one clock, and the less wealthy buyer gains the item stats and active',()=>{
  const {g,p,a,at}=setup(1724)
  const original=a.max,speed=a.speed
  a.gold=10100
  assert.ok(purchase(a,indexOf(1721)))
  assert.equal(a.max,original)
  assert.equal(a.speed,speed)
  assert.equal(a.roam,undefined)
  assert.equal(a.ownedRoam.id,1721)
  assert.ok(quote(a,indexOf(1747)).swap)
  assert.equal(activateRoam(g,a),false)
  p.hp=p.max*.4
  a.hp=a.max*.3
  at(3)
  assert.equal(p.xp,6)
  assert.equal(a.xp,0)
  p.gold+=200
  at(4)
  assert.equal(p.roam,undefined)
  assert.equal(a.roam.id,1721)
  assert.equal(a.auraSpeed,20)
  assert.equal(p.auraDefense,0)
  assert.equal(a.max,original+1600)
  assert.ok(Math.abs(p.hp/p.max-.4)<1e-8&&Math.abs(a.hp/a.max-.3)<1e-8)
  assert.equal(activateRoam(g,p),false)
  at(6)
  assert.equal(p.xp,6)
  assert.equal(a.xp,6)
  assert.ok(activateRoam(g,a))
  assert.ok(sell(a,0))
  assert.equal(p.roam.id,1724)
  assert.equal(activateRoam(g,p),false)
  at(9)
  assert.equal(p.xp,12)
  assert.equal(a.xp,6)
})

test('a full-bag replacement that transfers roaming gear preserves both wearers’ HP percentages',()=>{
  const {p,a}=setup(1724)
  a.gold=10050
  for(const id of [1721,1111,1111,1111,1111,1111])assert.ok(purchase(a,indexOf(id)))
  assert.equal(a.roam,undefined)
  p.hp=p.max*.4
  a.hp=1
  const fraction=a.hp/a.max
  // Selling one sword costs 110 wealth. The cloth armor adds no HP.
  assert.ok(replaceGear(a,indexOf(1312),2,a.bag.slice()))
  assert.equal(a.roam.id,1721)
  assert.equal(p.roam,undefined)
  assert.ok(Math.abs(a.hp/a.max-fraction)<1e-8)
  assert.ok(Math.abs(p.hp/p.max-.4)<1e-8)
  assert.equal(a.kept.hp,0)
})

test('sell-back protection accounts for a sold Ruby before transferring the aura',()=>{
  const {a}=setup(1724)
  a.gold=10050
  assert.ok(purchase(a,indexOf(1721)))
  const base=a.max
  assert.ok(purchase(a,indexOf(1311)))
  a.hp=base/2
  assert.ok(sell(a,1))
  assert.equal(a.roam.id,1721)
  assert.equal(a.hp,a.max/2)
  const hp=a.hp
  assert.ok(purchase(a,indexOf(1311)))
  assert.equal(a.hp,hp)
})

test('a fresh roaming purchase and upgrade still grant their HP, including on a wounded buyer',()=>{
  const {p,a}=setup(1724)
  p.hp=p.max*.4
  a.gold=9999
  a.hp=100
  assert.ok(purchase(a,indexOf(1711)))
  assert.equal(a.hp,800)
  assert.ok(purchase(a,indexOf(1721)))
  assert.equal(a.hp,1700)
  assert.ok(Math.abs(p.hp/p.max-.4)<1e-8)
})

test('converting a spent Sanctuary can transfer the aura without reviving the wearer early',()=>{
  const {g,p,a,e}=setup(1724)
  a.gold=10100
  for(const id of [1721,1337])assert.ok(purchase(a,indexOf(id)))
  assert.equal(a.roam,undefined)
  p.hp=p.max*.4
  a.revives=1
  g.hurt(e,a,100000,false,true)
  assert.equal(a.revives,2)
  assert.ok(a.sanctuary)
  assert.equal(a.bag[1],indexOf(1349))
  assert.equal(a.roam.id,1721)
  assert.equal(a.hp,0)
  assert.ok(Math.abs(p.hp/p.max-.4)<1e-8)
})

test('repeated wealth changes cannot restore HP, resurrect a buyer or pay extra XP',()=>{
  const {p,a,at}=setup(1714)
  assert.ok(purchase(a,indexOf(1711)))
  a.hp=0
  p.hp=p.max/2
  for(let i=1;i<=20;i++){
    p.gold+=i%2?10:-20
    a.gold=p.gold+(i%2?-5:5)
    at(i/10)
    assert.equal(p.max/2,p.hp)
    assert.equal(a.hp,0)
    assert.equal(!!a.roam,!!(i%2))
  }
  assert.equal(p.xp+a.xp,0)
  at(3)
  assert.equal(p.xp+a.xp,5)
})

test('a team can lose and repurchase its only gem without collecting missed payments',()=>{
  const {p,at}=setup(1701)
  at(3)
  assert.ok(sell(p,0))
  at(60)
  assert.ok(purchase(p,indexOf(1701)))
  at(62.99)
  assert.equal(p.xp,5)
  at(63)
  assert.equal(p.xp,10)
})

test('tier three retrieves one unclaimed coin per ten seconds from upgrade, after nearby pickups',()=>{
  const {g,p,at}=setup(1714),side=g.roaming[0]
  const drop=(gold,x=85,until=80)=>side.drops.push({x,y:50,gold,start:g.time,until})
  drop(21,85,15)
  drop(17)
  drop(24)
  at(5)
  assert.ok(purchase(p,indexOf(1724)))
  assert.equal(side.retrieveAt,15)
  at(14.999)
  assert.ok(!p.collected)
  drop(20,51)
  const gold=p.gold
  at(15-1e-12)
  at(15)
  assert.equal(p.gold-gold,37)
  assert.equal(p.collected,37)
  assert.deepEqual(side.drops.map(d=>d.gold),[24])
  const fx=g.fx.filter(f=>f.retrieved)
  assert.equal(fx.length,1)
  assert.equal(fx[0].p.x,p.x)
  assert.equal(fx[0].text,'+17g')
  p.hp=0
  at(25)
  p.hp=p.max
  at(26)
  assert.equal(p.collected,37)
  p.collected=590
  drop(45)
  at(35)
  assert.equal(p.collected,600)
  at(45)
  assert.equal(side.drops.length,0) // The whole team has reached the final cap.
  assert.ok(sell(p,0))
  assert.equal(side.retrieveAt,undefined)
})

test('retrieval stays on a single clock across holders and empty intervals never bank coins',()=>{
  const {g,p,a,at}=setup(1724),side=g.roaming[0]
  at(11)
  a.gold=9000
  assert.ok(purchase(a,indexOf(1721)))
  assert.equal(a.roam.tier,3)
  for(let i=0;i<3;i++)side.drops.push({x:80,y:50,gold:21,until:41,start:11})
  at(19.99)
  assert.equal(side.drops.length,3)
  at(20)
  assert.equal(a.collected,21)
  assert.equal(side.retrieveAt,30)
  assert.ok(sell(a,0))
  at(20)
  assert.ok(!p.collected)
  at(30)
  assert.equal(p.collected,21)
  assert.equal(teamPickups(p),42)
  assert.equal(pickupRemaining(p),558)
  assert.equal(side.drops.length,1)
})

test('the 30 second aura limit belongs to each receiver and never delays the stats',()=>{
  const {g,p,a,e,at}=setup(1714)
  const other=g.heroes[2]
  assert.equal(p.sharedAura,null)
  assert.equal(e.sharedAura,null)
  assert.equal(a.sharedAura,'Guardian')
  assert.equal(a.sharedAuraAt,0)
  Object.assign(other,{x:50,y:50})
  at(1)
  assert.equal(other.sharedAuraAt,1)
  a.x=59
  at(2)
  assert.equal(a.sharedAura,null)
  assert.equal(a.sharedAuraAt,null)
  a.x=58
  at(3)
  assert.equal(a.auraDefense,18)
  assert.equal(a.sharedAuraAt,null)
  a.x=59
  at(29.9)
  a.x=58
  at(30-1e-10)
  assert.ok(Math.abs(a.sharedAuraAt-30)<1e-8)
  at(62)
  assert.equal(other.sharedAuraAt,1)
  p.hp=0
  at(63)
  assert.equal(a.sharedAura,null)
  assert.equal(a.auraDefense,0)
  assert.equal(other.sharedAuraAt,null)
})

test('roaming payouts match the game clock at exact and accumulated tick boundaries',()=>{
  for(const [seconds,gold,wave,monster] of [[240,47,[14,20],[17,20]],[1200,58,[29,33],[28,33]]]){
    for(const hz of [0,20,30,60]){
      const {g,p,a}=setup(1701)
      if(!hz)g.time=seconds
      else for(let i=0;i<hz*seconds;i++)g.time+=1/hz
      const m=g.add(1,'minion',p,1,1,1)
      m.reward={gold,xp:65}
      const before=p.gold
      g.hurt(a,m,50)
      assert.deepEqual([p.gold-before,p.xp],wave,seconds+'s wave at '+hz+' Hz')
      const {gold:coin,xp}=p
      monsterReward(g,a,m,55,65)
      assert.deepEqual([p.gold-coin,p.xp-xp],monster,seconds+'s camp at '+hz+' Hz')
    }
  }
})

test('the frame before the final share increase still pays the lower amount',()=>{
  const {g,p,a}=setup(1701)
  const before=p.gold
  g.time=1200-1/30
  const m=g.add(1,'minion',p,1,1,1)
  m.reward={gold:58,xp:65}
  g.hurt(a,m,50)
  assert.deepEqual([p.gold-before,p.xp],[28,32])
})

test('shop changes open on the same tick as the visible countdown and 20 minute clock',()=>{
  const {p,at}=setup(1724)
  assert.ok(purchase(p,indexOf(1753)))
  let t=0
  for(let i=1;i<=36000;i++){
    t+=1/30
    if(i===8970){
      at(t)
      assert.equal(quote(p,indexOf(1724)).swapWait,1)
    }
    if(i===8999||i===9000){
      at(t)
      assert.equal(quote(p,indexOf(1724)).swap,i===9000)
    }
    if(i>=35999){
      at(t)
      assert.equal(quote(p,indexOf(1349)).locked,i===35999)
      assert.equal(quote(p,indexOf(1242)).locked,i===35999)
    }
  }
  assert.ok(purchase(p,indexOf(1349)))
  assert.equal(p.buildLog.at(-1).at,1200)
})

test('both aura branches sample moving allies separately for entry and combat bonuses',()=>{
  for(const [id,kind,stat,bonus] of [[1714,'Guardian','auraDefense',18],[1724,'Guardian','auraDefense',32.5],
    [1711,'Agility','auraSpeed',6],[1721,'Agility','auraSpeed',10]]){
    const {g,p,a,at}=setup(id),h=g.heroes[2]
    const start=13565/30
    Object.assign(h,{x:p.x+8.001,y:p.y})
    p.hp=0
    at(start-.1)
    p.hp=p.max
    at(start)
    assert.equal(a[stat],bonus)
    h.x=p.x+8
    a.x=p.x+8.001
    at(start+5/30)
    assert.equal(h.sharedAura,null)
    at(start+6/30)
    assert.equal(h.sharedAura,kind)
    assert.equal(h.sharedAuraAt,start+6/30)
    assert.equal(a.sharedAura,null)
    at(start+14/30)
    assert.equal(a[stat],bonus)
    assert.equal(h[stat],0)
    at(start+15/30)
    assert.equal(a[stat],0)
    assert.equal(h[stat],bonus)
    assert.equal(h.auraSource,p)
    h.x+=1
    at(start+1.74)
    assert.equal(h[stat],0)
    h.x-=1
    at(start+1.99)
    assert.equal(h[stat],0)
    at(start+2)
    assert.equal(h[stat],bonus)
    assert.equal(h.sharedAuraAt,null)
  }
})

test('a shared grant clears on death, sale, upgrade or a new owner between scans',()=>{
  const {g,p,a,at}=setup(1714)
  a.hp=0
  at(.1)
  assert.equal(a.auraSource,null)
  a.hp=a.max
  at(.2)
  assert.equal(a.auraDefense,0)
  assert.ok(purchase(p,indexOf(1724)))
  at(.23)
  assert.equal(a.auraDefense,32.5)
  a.gold=10100
  assert.ok(purchase(a,indexOf(1721)))
  p.gold+=200
  at(.26)
  assert.equal(p.auraDefense,0)
  assert.equal(p.auraSpeed,10)
  assert.equal(a.auraSpeed,20)
  assert.equal(p.auraSource,a)
  assert.ok(sell(a,0))
  at(.3)
  assert.equal(p.auraSpeed,0)
  assert.equal(a.auraDefense,32.5)
  assert.ok(sell(p,0))
  at(.33)
  assert.equal(a.auraDefense,0)
  assert.equal(a.auraSource,null)
  assert.equal(g.roaming[p.team].aura,null)
})
