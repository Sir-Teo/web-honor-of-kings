import {wuyanActions} from '../web/assets/wuyan-actions.js'
import {tickRate} from '../web/match-clock.js'
import {siege} from '../web/structures.js'
import {evadeSpell,kite,unsafeEngage} from '../web/bot-combat.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes,replaceBot} from '../web/heroes.js'
import {evadeField} from '../web/field-danger.js'
import {scheduleField} from '../web/pulse-fields.js'

function duel(id,d=3){
  const g=new Match(heroes.find(h=>h.id===id)),u=g.player,e=g.heroes[5]
  g.player=e
  g.time=80
  g.wave=Infinity
  Object.assign(u,{x:50,y:50,ranks:[1,1,1],gold:0})
  Object.assign(e,{x:50+d,y:50,hp:30000,max:30000,hero:heroes[0]})
  const act=g.bot.bind(g)
  g.bot=(bot,dt)=>{if(bot===u)act(bot,dt)}
  return {g,u,e,act:()=>act(u,1/30)}
}

test('Wukong closes a gap before spending his slam, then uses staff attacks between casts',()=>{
  const {g,u,e,act}=duel(167,5.8)
  u.x=45;e.x=50.8;u.y=e.y=53
  act()
  assert.ok(u.sweepDash&&!u.double)
  assert.equal(u.cd[2],0)
  const moves=[u.action]
  for(let n=0;n<90;n++){
    g.tick(1/30)
    if(n===7)assert.ok(u.double)
    if(u.action!==moves.at(-1))moves.push(u.action)
  }
  assert.equal(moves.filter(s=>s?.startsWith('Atk4_')).length,3,moves.join())
  assert.ok(e.hp<e.max)
  assert.ok(u.cd[2]>g.time)
})

test('a retreating Wukong takes Nimbus when it beats walking and waits for a safe opening',()=>{
  for(const state of ['clear','fighting','fast','capped']){
    const {g,u,e,act}=duel(167)
    Object.assign(e,{x:70,y:29})
    Object.assign(u,{x:30,y:71,hp:450,recoveryReady:100})
    if(state==='fighting')u.lastFight=g.time-1
    // Isolate the decision with a hypothetical faster route, then check
    // that even extreme haste on real ground movement favors Nimbus here.
    if(state==='fast')g.walkSpeed=()=>30
    if(state==='capped'){u.speed=30;assert.equal(g.walkSpeed(u),8)}
    act()
    if(state==='fighting'||state==='fast'){
      assert.equal(u.recall,0)
      continue
    }
    assert.ok(u.recall>g.time&&!u.nimbus)
    g.time+=.31
    act()
    assert.ok(u.nimbus&&u.recall-g.time<7)
    const trip=u.recall-g.time
    assert.ok(Math.abs(5*trip+1.5*trip*trip-dist(u,u.spawn))<1e-7)
  }
})

test('Luban pushes a diver back and fires Suppressive Fire before the next skill',()=>{
  const {g,u,e,act}=duel(112)
  u.y=e.y=53
  act()
  assert.equal(e.x,53)
  for(let i=0;i<6;i++)g.tick(1/30)
  assert.ok(e.x>56&&u.barrage)
  assert.equal(g.rockets.length,1)
  for(let i=0;i<15;i++)g.tick(1/30)
  assert.equal(u.action,'Atk3')
  assert.equal(u.barrage,false)
  assert.equal(u.cd[2],0)
})

test('Wang Zhaojun chills before freezing and saves her storm when farming',()=>{
  const {g,u,e,act}=duel(152,4)
  act()
  const bot=g.bot
  g.bot=()=>{}
  for(let i=0;i<9;i++)g.tick(1/30)
  g.bot=bot
  assert.ok(e.frostEnd>g.time)
  assert.equal(u.cd[2],0)
  g.time++
  act()
  assert.ok(u.cd[1]>g.time)
  e.hiddenUntil=g.time+8
  g.add(1,'minion',{x:51,y:50},3000,0,1)
  g.time++
  act()
  assert.equal(u.cd[2],0)
  assert.ok(u.attackAt)
})

test('Tremor Slam lands at the selected enemy instead of maximum range',()=>{
  const {u,e,act}=duel(105,3)
  act()
  assert.deepEqual(u.tremor.goal,{x:e.x,y:e.y})
})

test('a jungler intercepts an invader then resumes the same camp after losing vision',()=>{
  const {g,u,e,act}=duel(129,2)
  const camp=g.camps[0]
  Object.assign(camp,{hp:camp.max,x:63,y:50})
  u.camp=camp
  act()
  assert.ok(u.dianMotion)
  assert.equal(u.camp,camp)
  e.hiddenUntil=g.time+10
  u.dianMotion=null
  g.time++
  act()
  assert.ok(u.moving)
  assert.equal(u.camp,camp)
})

test('junglers avoid unsupported dives, then engage when an allied wave arrives',()=>{
  const {g,u,e,act}=duel(167,5.8)
  const tower=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
  tower.y=44
  assert.ok(Math.hypot(u.x-tower.x,u.y-tower.y)>tower.range)
  assert.ok(Math.hypot(e.x-tower.x,e.y-tower.y)<tower.range)
  const camp=g.camps[0]
  Object.assign(camp,{hp:camp.max,x:30,y:50})
  u.camp=camp
  act()
  assert.ok(!u.sweepDash&&!u.double&&u.x<50)
  u.x=50;u.y=50
  g.add(0,'minion',{x:tower.x,y:tower.y+4},3000,0,1)
  act()
  assert.ok(u.sweepDash&&!u.double)
  for(let n=0;n<8;n++)g.tick(1/30)
  assert.ok(u.double)
})

test('Wukong checks the space beyond a target outside the tower ring',()=>{
  const {g,u,e,act}=duel(167,4.8)
  const tower=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
  tower.y=44
  u.x=47;e.x=51.8
  assert.ok(Math.hypot(e.x-tower.x,e.y-tower.y)>tower.range)
  act()
  assert.ok(!u.double&&u.shroud>g.time)
  act()
  assert.equal(u.x,47)
  g.time+=.3
  act()
  assert.equal(u.action,'Atk4_2')
  assert.ok(Math.hypot(u.x-tower.x,u.y-tower.y)>tower.range)
})

