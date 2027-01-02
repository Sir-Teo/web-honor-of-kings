import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {tickRate} from '../web/match-clock.js'
import {fortifyStructure} from '../web/attack-speed.js'
import {plateThresholds,protectionRate} from '../web/structures.js'

function push(){
  const g=new Match(heroes[0]),p=g.player
  const tower=g.defenses.find(u=>u.team&&u.tier===3&&u.lane===1)
  const minion=g.add(0,'minion',tower,2000,0,2)
  Object.assign(p,{x:tower.x-2,y:tower.y})
  return {g,p,tower,minion}
}
test('both teams use the PVP_16 defense records in every lane',()=>{
  const {g}=push()
  for(const c of g.bases){
    assert.deepEqual([c.hp,c.max,c.atk,c.range],[9000,9000,420,9.3])
    assert.deepEqual(c.baseDefense,{armor:200,resist:200})
  }
  for(const team of [0,1])for(const lane of [0,1,2]){
    for(const [tier,hp] of [[3,7500],[2,8500],[1,9000]]){
      const d=g.defenses.find(u=>u.team===team&&u.lane===lane&&u.tier===tier)
      assert.equal(d.hp,hp)
      assert.equal(d.max,hp)
      assert.equal(d.atk,tier===1?630:510)
      assert.equal(d.range,8.9)
      assert.deepEqual(d.baseDefense,{armor:200,resist:200})
    }
  }
})
test('armor, resistance and penetration resolve before a tower plate absorbs the hit',()=>{
  const {g,p,tower}=push()
  g.time=300
  Object.assign(p,{x:tower.x-8,y:tower.y+8})
  tower.shield=300
  g.hurt(p,tower,200)
  assert.equal(tower.shield,150)
  assert.equal(tower.hp,tower.max)
  p.bonus.physicalPierce=200
  g.hurt(p,tower,200)
  assert.equal(tower.shield,0)
  assert.equal(tower.hp,tower.max-50)
  g.hurt(p,tower,200,true)
  assert.equal(tower.hp,tower.max-200)
  p.bonus.magicPierce=200
  g.hurt(p,tower,200,true)
  assert.equal(tower.hp,tower.max-400)
})

test('both sides acquire after the same last step into tower or crystal range',()=>{
  for(const kind of ['tower','base'])for(const leaving of [false,true])for(const reverse of [false,true]){
    const g=new Match(heroes[0])
    g.wave=Infinity
    g.botPlayer=true
    const guards=kind==='tower'?g.defenses.filter(d=>d.tier===3&&d.lane===1):g.bases
    const intruders=guards.map(d=>g.heroes.find(h=>h.team!==d.team))
    if(reverse)g.units.reverse()
    const start=g.units.slice()
    for(const [i,d] of guards.entries()){
      const step=(d.team?-1:1)*Math.SQRT1_2
      const gap=step*(d.range+(leaving?-.04:.04))
      Object.assign(intruders[i],{x:d.x+gap,y:d.y-gap})
      if(leaving)Object.assign(d,{focus:intruders[i],chain:2})
    }
    g.bot=(u,dt)=>{
      if(!intruders.includes(u))return
      const dx=(u.team?1:-1)*(leaving?1:-1)*Math.SQRT1_2
      g.walk(u,{x:dx,y:-dx},dt)
    }
    g.tick(1/tickRate)
    for(const [i,d] of guards.entries()){
      const u=intruders[i]
      assert.equal(Math.hypot(u.x-d.x,u.y-d.y)>d.range,leaving)
      assert.equal(d.focus===u,!leaving)
      assert.equal(d.chain,leaving?0:1)
      assert.equal(g.shots.filter(s=>s.u===d&&s.v===u).length,leaving?0:1)
    }
    assert.ok(start.every((u,i)=>g.units[i]===u))
  }
})

