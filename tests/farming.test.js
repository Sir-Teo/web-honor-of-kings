import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {waveReward,outsideLaneShare,outsideCampShare,recipients,laneShareRadius,campRadius} from '../web/farming.js'
import {sideReward} from '../web/portal.js'
import {monsterReward,allyClear} from '../web/hunting.js'

const mid={x:50,y:50}
function group(n){
  const g=new Match(heroes[0])
  const team=g.heroes.slice(0,5)
  for(const h of team.slice(0,n))Object.assign(h,mid,{gold:0})
  const creep=()=>Object.assign(g.add(1,'minion',mid,10,0,1),{reward:{gold:42,xp:65}})
  return {g,team,creep}
}

test('each early side lane spawns two enhanced ranged minions on both sides',()=>{
  const {g}=group(1)
  g.time=10
  g.spawnWave()
  const first=g.units.filter(u=>u.kind==='minion')
  for(const side of [0,1]){
    const wave=first.filter(u=>u.team===side)
    assert.equal(wave.length,9)
    for(const m of wave){
      const melee=m.skin.startsWith('warrior')
      const {gold,xp,bonus}=m.reward
      assert.deepEqual([gold,xp,bonus],melee?[41,45,undefined]:
        [[35,73,'xp'],[42,56,undefined],[49,40,'gold']][m.lane])
    }
  }
  g.time=241
  g.spawnWave()
  const second=g.units.filter(u=>u.kind==='minion'&&!first.includes(u))
  assert.equal(second.length,18)
  assert.ok(second.every(m=>!m.reward.bonus))
  assert.equal(second.filter(m=>m.reward.gold===72).length,6)
  const farm=first.find(m=>m.team&&m.reward.bonus==='gold')
  g.hurt(g.player,farm,1e6)
  assert.equal(g.player.gold,73)
  assert.equal(g.player.xp,48)
})

test('gold growth starts at one minute, stops at ten and never changes a Vanguard',()=>{
  const gold=t=>waveReward('warrior',0,t).gold
  assert.equal(gold(59),41)
  assert.ok(gold(90)>gold(59))
  assert.equal(gold(600),57)
  assert.equal(gold(1200),57)
  assert.equal(waveReward('super',2,600).gold,100)
  assert.equal(waveReward('cannon',2,600).gold,88)
  assert.equal(waveReward('vanguard',0,800).gold,120)
})

test('one to five allies split XP equally and use headcount gold rates before last-hit bonuses',()=>{
  for(const [n,rate] of [[1,100],[2,80],[3,55],[4,43],[5,37]]){
    const {g,team,creep}=group(n)
    const m=creep()
    m.reward={gold:100,xp:100}
    g.hurt(team[0],m,1e4)
    team.forEach((h,i)=>{
      assert.equal(h.gold,i<n?rate+(i?0:50):300)
      assert.equal(h.xp,i<n?Math.round(100/n)+(i?0:20):0)
    })
    assert.equal(g.fx.find(f=>f.kind==='gold').lastHit,true)
  }
})

test('a lane last hit from out of range still pays and shares with allies up to two Flashes away',()=>{
  const {g,team:[p,a,b,r],creep}=group(4)
  p.x+=14
  a.x+=6;a.y+=8
  b.x+=10.01
  r.x+=11;r.roam={tier:1}
  const m=creep()
  m.reward={gold:100,xp:100}
  g.hurt(p,m,1e4)
  assert.deepEqual([p,a,b,r].map(h=>[h.gold,h.xp]),[[130,70],[80,50],[0,0],[0,0]])
})

test('tower kills pay nearby living allies only, without last-hit gold',()=>{
  const {g,team,creep}=group(3)
  team[1].hp=0
  team[2].x+=10.01
  g.hurt(g.defenses[0],creep(),1000)
  assert.equal(team[0].gold,42)
  assert.equal(team[0].xp,65)
  assert.equal(team[1].gold+team[2].gold,0)
  assert.equal(g.fx.find(f=>f.kind==='gold').lastHit,false)
})