function crossing(id,slot){
  const {g,u,e,act}=duel(id)
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:45,y:48,ranks:[0,0,0]})
  Object.assign(e,{x:54,y:47})
  u.ranks[slot]=1
  g.input.move={x:0,y:1}
  const advance=steps=>{for(let n=0;n<steps;n++)g.tick(1/30)}
  advance(4)
  return {g,u,e,act,advance}
}

test('bots lead projectiles and delayed area casts across a moving target',()=>{
  for(const [id,slot] of [[142,1],[152,1],[174,0],[106,0],[109,0],[169,2],[112,1]]){
    const {g,u,e,act,advance}=crossing(id,slot)
    act()
    assert.ok(u.face.y>(e.y-u.y)/Math.hypot(e.x-u.x,e.y-u.y)+.04,u.hero.name)
    assert.ok(u.cd[slot]>g.time)
    advance(45)
    assert.ok(e.hp<e.max,u.hero.name)
  }
})

test('a dodge after release beats the prediction and a hidden turn clears the track',()=>{
  const {g,u,e,act,advance}=crossing(142,1)
  act()
  g.input.move={x:0,y:-1}
  advance(20)
  assert.equal(e.hp,e.max)
  e.hiddenUntil=g.time+.05
  advance(1)
  assert.equal(e.observed,null)
  advance(1)
  assert.equal(e.observed.speed,undefined)
  assert.equal(u.face.y>0,true)
})

test('a blink, a stop, or a sudden change of direction discards the previous heading',()=>{
  for(const action of ['blink','stop','turn']){
    const {g,u,e,act,advance}=crossing(174,0)
    if(action==='blink')e.x-=3
    else{
      g.input.move={x:0,y:action==='stop'?0:-1}
      advance(1)
    }
    act()
    assert.ok(u.oak)
    const angle=Math.atan2(e.y-u.y,e.x-u.x)
    assert.ok(Math.abs(u.oak.v.y-Math.sin(angle))<1e-8,action)
  }
})

test('bots react to Frigid Prison after a delay and stay outside until it lands',()=>{
  const {g,u,e}=duel(166)
  Object.assign(e,{x:45,y:50,hero:heroes.find(h=>h.id===152),ranks:[1,1,1],mana:500})
  Object.assign(u,{x:51,y:52,busy:90,range:10})
  g.defend=()=>{}
  assert.ok(g.cast(e,1,{x:1,y:0,distance:6}))
  for(let i=0;i<4;i++)g.tick(1/30)
  assert.equal(u.x,51)
  assert.equal(u.y,52)
  for(let i=0;i<33;i++)g.tick(1/30)
  assert.ok(Math.hypot(u.x-51,u.y-50)>2.5)
  assert.equal(u.stun,0)
  assert.equal(g.warnings.length,0)
})

test('a Wuyan bot commits to the crossing point at impact in either movement order',()=>{
  const {slam}=wuyanActions
  const ticks=Math.ceil((slam.release+slam.impact)*tickRate/1000)
  for(const order of ['between ticks','caster first','runner first']){
    const {u,e,act,g}=duel(117)
    u.ranks=[0,1,0]
    e.observed={x:e.x,y:e.y,dx:0,dy:1,speed:3,life:e.life,at:g.time}
    g.defend=()=>{}
    g.walkSpeed=()=>3
    g.input.move={x:0,y:1}
    if(order==='runner first')g.units.reverse()
    if(order==='between ticks')act()
    else g.tick(1/tickRate)
    const center={...u.quake.center}
    g.bot=()=>{}
    const hp=e.hp
    for(let j=1;j<ticks;j++)g.tick(1/tickRate)
    assert.equal(e.hp,hp)
    // Compare to the real runner just before the strike, before the
    // impact tick can move them again or roll for petrification.
    const heading=Math.atan2(e.y-u.y,e.x-u.x)
    assert.ok(Math.abs(center.x-u.x-slam.forward/1000*Math.cos(heading))<1e-8,order)
    assert.ok(Math.abs(center.y-u.y-slam.forward/1000*Math.sin(heading))<1e-8,order)
    assert.equal(g.warnings[0].y,center.y)
    g.tick(1/tickRate)
    assert.ok(e.hp<hp)
  }
})

test('late bots can dodge the high damage center even when they cannot leave the whole slam',()=>{
  const {g,u,e}=duel(166)
  Object.assign(e,{hero:heroes.find(h=>h.id===117),ranks:[1,1,1],mana:500})
  Object.assign(u,{speed:5,hp:10000,max:10000})
  g.sample=()=>false
  g.bot=g.defend=()=>{}
  assert.ok(g.cast(e,1,{x:-1,y:0,distance:3}))
  const zone=g.warnings[0]
  for(let i=0;i<14;i++){
    assert.equal(evadeSpell(g,u,.05),i>=3)
    g.tick(.05)
  }
  assert.equal(u.hp,u.max)
  g.tick(.026)
  const d=Math.hypot(u.x-zone.x,u.y-zone.y)
  assert.ok(d>zone.inner&&d<zone.radius)
  assert.equal(u.max-u.hp,700)
})

test('friendly warnings and a completed recall take priority over dodging',()=>{
  const {g,u,e}=duel(166)
  g.warn(u,u,3,1)
  assert.equal(evadeSpell(g,u,.05),false)
  g.time+=.2
  assert.equal(evadeSpell(g,u,.05),false)
  g.warn(e,u,3,1)
  u.recall=g.time+.4
  assert.equal(evadeSpell(g,u,.05),false)
  g.time+=.2
  assert.equal(evadeSpell(g,u,.05),false)
  assert.ok(u.recall>g.time)
})

test('the dodge path skirts unsupported tower range even when the shortest exit crosses it',()=>{
  const {g,u,e}=duel(166)
  const tower=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
  g.warn(e,{x:49,y:51},3.5,.85)
  for(let i=0;i<16;i++){
    evadeSpell(g,u,.05)
    g.time+=.05
    assert.ok(Math.hypot(tower.x-u.x,tower.y-u.y)>tower.range)
  }
  assert.ok(Math.hypot(u.x-49,u.y-51)>3.5)
})

test('ranged bots finish the last shot before stepping away and fire again on schedule',()=>{
  for(const id of [110,142,169,174,106,109,152,112,184,118]){
    const {g,u,e,act}=duel(id)
    u.ranks=[0,0,0]
    if(id===112)u.barrage=true
    g.attack(u,e)
    const {contact}=u.swingMotion
    const next=Math.max(u.next,u.busy)
    g.time=contact-.001
    act()
    assert.equal(u.x,50,u.hero.name+' windup')
    g.time=contact+.001
    act()
    assert.ok(u.x<50,u.hero.name+' recovery')
    assert.equal(u.attackAt,80)
    g.time=next+.001
    act()
    assert.equal(u.attackAt,g.time,u.hero.name+' repeat')
  }
})