test('a wave crossing the perimeter on the firing step supplies cover on either side',()=>{
  for(const team of [0,1]){
    const g=new Match(heroes[0])
    g.wave=Infinity
    g.botPlayer=true
    const d=g.defenses.find(d=>d.team===team&&d.tier===3&&d.lane===1)
    const hero=g.heroes.find(h=>h.team!==team)
    const face=(team?-1:1)*Math.SQRT1_2
    const gap=face*(d.range+.04)
    Object.assign(hero,{x:d.x+face*7,y:d.y-face*7})
    const minion=g.add(hero.team,'minion',{x:d.x+gap,y:d.y-gap},1000,10,2)
    g.bot=(u,dt)=>{if(u===minion)g.walk(u,{x:-face,y:face},dt)}
    g.tick(1/tickRate)
    assert.ok(d.focus===minion)
    assert.ok(g.shots.some(s=>s.u===d&&s.v===minion))
  }
})

test('outer shields and dive protection use the same 30 Hz clock as the HUD',()=>{
  const {g,p,tower}=push()
  const advance=steps=>{for(let i=0;i<steps;i++)g.time+=1/tickRate}
  advance(tickRate*239-1)
  g.hurt(p,tower,2500/.75)
  assert.equal(tower.shield,1875)
  advance(tickRate-1)
  g.defend(tower)
  assert.equal(tower.shield,1875)
  advance(1)
  g.defend(tower)
  assert.equal(tower.shield,1500)
  assert.equal(plateThresholds(tower,g.time),2)
  assert.equal(protectionRate(g.time,1),.25)
  advance(1)
  assert.equal(plateThresholds(tower,g.time),0)
  assert.equal(protectionRate(g.time,1),.1)
  g.hurt(p,tower,4000)
  assert.equal(tower.hp,4425)
  assert.equal(tower.shield,0)
  advance(360*tickRate-1)
  assert.equal(protectionRate(g.time,1),.1)
  advance(1)
  assert.equal(protectionRate(g.time,1),.05)
})
test('both teams get tier rewards plus a nearby pool regardless of a hero or minion finish',()=>{
  for(const side of [0,1])for(const heroFinish of [true,false]){
    const g=new Match(heroes[0])
    g.time=300
    const [p,a,b,c,far]=g.heroes.filter(h=>h.team===side)
    const minion=g.add(side,'minion',p,2000,0,2)
    for(const [tier,base,xp,solo] of [[3,50,120,75],[2,65,160,97],[1,80,200,120]]){
      const d=g.defenses.find(u=>u.team!==side&&u.tier===tier&&u.lane===1)
      const before=g.heroes.map(h=>[h.gold,h.xp])
      for(const h of [p,minion,a,b,c,far])Object.assign(h,{x:d.x,y:d.y})
      a.x+=10
      b.x+=10.001
      c.hp=0
      far.x-=30
      if(heroFinish)a.x+=.001
      const local=g.fx.length
      g.hurt(heroFinish?p:minion,d,1e6)
      assert.equal(d.hp,0)
      for(const [i,h] of g.heroes.entries()){
        const near=h===p||!heroFinish&&h===a
        const expected=near?(heroFinish?solo:Math.floor(base*1.25)):base
        assert.equal(h.gold-before[i][0],h.team===side?expected:0)
        assert.equal(h.xp-before[i][1],h.team===side?xp+(near?xp/(heroFinish?5:10):0):0)
      }
      const coins=g.fx.slice(local).filter(f=>f.kind==='gold')
      assert.deepEqual(coins.map(f=>f.text),side?[]:['+'+(heroFinish?solo:Math.floor(base*1.25))+'g'])
    }
  }
})
test('outer tower gains a decaying shield once per quarter during early protection',()=>{
  const {g,p,tower}=push()
  g.hurt(p,tower,tower.max/3/.75)
  assert.equal(tower.hp,tower.max*.75)
  assert.equal(tower.shield,tower.max*.25)
  g.hurt(p,tower,100)
  assert.equal(tower.hp,tower.max*.75)
  g.time=1;g.defend(tower)
  assert.equal(tower.shield,tower.max*.2-75*.75)
  g.time=241;tower.shield=0
  g.hurt(p,tower,2100)
  assert.equal(tower.shield,0)
  assert.equal(tower.hp,tower.max*.75-1890*.75)
})
test('constant tower and crystal fire stays on the one-second beat for ten minutes',()=>{
  const {g,tower}=push()
  const crystal=g.bases[1]
  g.add(0,'minion',crystal,1e6,0,2)
  for(let tick=0;tick<600*tickRate;tick++){
    g.defend(tower)
    g.defend(crystal)
    if(tick%tickRate===0){
      assert.equal(g.shots[0]?.u,tower)
      assert.equal(g.shots[1]?.u,crystal)
    }
    assert.equal(g.shots.length,tick%tickRate?0:2)
    g.shots.length=0
    g.time+=1/tickRate
  }
})
test('fortified fire doubles on the clock and a disable never banks missed shots',()=>{
  const {g,tower}=push()
  const launches=[]
  fortifyStructure(tower,0,2)
  for(let tick=0;tick<=6*tickRate;tick++){
    if(tick===3*tickRate)tower.stun=g.time+2
    g.defend(tower)
    if(g.shots.length)launches.push(tick/tickRate)
    g.shots.length=0
    g.time+=1/tickRate
  }
  assert.deepEqual(launches,[0,.5,1,1.5,2,5,6])
})
test('tower switches from minions to an aggressor and resets consecutive fire on exit',()=>{
  const {g,p,tower,minion}=push()
  g.defend(tower)
  assert.equal(tower.focus,minion)
  const ally=g.heroes[5]
  Object.assign(ally,{x:tower.x-1,y:tower.y})
  g.hurt(p,ally,100)
  assert.equal(tower.focus,p)
  for(const factor of [1,1.6,2.2,2.8,3]){
    g.time++;g.defend(tower)
    assert.ok(Math.abs(g.shots.at(-1).damage-tower.atk*factor)<.001)
  }
  p.x+=20;g.time++;g.defend(tower)
  assert.equal(tower.focus,minion)
  assert.equal(tower.chain,0)
})
test('unsupported siege gets reduced damage and tower destruction slows the wave',()=>{
  const {g,p,tower,minion}=push()
  minion.hp=0;g.time=610;g.hurt(p,tower,200)
  assert.equal(tower.hp,tower.max-200*.95*.45*.75)
  minion.hp=100
  g.hurt(p,tower,1e6)
  assert.equal(minion.siegeSpeed,.7)
  assert.equal(minion.siegeSlow,613)
})