test('the local payout follows the last hit, proximity and roaming clips without changing the split',()=>{
  for(const [roam,last,curve,frames,amount] of [
    [false,true,'gold',72,130],[false,false,'sharedGold',102,80],
    [true,true,'roamLastHit',62,25],[true,false,'roamGold',72,25]
  ]){
    const {g,team:[p,a],creep}=group(2)
    if(roam)p.roam={aura:'Guardian',tier:2}
    const target=creep()
    target.reward={gold:100,xp:100}
    g.hurt(last?p:a,target,1000)
    const payouts=g.fx.filter(f=>f.kind==='gold')
    assert.equal(payouts.length,1)
    assert.equal(payouts[0].curve,curve)
    assert.equal(payouts[0].lastHit,last)
    assert.equal(payouts[0].duration,frames/60)
    assert.equal(payouts[0].text,'+'+amount+'g')
    assert.equal(p.gold,amount)
    assert.equal(p.xp,roam?25:last?70:50)
  }
})

test('roaming and early jungle gear protect lane income, including a support last hit',()=>{
  const {g,team:[p,r,j],creep}=group(3)
  r.roam={aura:'Guardian',tier:2}
  j.jungle={tier:1}
  g.hurt(r,creep(),1e4)
  assert.deepEqual([p.gold,r.gold,j.gold],[63,10,0])
  assert.deepEqual([p.xp,r.xp,j.xp],[78,16,0])
  g.hurt(j,creep(),1e4)
  assert.deepEqual([p.gold,r.gold,j.gold],[126,20,0])
  assert.deepEqual([p.xp,r.xp,j.xp],[156,32,0])
  assert.equal(g.roaming[0].drops.length,0)
  p.x=80
  g.hurt(g.defenses[0],creep(),1e4)
  assert.equal(g.roaming[0].drops.length,1)
})

test('camp sharing honors range, last hits and roam income independently of lane proximity',()=>{
  const {g,team:[p,a,r,b]}=group(4)
  a.x+=10
  b.x+=10.1
  r.roam={tier:1}
  assert.equal(monsterReward(g,p,mid,150,100),130)
  assert.deepEqual([p.gold,a.gold,r.gold,b.gold],[130,80,38,0])
  assert.deepEqual([p.xp,a.xp,r.xp,b.xp],[70,50,25,0])
})

test('camp readouts show the local share once, including equipment bonuses, without lane coins',()=>{
  for(const [role,curve,amount] of [
    ['hunter','gold',156],['ally','sharedGold',80],['support','roamGold',38],['far',null,0]
  ]){
    const {g,team:[p,a]}=group(2)
    if(role==='hunter')p.jungle={tier:2}
    if(role==='support'){
      p.roam={tier:1}
      Object.assign(g.heroes[2],mid)
    }
    if(role==='far')p.x+=11
    monsterReward(g,role==='hunter'?p:a,mid,150,100)
    assert.equal(p.gold,amount)
    const labels=g.fx.filter(f=>f.kind==='gold')
    assert.deepEqual(labels.map(f=>[f.curve,f.text,f.lastHit]),amount?[[curve,'+'+amount+'g',undefined]]:[])
  }
})

test('a nearby hunter gets item bonuses on their own share and a matching pickup label',()=>{
  for(const [tier,gold,xp] of [[1,80,60],[2,96,65],[3,96,65]]){
    const {g,team:[p,a]}=group(2)
    p.jungle={tier}
    p.x+=10
    assert.equal(monsterReward(g,a,mid,150,100),130)
    assert.deepEqual([a.gold,a.xp],[130,70])
    assert.deepEqual([p.gold,p.xp],[gold,xp])
    assert.deepEqual(g.fx.filter(f=>f.kind==='gold').map(f=>[f.curve,f.text]),[['sharedGold','+'+gold+'g']])
    p.x+=.001
    assert.equal(monsterReward(g,a,mid,150,100),150)
    assert.deepEqual([p.gold,p.xp],[gold,xp])
  }
})

test('only a solo jungle finish earns half a minion before 4:00, including the exact share radius',()=>{
  for(const tier of [1,2])for(const [offset,alive,solo] of [[0,true,false],[.01,true,true],[0,false,true]]){
    const {g,team:[j,p],creep}=group(2)
    j.jungle={tier}
    p.x+=laneShareRadius+offset
    if(!alive)p.hp=0
    // Use the same 3:28 Mid wave (46 base gold) on both sides of the cutoff.
    const wave=[creep(),creep()]
    for(const m of wave)m.reward=waveReward('warrior',1,208)
    g.time=240-1/30
    g.hurt(j,wave[0],1e4)
    assert.deepEqual([j.gold,j.xp,p.gold,p.xp],solo?[34,37,0,0]:[0,0,69,74])
    assert.equal(g.fx.some(f=>f.lastHit),solo)
    if(!solo){
      g.time+=1/30
      g.hurt(j,wave[1],1e4)
      assert.deepEqual([j.gold,j.xp,p.gold,p.xp],[59,43,105,105])
    }
  }
})