test('spacing respects difficulty, range and close combat kits',()=>{
  for(const [id,d,level,move] of [[169,3,'Easy',false],[169,5.5,'Standard',false],
    [169,5.5,'Hard',true],[169,8,'Hard',false],[537,3,'Hard',false],[166,3,'Hard',false]]){
    const {g,u,e,act}=duel(id,d)
    g.difficulty=level
    u.ranks=[0,0,0]
    g.attack(u,e)
    g.time+=.42
    act()
    assert.equal(u.x<50,move,u.hero.name+' '+level+' '+d)
  }
})

test('spacing avoids unsupported tower range, visible warnings and a second visible attacker',()=>{
  for(const danger of ['tower','warning','attacker','hidden']){
    const {g,u,e}=duel(169)
    g.attack(u,e)
    g.time+=.2
    if(danger==='tower')g.defenses.push({team:e.team,x:39.9,y:50,range:10,hp:1})
    if(danger==='warning')g.warnings.push({team:e.team,x:48.8,y:50,radius:.65})
    if(danger==='attacker'||danger==='hidden'){
      const other=g.heroes.find(v=>v.team===e.team&&v!==e)
      Object.assign(other,{x:48,y:50,hiddenUntil:danger==='hidden'?g.time+1:0})
    }
    kite(g,u,e,3,.05)
    if(danger==='hidden')assert.ok(u.x<50&&u.y===50)
    else if(danger==='warning'||danger==='attacker')assert.ok(u.x<50&&u.y!==50)
    else assert.equal(u.x,50,danger)
  }
})

test('a wounded marksman does not kite back into a visible Winter field between attacks',()=>{
  const ice=heroes.find(h=>h.id===152),pool=replaceBot(ice,heroes,1,'Farm Lane',169)
  const g=new Match(ice,{autoAttack:false,shotWarnings:false},null,pool),e=g.player
  const u=g.heroes.find(h=>h.team===1&&h.hero.id===169)
  g.time=80
  g.wave=Infinity
  Object.assign(e,{x:53,y:50,ranks:[1,1,1],shield:0,hp:e.max*.35,combatUntil:90})
  Object.assign(u,{x:50,y:50,hp:u.max*.32,ranks:[0,0,0],nextShop:Infinity,
    commonReady:100,lastFight:80,heroCombat:80,next:80.4})
  const bot=g.bot.bind(g),hp=u.hp
  g.bot=(h,dt)=>{if(h===u)bot(h,dt)}
  assert.ok(g.cast(e,2,{x:-1,y:0,distance:8.04}))
  for(let i=0;i<90;i++){
    g.tick(1/30)
    const f=g.pulseFields[0]
    if(f)assert.ok(dist(u,f)>f.radius,'entered Winter on tick '+(i+1))
  }
  assert.equal(u.hp,hp)
  assert.ok(!u.retreat&&u.attackAt>81)
  assert.ok(dist(u,e)>3)
})

test('kite spacing respects field visibility, reaction time and remaining hits on this life',()=>{
  for(const mode of ['known','new','unshown','friendly','protected','spent','old life']){
    const {g,u,e}=duel(169)
    g.attack(u,e)
    const warning=mode==='unshown'?1:mode==='new'?.2:0
    scheduleField(g,mode==='friendly'?u:e,{x:46.9,y:50},
      {radius:3,first:.75,scan:.25,interval:.25,count:1,warning},()=>{})
    const f=g.pulseFields[0]
    if(mode==='protected')u.invulnerable=g.time+1
    if(mode==='spent'||mode==='old life')f.visits.set(u,{life:mode==='spent'?u.life:u.life-1,next:1})
    for(let i=0;i<7;i++){
      g.time=80+i/30
      assert.equal(evadeField(g,u,1/30),false)
    }
    kite(g,u,e,3,1/30)
    if(mode==='known'||mode==='old life')assert.ok(u.y!==50&&dist(u,f)>f.radius,mode)
    else assert.ok(u.x<50&&u.y===50,mode)
  }
})

test('Hou Yi sets up the slow first or immediately fires a primed Volley at boosted range',()=>{
  for(const primed of [false,true]){
    const {g,u,act}=duel(169,9.1)
    u.cd[2]=g.time+10
    Object.assign(u,{daybreakUntil:g.time+5,chastise:primed?3:0,chastiseUntil:g.time+3})
    act()
    if(!primed){
      assert.equal(u.action,'Spell2')
      assert.equal(u.afterglow.release,g.time+.25)
      g.tick(.25)
      assert.ok(g.fx.some(f=>f.solar==='aim'))
      continue
    }
    assert.equal(u.action,'Spell1')
    assert.equal(u.multi,g.time+4)
    g.time=u.busy+.001
    act()
    assert.equal(u.action,'Atk2')
    assert.equal(u.cd[1],0)
    assert.ok(g.shots.some(s=>s.u===u&&s.bow&&s.enhanced&&s.volley))
  }
})

test('Hou Yi boosts shots on a covered tower, holds both spells and leaves if it turns on him',()=>{
  for(const state of ['covered','exposed','focused']){
    const {g,u,e,act}=duel(169)
    const tower=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
    Object.assign(u,{x:tower.x-4,y:tower.y+4})
    Object.assign(e,{x:80,y:20})
    if(state!=='exposed'){
      const minion=g.add(0,'minion',{x:tower.x-2,y:tower.y+1},3000,0,1)
      tower.focus=state==='focused'?u:minion
    }
    const distance=()=>Math.hypot(u.x-tower.x,u.y-tower.y),before=distance()
    act()
    assert.deepEqual(u.cd.slice(1),[0,0])
    if(state==='covered'){
      assert.equal(u.multi,g.time+4)
      g.time=u.busy+.001
      act()
      assert.ok(g.shots.some(s=>s.u===u&&s.v===tower&&s.volley))
      assert.deepEqual(u.cd.slice(1),[0,0])
    }else{
      assert.equal(u.cd[0],0)
      assert.ok(distance()>before)
    }
  }
})