test('one Healing Dew grows on walkable ground behind each outer tower',async()=>{
  const {open}=await import('../web/nav.js')
  const g=new Match(heroes[0])
  assert.equal(g.dew.length,6)
  for(const d of g.dew){
    const base=g.bases[d.tower.team]
    assert.ok(open(d.x,d.y))
    assert.equal(d.tower.tier,3)
    assert.ok(Math.hypot(d.x-base.x,d.y-base.y)<Math.hypot(d.tower.x-base.x,d.tower.y-base.y))
  }
})

test('Dew heals the closest injured ally in five pulses with a shared regrowth timer',()=>{
  const cues=[],g=new Match(heroes[1],{},key=>cues.push(key))
  const d=g.dew[0],p=g.player,a=g.heroes[1],enemy=g.heroes[5]
  g.wave=Infinity;g.bot=()=>{}
  for(const u of [a,p,enemy])Object.assign(u,{x:d.x,y:d.y,hp:u.max*.5,mana:0})
  a.x+=1
  g.time=59
  g.collectDew()
  assert.equal(d.ready,60)
  g.time=60
  g.collectDew()
  assert.equal(d.ready,135)
  assert.deepEqual(cues,['tower-heal'])
  assert.equal(p.hp,p.max*.5+225)
  assert.equal(p.mana,16)
  assert.equal(a.hp,a.max*.5)
  assert.equal(enemy.hp,enemy.max*.5)
  for(const job of g.queue.splice(0))job.fn()
  assert.equal(p.hp,p.max*.5+1125)
  assert.equal(p.mana,80)
  g.time=135;d.tower.hp=0
  g.collectDew()
  assert.equal(d.ready,135)
})