test('a roaming ally keeps separate income alongside a solo jungle last hit',()=>{
  const {g,team:[j,r],creep}=group(2)
  j.jungle={tier:2}
  r.roam={tier:1}
  g.hurt(j,creep(),1e4)
  assert.deepEqual([j.gold,j.xp,r.gold,r.xp],[31,39,10,16])
})

test('early jungle isolation ends on the 4:00 tick even after fractional simulation steps',()=>{
  const {g,team:[p,j],creep}=group(2)
  j.jungle={tier:2}
  const wave=[creep(),creep()]
  for(const m of wave)m.reward=waveReward('warrior',1,208)
  for(let i=1;i<240*30;i++)g.time+=1/30
  g.hurt(p,wave[0],1e4)
  const base=wave[0].reward.gold,solo=Math.floor(base*1.5)
  assert.deepEqual([p.gold,j.gold],[solo,0])
  g.time+=1/30
  g.hurt(p,wave[1],1e4)
  assert.deepEqual([p.gold,j.gold],[solo+Math.floor(base*1.3),Math.floor(base*.8)])
  assert.equal(waveReward('wizard',2,241).bonus,undefined)
})

test('the lost gold hint follows actual lane share eligibility, including the exact edge',()=>{
  const {g,team:[p,ally],creep}=group(2)
  const m=creep()
  for(const delta of [-.01,0,.01,3]){
    m.x=p.x+laneShareRadius+delta
    const paid=k=>recipients(g,k,m,true).some(r=>r.hero===p&&r.gold>0)
    assert.equal(outsideLaneShare(g,m),delta>0)
    assert.equal(outsideLaneShare(g,m),!paid(ally))
    assert.ok(paid(p))
  }
  p.jungle={tier:2}
  assert.equal(outsideLaneShare(g,m),false)
  g.time=240
  assert.equal(outsideLaneShare(g,m),true)
  for(const [object,key,value] of [[p,'hp',0],[m,'hp',0],[m,'team',0],[m,'flight',true],
    [m,'kind','hero'],[g,'replay',true],[g.settings,'lastHitHints',false],[m,'x',p.x+17]]){
    const old=object[key]
    object[key]=value
    assert.equal(outsideLaneShare(g,m),false,key)
    object[key]=old
  }
})

test('an unaccompanied Overlord Vanguard sends one base reward to its whole team, including dead allies',()=>{
  for(const side of [0,1]){
    const g=new Match(heroes[0])
    g.time=300
    g.vanguards[side]=1
    g.spawnWave()
    const dragon=g.units.find(m=>m.team===side&&m.vanguard&&m.lane===1)
    Object.assign(dragon,mid)
    const team=g.heroes.filter(h=>h.team===side)
    team[1].hp=0
    team[2].roam={tier:2,aura:'Guardian'}
    team[3].jungle={tier:2}
    for(const h of g.heroes)h.gold=0
    for(let i=0;i<5;i++){
      const m=g.add(1-side,'minion',mid,100,10,1)
      m.reward={gold:42,xp:65}
      g.hurt(dragon,m,1e4)
    }
    for(const h of g.heroes){
      assert.equal(h.gold,h.team===side?42:0)
      assert.equal(h.xp,0)
    }
    assert.equal(g.roaming[side].drops.length,0)
    const coins=g.fx.filter(f=>f.kind==='gold')
    assert.equal(coins.length,side?0:5)
    if(!side){
      assert.ok(coins.every(f=>f.fly&&!f.lastHit&&f.curve==='sharedGold'))
      assert.equal(coins.reduce((sum,f)=>sum+parseInt(f.text),0),42)
    }
  }
})

test('nearby heroes retain their lane XP and gold instead of receiving a second Vanguard payment',()=>{
  for(const n of [1,2]){
    const {g,team,creep}=group(n)
    const dragon=Object.assign(g.add(0,'minion',mid,500,10,1),{vanguard:true})
    team[0].x+=laneShareRadius
    g.hurt(dragon,creep(),200)
    team.forEach((h,i)=>{
      assert.equal(h.gold,i<n?(n===1?42:33):300)
      assert.equal(h.xp,i<n?(n===1?65:33):0)
    })
    const effects=g.fx.filter(f=>f.kind==='gold')
    assert.equal(effects.length,1)
    assert.ok(effects[0].fly&&!effects[0].lastHit)
  }
})