test('a bot holds Ram when the dash would overshoot a safe target into an uncovered tower',()=>{
  for(const mode of ['unsupported','covered','disabled','manual']){
    const {g,u,e,act}=duel(105,4)
    const tower=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
    Object.assign(tower,{x:55+tower.range,y:50})
    u.ranks=[1,0,0]
    assert.ok(tower.x-e.x>tower.range)
    if(mode==='covered')g.add(0,'minion',tower,3000,20,2)
    if(mode==='disabled')tower.stun=g.time+2
    if(mode==='manual'){
      g.player=u
      assert.equal(g.cast(u,0,{x:1,y:0,distance:4}),true)
    }else act()
    if(mode==='unsupported'){
      assert.ok(!u.sweepDash&&!(u.cd[0]>g.time))
      assert.ok(u.x>50)
    }else assert.ok(u.sweepDash,mode)
  }
})

test('bot landing checks distinguish area casts and leaps from projectiles and short stops',()=>{
  for(const [id,slot] of [[105,2],[123,2],[117,0],[537,0],[153,2],[538,1],[538,2],[166,2],[174,2],[129,2]]){
    const {g,u,e}=duel(id,4.5)
    const tower=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
    Object.assign(tower,{x:53+tower.range,y:50})
    const aim={x:1,y:0,distance:4.5}
    assert.equal(unsafeEngage(g,u,slot,aim),true,id+' '+slot)
    if(id===129||id===166){
      // At exactly 0.5 from the target Dian Wei still touches the ring.
      if(id===129){
        tower.x=54+tower.range
        assert.equal(unsafeEngage(g,u,slot,aim),true)
        tower.x=49-tower.range
        assert.equal(unsafeEngage(g,u,slot,aim),true)
      }
      tower.x=54.1+tower.range
      assert.ok(tower.x-e.x<tower.range)
      assert.equal(unsafeEngage(g,u,slot,aim),false)
    }
    if(id===105||id===123)assert.equal(unsafeEngage(g,u,slot,{...aim,distance:2}),false)
    tower.hp=0
    assert.equal(unsafeEngage(g,u,slot,aim),false)
  }
  const {g,u}=duel(142,5)
  assert.equal(unsafeEngage(g,u,0,{x:1,y:0,distance:5}),false)
})

test('a wave cannot tank a dive once Ram damages the defending hero',()=>{
  const {g,u,e}=duel(105,4.5)
  const tower=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
  Object.assign(tower,{x:51+tower.range,y:50,next:g.time})
  const wave=g.add(0,'minion',tower,3000,20,2)
  tower.focus=wave
  const risk=()=>unsafeEngage(g,u,0,{x:1,y:0,distance:4.5},e)
  // Two shots fit in the projected retreat. A third in flight or a
  // fortified tower's shorter interval would consume the reserve.
  u.hp=u.max*.25+1400
  assert.equal(risk(),false)
  g.shots.push({u:tower,v:u,life:u.life,damage:512})
  assert.equal(risk(),true)
  g.shots[0].life--
  assert.equal(risk(),false)
  tower.fortifiedUntil=g.time+5
  assert.equal(risk(),true)
  tower.fortifiedUntil=0
  u.hp=u.max*.25+600
  assert.equal(risk(),true)
  tower.next=g.time+.95
  assert.equal(risk(),false)
  tower.next=g.time
  tower.focus=g.heroes[1]
  assert.equal(risk(),false)
  tower.focus=wave
  e.x=50.5
  assert.equal(risk(),false)
  e.x=54.5
  u.shield=1000
  assert.equal(risk(),false)
})

test('Arthur checks where the primed basic attack will land before entering a tower ring',()=>{
  for(const mode of ['unsupported','outside','cover','disabled']){
    const {g,u,e,act}=duel(166,6)
    const d=g.defenses.find(t=>t.team===1&&t.lane===1&&t.tier===3)
    Object.assign(d,{x:mode==='outside'?64:63,y:50,range:8.9})
    Object.assign(u,{charge:82,cd:[100,100,100]})
    if(mode==='cover')g.add(0,'minion',d,3000,0,1)
    if(mode==='disabled')d.stun=83
    assert.ok(Math.hypot(d.x-u.x,d.y-u.y)>d.range+1.2)
    act()
    if(mode==='unsupported'){
      assert.equal(u.charge,82)
      assert.ok(!u.chargeDash)
    }else{
      assert.equal(u.charge,0,mode)
      assert.equal(u.chargeDash.shot.v,e)
      assert.equal(u.chargeDash.to.x,54.5)
    }
  }
})

test('bots check the actual staff and sword landing before spending a primed strike under a tower',()=>{
  for(const [id,reach,armored,landing] of [[167,5,false,54.4],[193,4,false,53],[193,4,true,52.5]]){
    for(const mode of ['unsupported','outside','cover','disabled']){
      const {g,u,act}=duel(id,reach)
      const d=g.defenses.find(t=>t.team===1&&t.lane===1&&t.tier===3)
      Object.assign(d,{x:landing+8.9+(mode==='outside' ? .2 : -.2),y:50,range:8.9})
      Object.assign(u,{empowered:82,armorUntil:armored?85:0,cd:[100,100,100]})
      if(mode==='cover')g.add(0,'minion',d,3000,0,1)
      if(mode==='disabled')d.stun=83
      act()
      const dash=u.staffDash??u.tempestDash
      const label=[id,armored,mode].join(' ')
      if(mode==='unsupported'){
        assert.ok(!dash,label)
        assert.equal(u.empowered,82,label)
      }else{
        assert.equal(u.empowered,0,label)
        assert.ok(Math.abs(dash.to.x-landing)<1e-8,label)
      }
    }
  }
})

test('a bot retreats before the last covering minion falls and waits beyond the tower boundary',()=>{
  for(const state of ['next','retarget','flight','expired','reinforced','siege','disabled','late','outside']){
    const {g,u,act}=duel(169)
    const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
    const outside=state==='outside'
    Object.assign(u,{x:tower.x-(outside?6.7:4),y:tower.y+(outside?6.7:4)})
    const m=g.add(0,'minion',{x:tower.x-1,y:tower.y+1},450,0,1)
    tower.focus=state==='retarget'?null:m
    tower.next=g.time+.4
    if(['flight','expired','late'].includes(state))tower.next=g.time+3
    if(state==='flight'||state==='expired')g.shots.push({u:tower,v:m,life:m.life,damage:510,done:state==='expired'})
    if(state==='reinforced')g.add(0,'minion',m,1000,0,1)
    if(state==='siege'){m.siege=true;tower.next=g.time+1.5}
    if(state==='disabled')tower.stun=g.time+4
    const order=siege(g,u,tower)
    if(outside)assert.equal(order,'wait')
    else if(state==='next'||state==='retarget'||state==='flight'){
      assert.equal(order,'leave',state)
      const before=Math.hypot(u.x-tower.x,u.y-tower.y)
      act()
      assert.ok(Math.hypot(u.x-tower.x,u.y-tower.y)>before)
    }else assert.equal(order,null,state)
    assert.equal(m.hp,450)
  }
})