test('full health and mana, enemies and dead allies do not consume Dew',()=>{
  const g=new Match(heroes[1]),d=g.dew[0]
  for(const h of [g.player,g.heroes[1],g.heroes[5]])Object.assign(h,{x:d.x,y:d.y})
  g.heroes[1].hp=0;g.heroes[5].hp=1;g.time=60
  g.collectDew()
  assert.equal(d.ready,60)
  g.player.mana=0
  g.collectDew()
  assert.equal(d.ready,135)
})

test('timed protection applies only within tower range',()=>{
  const {g,p,tower}=push()
  // Follow mid lane to avoid the separate jungle penalty.
  p.x=tower.x-(tower.range+1)/Math.SQRT2
  p.y=tower.y+(tower.range+1)/Math.SQRT2
  g.hurt(p,tower,100)
  assert.equal(tower.hp,tower.max-75)
})
test('crystal combat postpones recovery, which caps at full health',()=>{
  const {g,p,minion}=push(),c=g.bases[1]
  for(const d of g.defenses)if(d.team&&d.lane===1)d.hp=0
  Object.assign(minion,{x:c.x,y:c.y})
  Object.assign(p,{x:c.x-2,y:c.y})
  g.hurt(p,c,100)
  assert.equal(c.hp,c.max-75)
  g.bot=()=>{};g.wave=Infinity
  g.time=4;g.tick(.1)
  assert.equal(c.focus,minion)
  minion.hp=0;p.x=50;p.y=50
  g.time=9;g.tick(.2)
  assert.ok(Math.abs(c.hp-(c.max-69.5))<.001)
  g.hurt(p,c,100)
  const hp=c.hp
  g.time+=4;g.tick(.1)
  assert.equal(c.hp,hp)
  g.time+=1;g.tick(.1)
  assert.ok(Math.abs(c.hp-hp-5.5)<.001)
  c.hp=c.max-1;g.tick(.1)
  assert.equal(c.hp,c.max)
  c.hp=0;g.tick(.1)
  assert.equal(c.hp,0)
})
test('lane bot waits for a wave, advances with cover and retreats under fire',()=>{
  const {g,tower,minion}=push()
  const u=g.heroes.slice(1,5).find(h=>h.hero.lane!=='Jungle')
  Object.assign(u,{x:tower.x-7,y:tower.y+7,lane:1,step:5})
  minion.hp=0
  g.bot(u,.05)
  assert.equal(u.x,tower.x-7)
  minion.hp=minion.max
  g.defend(tower)
  g.bot(u,.05)
  assert.ok(u.x>tower.x-7)
  u.x=tower.x-6;u.y=tower.y+6;tower.focus=u
  g.bot(u,.05)
  assert.ok(u.x<tower.x-6)
})
test('a ruined tower keeps its collapse time and immediately loses targeting',()=>{
  const {g,p,tower}=push()
  g.time=45
  g.hurt(p,tower,1e6)
  assert.equal(tower.hp,0)
  assert.equal(tower.destroyedAt,45)
  assert.equal(g.canFocus(tower),false)
  g.time=48
  g.hurt(p,tower,1e6)
  assert.equal(tower.destroyedAt,45)
})