test('ordinary and Tempest waves keep the roaming drop when nobody collects lane gold',()=>{
  for(const tempest of [false,true]){
    const {g,team,creep}=group(0)
    const wave=Object.assign(g.add(0,'minion',mid,500,10,1),{tempest,vanguard:tempest})
    team[0].roam={tier:2,aura:'Guardian'}
    g.hurt(wave,creep(),200)
    assert.ok(team.every(h=>h.gold===300))
    assert.equal(g.roaming[0].drops.length,1)
    assert.equal(g.roaming[0].drops[0].gold,21)
  }
})

test('the camp hint warns only for a visible ally clear outside the personal share radius',()=>{
  const {g,team:[p,ally]}=group(2)
  const m=g.falcon
  g.time=55
  Object.assign(m,{hp:1500,x:58,y:50,aggro:ally})
  p.jungle={tier:1}
  for(const delta of [-.01,0,.01,1.25]){
    m.x=p.x+campRadius+delta
    const paid=recipients(g,ally,m,false).some(r=>r.hero===p&&r.gold>0)
    assert.equal(outsideCampShare(g,m),!paid)
  }
  for(const [actor,key,value] of [[m,'boss',true],[m,'hp',0],[m,'aggro',g.heroes[5]],[m,'aggro',p],
    [m,'aggro',null],[m,'returning',true],[m,'stun',57],[p,'hp',0],[ally,'hp',0],
    [g,'replay',true],[g,'concealed',()=>true],[g.settings,'lastHitHints',false]]){
    const prior=actor[key]
    actor[key]=value
    assert.equal(outsideCampShare(g,m),false,key)
    actor[key]=prior
  }
})

test('a recent ally strike keeps the share warning through player hits without extending it indefinitely',()=>{
  const {g,team:[p,a]}=group(2),f=g.falcon
  Object.assign(f,{x:61,y:50,hp:2000})
  g.time=45
  const strike=h=>g.hurt(h,f,10,false,true)
  strike(p)
  assert.equal(outsideCampShare(g,f),false)
  strike(a)
  strike(p)
  assert.equal(f.aggro,p)
  assert.equal(outsideCampShare(g,f),true)
  for(const [unit,key,value] of [[p,'x',51],[f,'life',f.life+1],[a,'life',a.life+1],
    [a,'hp',0],[g,'replay',true],[g,'concealed',()=>true],[g.settings,'lastHitHints',false]]){
    const before=unit[key]
    unit[key]=value
    assert.equal(outsideCampShare(g,f),false,key)
    unit[key]=before
  }
  g.time+=1
  strike(p)
  assert.equal(outsideCampShare(g,f),true)
  g.time+=.5
  assert.equal(outsideCampShare(g,f),false)
  strike(g.heroes[5])
  strike(p)
  assert.equal(outsideCampShare(g,f),false)
})

test('objective estimates equal the player reward when the ally finishes, including team gold and catch-up',()=>{
  for(const key of ['sprite','falcon'])for(const role of ['near','far','roamer','hunter','support finish','dead']){
    const {g,team:[p,a]}=group(2),m=g[key]
    g.time=85
    a.level=3
    Object.assign(m,{x:55,y:50,hp:100})
    if(role==='roamer')p.roam={tier:1}
    if(role==='hunter')p.jungle={tier:2}
    if(role==='support finish')a.roam={tier:1}
    if(role==='dead')p.hp=0
    if(role==='far')p.x=43
    assert.equal(allyClear(g,m,sideReward(m,g.time)),undefined)
    g.hurt(a,m,1,false,true)
    g.concealed=()=>true
    assert.equal(allyClear(g,m,sideReward(m,g.time)),undefined)
    g.concealed=()=>false
    const quote=allyClear(g,m,sideReward(m,g.time))
    assert.equal(quote.name,a.hero.name)
    assert.equal(p.gold+p.xp,0)
    g.hurt(a,m,500,false,true)
    assert.equal(p.gold,quote.gold,role)
    assert.ok(Math.abs(p.xp-quote.xp)<1e-7,role)
  }
})