test('bots pursue around the firing arc while manual movement and covered paths can cross it',()=>{
  for(const mode of ['open','covered','disabled','manual']){
    const {g,u,e,act}=duel(123,5)
    const d=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
    Object.assign(d,{x:50,y:60.01,range:10})
    e.y=51
    u.cd=[120,120,120]
    const distance=a=>Math.hypot(a.x-d.x,a.y-d.y)
    assert.ok(distance(u)>10&&distance(e)>10)
    if(mode==='covered')g.add(0,'minion',d,3000,20,2)
    if(mode==='disabled')d.stun=g.time+2
    if(mode==='manual'){
      g.player=u
      g.walkTo(u,e,1/30)
    }else act()
    assert.ok(u.x>50,mode)
    if(mode!=='open'){
      assert.ok(distance(u)<10,mode)
      continue
    }
    for(let i=0;i<10;i++){
      g.time+=1/30
      act()
      assert.ok(distance(u)>10)
      g.defend(d)
      assert.notEqual(d.focus,u)
    }
    assert.ok(u.x>50.7&&Math.hypot(u.x-e.x,u.y-e.y)<=g.attackReach(u))
  }
})

test('an unsupported disabler budgets the walk out before a tower reactivates',()=>{
  const {g,u}=duel(114)
  const tower=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
  Object.assign(tower,{x:54,y:50,range:10,stun:g.time+3,next:g.time})
  assert.equal(siege(g,u,tower),null)
  tower.stun=g.time+1
  assert.equal(siege(g,u,tower),'leave')
  tower.next=g.time+4
  assert.equal(siege(g,u,tower),null)
  tower.next=g.time
  g.add(0,'minion',tower,3000,20,2)
  assert.equal(siege(g,u,tower),null)
})

test('a Vanguard under its own tower can be hit across the ring without a dive',()=>{
  for(const mode of ['cast','shoot','recharge','melee','far']){
    const {g,u,e,act}=duel(mode==='shoot'?169:mode==='melee'?167:142)
    g.time=282
    Object.assign(e,{x:90,y:10})
    const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
    const gap=tower.range+.75
    const point=d=>({x:tower.x-d/Math.SQRT2,y:tower.y+d/Math.SQRT2})
    Object.assign(u,point(gap),{cd:mode==='cast'?[0,0,0]:[300,300,300]})
    const m=g.add(1,'minion',point(gap-(mode==='far'?8.5:7.9)),7500,605,8)
    Object.assign(m,{vanguard:true,skin:'vanguard',siege:true,lane:1})
    assert.equal(siege(g,u,m),'wait')
    assert.equal(g.target(u,14),m)
    act()
    const after=Math.hypot(u.x-tower.x,u.y-tower.y)
    if(mode==='cast')assert.ok(u.cd[1]>g.time)
    if(mode==='shoot')assert.equal(g.shots[0]?.v,m)
    if(mode==='recharge'||mode==='melee')assert.ok(after>gap,mode)
    else assert.ok(Math.abs(after-gap)<1e-6,mode)
    assert.ok(!u.sweepDash)
  }
})

test('a covered melee bot hits the tower when its minion swing would strike a defender',()=>{
  for(const mode of ['inside','behind','hidden','outside','ranged','disabled','leaving','charge']){
    const {g,u,e,act}=duel(mode==='ranged'?169:166)
    const tower=g.defenses.find(t=>t.team===1&&t.lane===1&&t.tier===3)
    Object.assign(tower,{x:mode==='outside'?59:52.75,y:50})
    tower.focus=g.add(0,'minion',tower,4000,20,1)
    const m=g.add(1,'minion',{x:52,y:50},50,20,1)
    m.lane=u.lane
    Object.assign(u,{cd:[100,100,100],commonReady:100})
    Object.assign(e,{x:mode==='behind'?49:52,y:51})
    if(mode==='hidden')e.hiddenUntil=g.time+3
    if(mode==='disabled')tower.stun=g.time+2
    if(mode==='leaving')tower.focus=u
    if(mode==='charge')u.charge=g.time+1
    const order=siege(g,u,m)
    if(mode==='inside'){
      assert.equal(order,tower)
      act()
      assert.equal(g.shots[0]?.v,tower)
    }else assert.equal(order,mode==='leaving'?'leave':null,mode)
  }
})

test('piercing shots and Volley redirect a risky last hit only when the tower shot is safe',()=>{
  for(const id of [110,112,169])for(const angle of (id===169?[0,90,110]:[0,90])){
    const {g,u,e,act}=duel(id,6)
    const tower=g.defenses.find(t=>t.team===1&&t.lane===1&&t.tier===3)
    // A perpendicular shot still catches the defender in Hou Yi's wider sector.
    const aligned=angle===0||id===169&&angle===90
    const radius=angle===110?3:5
    tower.x=50+radius*Math.cos(angle*Math.PI/180)
    tower.y=50+radius*Math.sin(angle*Math.PI/180)
    const cover=g.add(0,'minion',tower,4000,20,1)
    const m=g.add(1,'minion',{x:53,y:50},50,20,1)
    m.lane=u.lane
    Object.assign(u,{cd:[100,100,100],commonReady:100})
    if(id===112)u.barrage=true
    if(id===169)Object.assign(u,{multi:82,chastise:3,chastiseUntil:82})
    const order=aligned?'leave':tower
    // A defense between targets can still switch to the attacker.
    assert.ok(siege(g,u,m)===order)
    tower.focus=cover
    e.hiddenUntil=g.time+3
    assert.equal(siege(g,u,m),null)
    e.hiddenUntil=0
    assert.ok(siege(g,u,m)===order)
    assert.equal(siege(g,u,tower),aligned?'leave':null)
    act()
    if(aligned)assert.ok(u.x<50)
    g.bot=()=>{}
    for(let i=0;i<25;i++)g.tick(1/30)
    assert.equal(tower.hp<tower.max,!aligned)
    assert.equal(e.hp,e.max)
    assert.ok(tower.focus===cover)
  }
})