test('warning reflects the next launched shot, focus changes and Disrupt',async()=>{
  const {defenseWarning,shotMultiplier}=await import('../web/structures.js')
  const {g,p,tower,minion}=push()
  const state=()=>defenseWarning(tower,p,g.time)
  assert.equal(state(),'idle')
  g.defend(tower)
  assert.equal(state(),'distracted')
  minion.hp=0
  assert.equal(state(),'idle')
  for(const multiplier of [1,1.6,2.2,2.8,3,3]){
    g.time++
    assert.equal(shotMultiplier(tower),multiplier)
    g.defend(tower)
    assert.equal(state(),'locked')
    assert.equal(g.shots.at(-1).damage,tower.atk*multiplier)
  }
  tower.stun=g.time+1
  assert.equal(state(),'disabled')
  g.time++
  assert.equal(state(),'locked')
  p.x=tower.x-12
  assert.equal(state(),'idle')
  g.defend(tower)
  assert.equal(shotMultiplier(tower),1)
  p.x=tower.x-19
  assert.equal(state(),undefined)
  p.x=tower.x
  tower.hp=0
  assert.equal(state(),undefined)
  tower.hp=100;tower.team=p.team
  assert.equal(state(),undefined)
  tower.team=1;p.hp=0
  assert.equal(state(),undefined)
})

test('released defense shots warn through retreat and source death until impact or respawn',async()=>{
  const {defenseFlight}=await import('../web/structures.js')
  const {g,p,tower,minion}=push()
  const warning=()=>defenseFlight(g.shots,p)?.label
  g.defend(tower)
  assert.equal(warning(),undefined)
  minion.hp=0
  g.time=2
  g.defend(tower)
  const bolt=g.shots.at(-1)
  p.x=tower.x-20
  g.defend(tower)
  tower.hp=0
  assert.equal(warning(),'Tower shot incoming')
  g.shots.push({...bolt,u:g.bases[1]})
  assert.equal(warning(),'2 shots incoming')
  bolt.done=true
  assert.equal(warning(),'Crystal shot incoming')
  p.hp=0
  assert.equal(warning(),undefined)
  p.hp=100
  p.life++
  assert.equal(warning(),undefined)
})

test('structure guards follow live minion cover, lane locks and crystal exposure',async()=>{
  const {guarded}=await import('../web/structures.js')
  const {g,p,tower,minion}=push(),base=g.bases[1]
  assert.equal(guarded(g,base),false)
  assert.equal(guarded(g,tower),false)
  minion.x=tower.x+tower.range
  assert.equal(guarded(g,tower),false)
  minion.x+=.1
  assert.ok(guarded(g,tower))
  const inner=g.defenses.find(d=>d.team===1&&d.tier===2&&d.lane===1)
  assert.equal(guarded(g,inner),false)
  minion.hp=0
  g.hurt(p,tower,1e6)
  assert.equal(guarded(g,tower),false)
  assert.ok(guarded(g,inner))
  for(const d of g.defenses)if(d.team===1&&d.lane===1)d.hp=0
  assert.ok(guarded(g,base))
  const siege=g.add(0,'minion',base,100,10,2)
  const hp=base.hp
  assert.equal(guarded(g,base),false)
  g.hurt(p,base,100)
  assert.equal(base.hp,hp-75)
  siege.hp=0
  g.hurt(p,base,100)
  assert.equal(base.hp,hp-145*.75)
})

test('outer tower plate marks clear on break or timeout and shields decay across skipped ticks',()=>{
  const {g,p,tower}=push()
  assert.equal(plateThresholds(tower,0),3)
  g.hurt(p,tower,tower.max/3/.75)
  assert.equal(plateThresholds(tower,g.time),2)
  g.time=3.8;g.defend(tower)
  assert.equal(tower.shield,tower.max*.1)
  g.defend(tower)
  assert.equal(tower.shield,tower.max*.1)
  g.time=6;g.defend(tower)
  assert.equal(tower.shield,0)
  assert.equal(tower.shieldLostAt,6)
  assert.equal(plateThresholds(tower,239),2)
  assert.equal(plateThresholds(tower,240),0)
})