test('Tremor Smash stays outside tower fire and still hits the defender on all three contacts',()=>{
  const {g,u,e}=duel(105,5)
  const d=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
  Object.assign(d,{x:61,y:50})
  assert.ok(g.cast(u,2,{x:1,y:0,distance:2}))
  let nearest=Infinity
  for(let i=0;i<79;i++){
    g.tick(1/30)
    nearest=Math.min(nearest,Math.hypot(u.x-d.x,u.y-d.y))
    assert.notEqual(d.focus,u)
  }
  assert.ok(nearest>d.range&&nearest<d.range+.2)
  assert.ok(e.stun>g.time)
  assert.equal(u.tremor,null)
})

test('a returning tower makes a Tremor bot pull back even after its target disappears',()=>{
  const {g,u,e}=duel(105,5)
  const d=g.defenses.find(t=>t.team&&t.lane===1&&t.tier===3)
  Object.assign(d,{x:60,y:50,stun:g.time+1.2})
  assert.ok(g.cast(u,2,{x:1,y:0,distance:2}))
  for(let i=0;i<34;i++)g.tick(1/30)
  const x=u.x
  assert.ok(x>52)
  e.hiddenUntil=g.time+5
  for(let i=0;i<14;i++)g.tick(1/30)
  assert.ok(u.x<x)
})

test('ranged bots shoot visible defenders from outside the ring without following them in',()=>{
  for(const kind of ['base','tower'])for(const id of [109,112]){
    const {g,u,e,act}=duel(id,5)
    const d=g.defenses.find(d=>d.team===1&&d.kind===kind&&(kind==='base'||d.tier===3))
    for(const other of g.defenses)if(other!==d&&other.team===1)other.hp=0
    Object.assign(d,{x:u.x+d.range+.6,y:u.y})
    u.next=0
    const start=u.x
    assert.equal(siege(g,u,e),'wait')
    act()
    assert.ok(g.shots.some(s=>s.u===u&&s.v===e),kind+' '+u.hero.name)
    for(let i=0;i<24;i++)g.tick(1/30)
    assert.ok(e.hp<e.max)
    assert.equal(d.focus??null,null)
    assert.equal(u.x,start)
    e.x=u.x+u.range+1
    act()
    assert.ok(u.x<=start)
  }
})

test('a lane mage backs away from an active tower defender and resumes with cover',()=>{
  const {g,u,e,act}=duel(106,9)
  const tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
  Object.assign(tower,{x:60,y:50})
  e.exposed=100
  assert.equal(siege(g,u,e),'wait')
  u.heroCombat=g.time
  assert.equal(siege(g,u,e),'leave')
  const start=u.x
  act()
  assert.ok(u.x<start)
  Object.assign(u,{x:46.9,y:50})
  assert.equal(siege(g,u,e),'wait')
  u.x=48
  assert.equal(siege(g,u,e),'leave')
  const range=u.range
  u.range=11
  assert.equal(siege(g,u,e),null)
  u.range=range
  tower.stun=g.time+2
  assert.equal(siege(g,u,e),null)
  tower.stun=0
  assert.equal(siege(g,u,e),'leave')
  g.add(0,'minion',tower,600,20,1)
  assert.equal(siege(g,u,e),null)
})

test('melee bots follow a visible retreat between swings and respect contact, vision and danger',()=>{
  for(const mode of ['follow','turn','early','hidden','stale','life','tower','warning','easy']){
    const {g,u,e}=duel(166,2.8)
    g.attack(u,e)
    g.time+=mode==='early'?.1:.25
    e.observed={at:g.time,life:e.life,speed:4,dx:1,dy:0}
    if(mode==='easy')g.difficulty='Easy'
    if(mode==='turn')e.observed.dx=-1
    if(mode==='stale')e.observed.at-=.3
    if(mode==='life')e.observed.life--
    if(mode==='hidden')g.concealed=()=>true
    if(mode==='tower')g.defenses.push({team:e.team,x:60.05,y:50,range:10,hp:1})
    if(mode==='warning')g.warnings.push({team:e.team,x:50.6,y:50,radius:.55})
    kite(g,u,e,2.8,1/30)
    assert.equal(u.x>50,mode==='follow',mode)
  }
})

test('Lian Po only rams into reach and chains Magma Slam when movement ends',()=>{
  const {g,u,e,act}=duel(105,6.6)
  for(const d of g.defenses)if(d.kind==='tower'&&d.team===1)d.hp=0
  u.y=e.y=48
  u.cd[2]=100
  act()
  assert.ok(!u.sweepDash)
  u.x=50;u.y=48;e.x=56.5
  act()
  assert.ok(u.sweepDash)
  for(let i=0;i<11;i++)g.tick(1/30)
  assert.ok(!u.magma)
  g.tick(1/30)
  assert.equal(u.sweepDash,null)
  assert.equal(u.magma.x,55)
  assert.equal(u.cd[0],0)
})

test('a silenced Dian Wei keeps moving and attacking',()=>{
  const {g,u,e}=duel(129,5)
  g.defend=()=>{}
  let attacks=0
  const attack=g.attack
  g.attack=function(from,...rest){if(from===u)attacks++;return attack.call(this,from,...rest)}
  u.cd=[99,99,99].map(n=>g.time+n)
  u.silence=g.time+3
  const x=u.x
  for(let i=0;i<80;i++)g.tick(1/30)
  assert.ok(u.x!==x)
  assert.ok(attacks>0)
})
test('a bot breaks a committed pursuit when its rival disappears from a crowded fight',()=>{
  for(const reason of ['visible','stealth','fog','untargetable','death','new life']){
    const {g,u,e}=duel(166,5),other=g.heroes[6]
    Object.assign(u,{cd:[100,100,100],commonReady:100})
    Object.assign(other,{x:44.98,y:50})
    // Two close changes of leader commit the bot to the eastern rival.
    for(const offset of [0,.15,-.15]){
      e.x+=offset
      other.x+=offset
      g.tick(1/30)
    }
    assert.ok(u.steering.until>g.time)
    const x=u.x,hp=other.hp
    e.x=55.55
    if(reason==='stealth')e.hiddenUntil=g.time+2
    if(reason==='fog')e.x=18
    if(reason==='untargetable')e.untargetableUntil=g.time+2
    if(reason==='death')g.hurt(u,e,1e6)
    if(reason==='new life')e.life++
    assert.equal(g.target(u,14),other)
    g.tick(1/30)
    if(reason==='visible'){
      assert.ok(u.x>x)
      continue
    }
    assert.ok(u.x<x,reason)
    for(let i=0;i<29;i++)g.tick(1/30)
    assert.ok(other.hp<hp,reason)
  }
})
test('a bot pulled between two goals settles on one instead of shivering',()=>{
  const {g,u}=duel(105,40),left={x:40,y:50},right={x:60,y:50}
  let last=0,flips=0
  for(let i=0;i<90;i++){
    const x=u.x
    g.time+=1/30
    g.steer(u,i%2?left:right,1/30)
    const way=Math.sign(u.x-x)
    if(way&&last&&way!==last)flips++
    if(way)last=way
  }
  assert.ok(flips<12,flips+' turns')
  assert.ok(Math.abs(u.x-50)>1)
})
test('a bot does not start a recall in front of an enemy wave',()=>{
  for(const wave of [true,false]){
    const {g,u,e,act}=duel(105,45)
    Object.assign(u,{x:36,y:64,hp:u.max*.1,retreat:true})
    if(wave)g.add(1,'minion',{x:u.x+7,y:u.y-7},2000,0,0)
    act()
    assert.equal(!!u.recall,!wave)
  }
})

function tempestDuel(slot,level='Standard',y=50,bot=118,gap=bot===193||bot===153?5.5:7,beforeDash){
  const pick=id=>heroes.find(h=>h.id===id)
  const g=new Match(pick(193),{autoAttack:false,leadAim:false,groupAim:false},null,heroes,null,level,null,pick(bot))
  const [v,u]=g.heroes
  const act=g.bot.bind(g)
  g.practice.ai=true
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.time=80
  Object.assign(u,{x:44,y:50,ranks:[1,1,1],nextShop:100,cd:[100,100,100],gold:0})
  u.cd[slot]=0
  Object.assign(v,{x:u.x+gap,y,ranks:[1,1,1],hp:6000,max:6000,nextShop:100,revealed:100})
  const step=n=>{while(n-->0)g.tick(1/tickRate)}
  beforeDash?.(g,u,v,step)
  assert.ok(g.cast(v,1,{x:0,y:y===50?1:-1}))
  return {g,u,v,step,cast:()=>act(u,1/tickRate)}
}

for(const [slot,name] of [[0,'Time Bomb'],[2,'Time Lapse']]){
  test('Sun Bin aims '+name+' through both steps of Blade Tempest above Easy difficulty',()=>{
    for(const [level,y,age] of [['Easy',50,0],['Standard',50,0],['Hard',54,6]]){
      const {g,v,step,cast}=tempestDuel(slot,level,y)
      step(age)
      cast()
      assert.equal(g.timeShots.length,1)
      step(30)
      assert.equal(slot?v.silence>g.time:!!v.bomb,level!=='Easy')
    }
  })

  test('Sun Bin saves '+name+' when a soldier blocks every line to the dashing hero',()=>{
    const {g,u,v,cast}=tempestDuel(slot)
    g.target=()=>v // Keep Kaizer selected instead of farming the blocker.
    g.add(0,'minion',{x:44.5,y:50},5000,0,0)
    cast()
    assert.equal(g.timeShots.length,0)
    assert.equal(u.cd[slot],0)
  })
}

test('Sun Bin still opens Time Lapse on a soldier when the field catches Kaizer mid-dash',()=>{
  const {g,v,step,cast}=tempestDuel(2,'Standard',54)
  g.target=()=>v
  const m=g.add(0,'minion',{x:46.5,y:50},5000,0,0)
  cast()
  assert.equal(g.timeShots.length,1)
  step(12)
  assert.equal(dist(g.timeFields[0],m),0)
  assert.ok(v.silence>g.time)
})

test('Vortex Brand leads Blade Tempest in either hero order and returns to the bot',()=>{
  for(const first of [true,false])for(const [level,y,age] of [['Easy',50,0],['Standard',50,0],['Hard',54,3]]){
    const {g,u,v,step,cast}=tempestDuel(0,level,y,193)
    if(first)g.heroes.reverse()
    if(level==='Hard')u.armorUntil=100
    step(age)
    cast()
    assert.ok(u.blade)
    const deadline=u.cd[0]
    step(34)
    assert.equal(v.hp<v.max,level!=='Easy')
    assert.equal(u.cd[0]<deadline,level!=='Easy')
  }
})

test('Vortex Brand spends its cooldown on a blocking soldier only for a bounce to Kaizer',()=>{
  for(const bounce of [true,false]){
    const {g,u,v,cast,step}=tempestDuel(0,'Standard',50,193)
    g.target=()=>v
    const m=g.add(0,'minion',{x:bounce?45.9:44.5,y:50.5},5000,0,0)
    cast()
    assert.equal(!!u.blade,bounce)
    assert.equal(u.cd[0]>0,bounce)
    if(bounce){
      step(7)
      assert.equal(u.blade.target,v)
      assert.ok(m.hp<m.max)
      step(23)
      assert.ok(v.hp<v.max)
    }
  }
})

test('the bot throws Vortex Brand at the current pose when stun cancels Blade Tempest',()=>{
  const {g,u,v,cast,step}=tempestDuel(0,'Hard',50,193)
  v.stun=g.time+1
  cast()
  assert.equal(u.blade.dy,0)
  step(18)
  assert.ok(v.hp<v.max)
  assert.equal(v.y,50)
})

for(const [bot,slot,name] of [[153,1,'Sling'],[109,0,'Soul Impact']]){
  test(name+' leads Blade Tempest in both directions regardless of hero order',()=>{
    for(const first of [true,false])for(const [level,y,age] of [['Easy',50,0],['Standard',50,0],['Hard',54,3]]){
      const {g,u,v,step,cast}=tempestDuel(slot,level,y,bot)
      if(first)g.heroes.reverse()
      step(age)
      cast()
      assert.ok(u.cd[slot]>g.time)
      step(30)
      assert.equal(v.hp<v.max,level!=='Easy')
      assert.equal((bot===153?v.dagger?.owner:v.captivator)===u,level!=='Easy')
    }
  })

  test(name+(bot===153?' clears':' pierces')+' another hero to reach Kaizer during Blade Tempest',()=>{
    const {g,v,step,cast}=tempestDuel(slot,'Standard',50,bot)
    const other=Object.assign(g.makeHero(heroes.find(h=>h.id===166),0,1),{x:47,y:50,revealed:100})
    g.heroes.push(other)
    g.units.push(other)
    g.target=()=>v
    cast()
    step(30)
    assert.ok(v.hp<v.max)
    assert.equal(other.hp<other.max,bot===109)
  })

  test(name+' is saved when Blade Tempest carries Kaizer beyond the launch range',()=>{
    const {g,u,v,cast}=tempestDuel(slot,'Standard',50,bot)
    Object.assign(u,{x:v.x,y:bot===153?43.2:40})
    assert.ok(dist(u,v)<(bot===153?7:11))
    cast()
    assert.equal(u.cd[slot],0)
  })

  test(name+' aims at the current pose if a stun cancels Blade Tempest',()=>{
    const {g,v,step,cast}=tempestDuel(slot,'Standard',50,bot)
    v.stun=g.time+1
    cast()
    step(24)
    assert.equal(v.y,50)
    assert.ok(v.hp<v.max)
  })
}