test('Objectives only offers exposed structures and observes the team signal cooldown',async()=>{
  const {structureReport}=await import('../web/match-ui.js')
  const {g,tower,minion}=push()
  const options=()=>structureReport(g).match(/<button[^>]+>/g)
  assert.equal(options().length,6)
  assert.ok(options().some(tag=>tag.includes('aria-label="Attack Mid Lane outer tower"')))
  minion.hp=0
  assert.ok(options().some(tag=>tag.includes('Attack Mid Lane outer tower · 55% damage reduction')))
  tower.hp=0
  assert.ok(options().some(tag=>tag.includes('Attack Mid Lane inner tower')))
  assert.ok(!options().some(tag=>tag.includes('Attack crystal')))
  for(const d of g.defenses)if(d.team===1&&d.lane===1)d.hp=0
  assert.ok(options().some(tag=>tag.includes('Attack crystal')))
  g.call={ready:1}
  assert.ok(options().every(tag=>tag.includes('disabled')))
  g.time=1
  assert.ok(options().every(tag=>!tag.includes('disabled')))
  g.winner=1
  assert.equal(structureReport(g),'')
})

test('tower dives scale with living attackers and switch rates at 4 and 10 minutes',async()=>{
  const {towerPenalty,towerDivers}=await import('../web/structures.js')
  const {g,p,tower}=push()
  const [friend,dead]=g.heroes.slice(1)
  Object.assign(friend,{x:tower.x-tower.range,y:tower.y})
  Object.assign(dead,{x:tower.x,y:tower.y,hp:0})
  const enemy=g.heroes[5]
  Object.assign(enemy,{x:tower.x,y:tower.y,hero:heroes[1],shield:0,max:5000,hp:5000})
  assert.equal(towerDivers(g,tower),2)
  assert.equal(towerPenalty(g,enemy),0)
  for(const [time,expected] of [[239.99,285],[240,354],[599.99,354],[600,380]]){
    g.time=time
    for(const [v,magic] of [[enemy,false],[enemy,true],[tower,false]]){
      v.hp=v.max
      g.hurt(p,v,400,magic)
      assert.equal(v.hp,v.max-expected*(v===tower?.75:1))
    }
  }
  g.time=2
  friend.x-=.01
  assert.equal(towerPenalty(g,p),.25)
  for(const h of g.heroes.filter(h=>!h.team))Object.assign(h,{x:p.x,y:p.y,hp:h.max})
  assert.equal(towerPenalty(g,p),.4)
  g.time=240
  assert.equal(towerPenalty(g,p),.16)
  tower.hp=0
  assert.equal(towerPenalty(g,p),0)
})

test('the strongest tower penalty wins at an overlap and does not stack or reduce true damage',async()=>{
  const {towerPenalty}=await import('../web/structures.js')
  const {g,p,tower}=push()
  const other=g.defenses.find(d=>d.team===tower.team&&d.lane===tower.lane&&d.tier===2)
  Object.assign(p,{x:(tower.x+other.x)/2,y:(tower.y+other.y)/2})
  Object.assign(g.heroes[1],{x:other.x,y:other.y})
  assert.equal(towerPenalty(g,p,tower),.25)
  assert.equal(towerPenalty(g,p,other),.2875)
  assert.equal(towerPenalty(g,p),.2875)
  const foe=g.heroes[5]
  Object.assign(foe,{x:p.x,y:p.y,hero:heroes[1],shield:0,max:5000,hp:5000})
  g.hurt(p,foe,400)
  assert.equal(foe.hp,4715)
  g.hurt(p,foe,400,false,true)
  assert.equal(foe.hp,4315)
  p.x=50;p.y=50
  g.hurt(p,foe,400)
  assert.equal(foe.hp,3915)
  Object.assign(p,{x:g.bases[1].x,y:g.bases[1].y})
  assert.equal(towerPenalty(g,p),0)
})

test('tower protection includes the ice bonus before shields absorb magic damage',()=>{
  const {g,p,tower}=push(),v=g.heroes[5]
  Object.assign(p,{hero:heroes.find(h=>h.id===152),ranks:[1,1,1],magic:0})
  Object.assign(v,{x:tower.x,y:tower.y,hero:heroes[1],max:5000,hp:5000,shield:60,frozen:1})
  g.hurt(p,v,250,true)
  assert.equal(v.shield,0)
  assert.equal(v.hp,5000-(250+150)*.75+60)
})

test('all twenty attack rows apply at half-minute boundaries to both teams',async()=>{
  const {towerAttack}=await import('../web/structures.js')
  const g=new Match(heroes[0])
  for(const d of g.defenses){
    const tier=d.kind==='base'?0:d.tier
    const expected=tier===0?[420,423,426,429,433,436,439,442,446,449,452,456,459,462,465,469,472,475,478,483]:
      tier===1?[630,634,639,644,649,654,659,664,669,674,679,684,688,693,698,703,708,713,718,724]:
      [510,513,517,521,525,529,533,537,538,538,538,538,539,539,539,539,540,540,540,540]
    assert.equal(d.atk,expected[0])
    for(const [i,power] of expected.entries()){
      g.time=(i+1)*30-1e-10
      g.defend(d)
      assert.equal(d.atk,power)
      assert.equal(towerAttack(tier,g.time+29.99),power)
    }
    assert.equal(towerAttack(tier,1500),expected.at(-1))
  }
})

test('crystal fire uses growth at launch and keeps an earlier bolt at its original power',async()=>{
  const {nextShotPower}=await import('../web/structures.js')
  const g=new Match(heroes[0]),c=g.bases[1],p=g.player
  Object.assign(p,{x:c.x-6,y:c.y})
  g.time=59.99
  g.defend(c)
  assert.equal(g.shots[0].damage,420)
  assert.equal(nextShotPower(c,g.time),Math.round(423*1.6))
  g.time=61
  g.defend(c)
  assert.equal(g.shots[0].damage,420)
  assert.equal(g.shots[1].damage,423*1.6)
  g.time=600
  c.chain=0
  g.defend(c)
  assert.equal(g.shots.at(-1).damage,483)
})

test('shots keep launch power across growth steps and ignore armor on impact',async()=>{
  const {nextShotPower}=await import('../web/structures.js')
  const {g,p,tower,minion}=push()
  minion.hp=0
  g.bot=()=>{}
  g.wave=Infinity
  p.baseDefense={armor:10000}
  p.hp=p.max=10000
  g.time=59.99
  g.defend(tower)
  assert.equal(g.shots[0].damage,510)
  assert.equal(nextShotPower(tower,g.time),Math.round(513*1.6))
  g.tick(1/30)
  assert.equal(tower.atk,513)
  assert.equal(g.shots[0].damage,510)
  for(let i=0;i<11;i++)g.tick(1/30)
  assert.equal(p.hp,10000)
  g.tick(1/30)
  assert.equal(p.hp,9490)
  g.time=600
  tower.chain=0
  g.defend(tower)
  assert.equal(g.shots.at(-1).damage,540)
  assert.equal(nextShotPower(tower,g.time),864)
  g.time=601
  g.defend(tower)
  assert.equal(Math.round(g.shots.at(-1).damage),864)
})

test('new tower focus prefers troops, keeps spawn order on ties and skips invalid targets',()=>{
  for(const skip of ['none','first','both']){
    const {g,p,tower,minion}=push()
    const {x,y}=tower
    Object.assign(p,{x,y})
    Object.assign(minion,{x:x+3,y:y+4})
    const second=g.add(0,'minion',{x:x-3,y:y-4},2000,0,2)
    g.add(0,'minion',{x:x+4,y:y+4},2000,0,2)
    if(skip!=='none')minion.untargetableUntil=1
    if(skip==='both')second.hp=0
    tower.range=5
    g.defend(tower)
    const target=skip==='none'?minion:skip==='first'?second:p
    assert.equal(tower.focus,target)
    assert.equal(g.shots[0].v,target)
  }
})