test('Oak Bolt tracks Blade Tempest at normal and capped attack speeds in either hero order',()=>{
  for(const first of [true,false])for(const [level,y,age,speed] of [
    ['Easy',50,0,0],['Standard',50,0,0],['Hard',54,6,200]
  ]){
    const {g,u,v,step,cast}=tempestDuel(0,level,y,174)
    if(first)g.heroes.reverse()
    step(age)
    u.bonus.speed=speed
    cast()
    assert.equal(u.oak?.rate,speed?2:1)
    step(32)
    assert.equal(v.hp<v.max,level!=='Easy')
  }
})

test('Oak Bolt avoids a visible soldier to preserve full power on the dashing hero',()=>{
  let direct
  for(const state of ['clear','hidden','visible']){
    const {g,u,v,step,cast}=tempestDuel(0,'Standard',50,174)
    g.target=()=>v
    const soldier=state!=='clear'&&g.add(0,'minion',{x:48,y:51.5},5000,0,0)
    if(state==='hidden')g.concealed=e=>e===soldier
    cast()
    const {damage,v:aim}=u.oak
    if(!soldier)direct=aim
    if(state==='hidden')assert.deepEqual(aim,direct)
    step(32)
    if(soldier)assert.equal(soldier.hp<soldier.max,state==='hidden')
    assert.equal(v.max-v.hp,damage*(state==='hidden'?.85:1))
  }
})

test('Xiao Qiao keeps both fan passes on Kaizer across Blade Tempest above Easy difficulty',()=>{
  for(const first of [true,false])for(const [level,y,gap] of [
    ['Easy',50,7],['Standard',50,7],['Hard',54,3.5]
  ]){
    const {g,u,v,step,cast}=tempestDuel(0,level,y,106,gap)
    if(first)g.heroes.reverse()
    cast()
    const fan=u.fan
    assert.ok(fan)
    step(60)
    assert.equal(fan.hits,level==='Easy'?0:2)
    assert.equal(v.max-v.hp,level==='Easy'?0:1.8*fan.power)
  }
})

test('the fan can hit twice on the turn tick but saves the throw if Kaizer dashes beyond the tip',()=>{
  for(const gap of [10.8,11.5]){
    const {u,v,step,cast}=tempestDuel(0,'Standard',50,106,gap)
    cast()
    if(gap===11.5){
      assert.ok(!u.fan)
      assert.equal(u.cd[0],0)
      continue
    }
    const fan=u.fan
    step(32)
    assert.equal(fan.hits,0)
    step(1)
    assert.equal(fan.hits,2)
    assert.equal(v.max-v.hp,1.8*fan.power)
  }
})

test('Xiao Qiao avoids a visible soldier to preserve power on both fan passes',()=>{
  const {g,u,v,step,cast}=tempestDuel(0,'Standard',50,106)
  g.target=()=>v
  const soldier=g.add(0,'minion',{x:48,y:50.5},5000,0,0)
  cast()
  const fan=u.fan
  step(60)
  assert.equal(soldier.hp,soldier.max)
  assert.equal(v.max-v.hp,1.8*fan.power)
})

function fanAfterShot(level='Standard',ticks=13){
  return tempestDuel(0,level,50,106,5,(g,u,v,step)=>{
    v.hp=50
    g.attack(u,v)
    step(ticks)
    assert.ok(g.shots.some(s=>s.u===u&&s.v===v&&!s.launch&&s.damage>v.hp))
  })
}

test('Xiao Qiao redirects the fan only to a visible survivor when her bolt will finish Kaizer',()=>{
  for(const state of ['solo','hidden','visible']){
    const {g,u,v,step,cast}=fanAfterShot()
    const other=Object.assign(g.makeHero(heroes.find(h=>h.id===166),0,1),{x:52,y:50})
    if(state!=='solo'){
      g.heroes.push(other)
      g.units.push(other)
      if(state==='hidden')g.concealed=e=>e===other
    }
    cast()
    assert.equal(!!u.fan,state==='visible')
    assert.equal(u.cd[0]>g.time,state==='visible')
    step(3)
    assert.equal(v.hp,0)
    step(50)
    assert.equal(other.hp<other.max,state==='visible')
  }
})

test('a late or shielded basic attack does not suppress the fan, and Easy keeps its original aim',()=>{
  for(const state of ['late','shield','Easy']){
    const {g,u,v,step,cast}=fanAfterShot(state==='Easy'?'Easy':'Hard',state==='late'?10:13)
    if(state==='shield')Object.assign(v,{shield:300,shieldUntil:g.time+2})
    cast()
    assert.ok(u.fan)
    if(state==='Easy')assert.equal(u.fan.dy,0)
    step(8)
    assert.equal(v.hp>0,state!=='Easy')
    step(25)
    assert.equal(v.hp,0)
  }
})

test('Angela can chain a ready spell on the Cinders release tick, but not an early basic attack',()=>{
  for(const next of [0,2,null]){
    const {g,u,act}=duel(142,6)
    if(next!==0)u.cd[0]=g.time+3
    if(next==null)u.cd[2]=g.time+3
    act()
    const orb=g.fireballs[0]
    assert.ok(orb.drawing)
    for(let n=0;n<5;n++)g.tick(1/30)
    assert.equal(u.action,'Spell2')
    g.tick(1/30)
    assert.ok(orb.launched)
    assert.equal(u.attackAt,undefined)
    if(next!=null)assert.ok(u.cd[next]>g.time)
    else{
      assert.equal(u.busy,80.3)
      for(let n=0;n<2;n++)g.tick(1/30)
      assert.equal(u.attackAt,undefined)
    }
  }
})
