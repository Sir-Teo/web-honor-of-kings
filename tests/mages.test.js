import test from 'node:test'
import assert from 'node:assert/strict'
import {statusList} from '../web/status-list.js'
import {skillDetails} from '../web/skill-details.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function duel(id){
  const g=new Match(heroes.find(h=>h.id===id)),p=g.player,e=g.heroes[5]
  Object.assign(p,{x:50,y:50,level:4,points:3})
  g.autoUpgrade(p)
  Object.assign(e,{x:56,y:50,stun:10})
  return {g,p,e}
}

test('Daji charms on impact, caps defense reduction and halves the four repeat hearts',()=>{
  const {g,p,e}=duel(109)
  g.bot=()=>{}
  Object.assign(e,{stun:0,hp:6000,max:6000,baseDefense:{resist:150}})
  p.magic=100
  assert.ok(g.cast(p,1))
  assert.equal(e.stun,0)
  g.tick(.3)
  assert.equal(e.stun,0)
  g.tick(.35)
  assert.equal(e.stun,0)
  g.tick(.01)
  assert.equal(e.stun,2.16)
  assert.equal(e.stacksMagic,1)
  assert.ok(Math.abs(e.hp-(6000-351*600/750))<.001)
  const before=e.hp
  assert.ok(g.cast(p,2))
  for(let i=0;i<28;i++)g.tick(1/30)
  assert.equal(e.stacksMagic,3)
  assert.equal(g.dajiShots.length,0)
  const damage=400*600*(1/706+.5/662+1.5/618)
  assert.ok(Math.abs(before-e.hp-damage)<.001)
  g.time=e.captivated
  g.cast(p,0)
  g.tick(.35)
  g.tick(.22)
  assert.equal(e.stacksMagic,1)
})

test('Soul Impact pierces once per enemy and stacks benefit allied magic attacks only',()=>{
  const {g,p,e}=duel(109)
  g.bot=()=>{}
  const far=g.add(1,'minion',{x:61,y:50},2500,10,2)
  p.level=15;p.ranks[0]=6;p.magic=50
  e.baseDefense={resist:172,armor:100}
  g.cast(p,0,{x:1,y:0})
  g.tick(.35)
  g.tick(.21)
  assert.equal(e.hp,e.max)
  g.tick(.03)
  assert.ok(Math.abs(e.max-e.hp-955*600/772)<.001)
  assert.equal(far.hp,2500)
  g.tick(.3)
  assert.equal(far.hp,2500-955)
  assert.equal(e.stacksMagic,1)
  const before=e.hp,ally=g.heroes[1]
  g.hurt(ally,e,700,true)
  g.hurt(ally,e,700)
  assert.ok(Math.abs(before-e.hp-1200)<.001)
  g.time=4
  g.hurt(ally,e,772,true)
  assert.ok(Math.abs(before-e.hp-1800)<.001)
})

test('a heart cannot follow a defeated target into its next life',()=>{
  const {g,p,e}=duel(109)
  g.bot=()=>{}
  assert.ok(g.cast(p,1))
  e.life++
  g.tick(.3)
  assert.equal(e.hp,e.max)
  assert.equal(e.stacksMagic,undefined)
  assert.equal(g.dajiShots.length,0)
})

test('Daji needs a nearby enemy for targeted abilities',()=>{
  const {g,p,e}=duel(109)
  e.x=90
  assert.equal(g.cast(p,1),false)
  assert.equal(g.cast(p,2),false)
  assert.equal(p.mana,p.maxMana)
})

test('fan travels both ways with progressive falloff to half damage',()=>{
  const {g,p,e}=duel(106)
  g.bot=()=>{}
  const far=g.add(1,'minion',{x:59.5,y:50},4000,0,2)
  p.magic=100;p.ranks[0]=2
  g.cast(p,0,{x:1,y:0})
  g.tick(.5)
  assert.equal(e.hp,e.max)
  g.tick(.15)
  const damage=715
  assert.equal(e.max-e.hp,damage)
  assert.equal(p.breeze,2.65)
  assert.equal(far.hp,far.max)
  g.tick(.35)
  assert.equal(far.max-far.hp,damage*.8)
  g.tick(1)
  assert.equal(e.max-e.hp,damage*1.5)
  assert.ok(Math.abs(far.max-far.hp-damage*1.4)<.001)
  assert.equal(p.fan,null)
})

test('moving after the turn redirects the fan into a new target',()=>{
  const {g,p,e}=duel(106)
  g.bot=()=>{}
  const other=g.add(1,'minion',{x:56,y:56},4000,0,2)
  g.cast(p,0,{x:1,y:0})
  g.tick(1.1)
  assert.equal(p.fan.left,0)
  const before=e.hp
  p.y=60
  g.tick(1.2)
  assert.equal(p.fan,null)
  assert.equal(e.hp,before)
  assert.ok(other.hp<other.max)
})

test('whirlwind launches only targets still in its area after the windup',()=>{
  const {g,p,e}=duel(106)
  g.bot=()=>{}
  p.magic=200
  const escaped=g.add(1,'minion',e,1000,0,2)
  const immune=g.add(1,'minion',e,1000,0,2)
  immune.indomitable=2;e.stun=0
  g.cast(p,1,{x:1,y:0,distance:6})
  g.tick(.2)
  assert.equal(e.hp,e.max)
  escaped.y+=6
  g.tick(.365)
  assert.equal(e.hp,e.max)
  g.tick(.001)
  assert.equal(e.hp,e.max-400)
  assert.equal(e.launchedUntil,e.stun)
  assert.equal(e.launchDuration,1.5)
  assert.equal(escaped.hp,escaped.max)
  assert.equal(immune.hp,600)
  assert.equal(immune.launchedUntil,undefined)
})

test('meteor storm prioritizes heroes, halves repeats and caps hits per enemy at four',()=>{
  const {g,p,e}=duel(106)
  g.bot=()=>{}
  const minion=g.add(1,'minion',{x:51,y:50},5000,50,3)
  p.magic=100
  g.cast(p,2)
  g.tick(.05)
  assert.equal(e.hp,e.max)
  assert.ok(!p.breeze)
  g.tick(.016)
  assert.equal(p.breeze,6.066)
  for(let i=0;i<58;i++)g.tick(1/30)
  assert.equal(minion.hp,minion.max)
  assert.equal(e.hp,e.max-1250)
  for(let i=0;i<130;i++)g.tick(1/30)
  assert.equal(e.taken,1250)
  assert.equal(e.hp,e.max-1250+e.hero.regen)
  assert.equal(minion.hp,minion.max-1250)
})

test('Angela passes through a wave, stops at the first hero and reduces repeat damage',()=>{
  const {g,p,e}=duel(142)
  const wave=g.add(1,'minion',{x:55,y:50},4000,10,2)
  const behind=g.add(1,'minion',{x:61,y:50},4000,10,2)
  p.level=1;p.ranks[0]=1
  assert.ok(g.cast(p,0))
  g.bot=()=>{};g.wave=Infinity
  for(let i=0;i<27;i++)g.tick(1/30)
  assert.equal(wave.hp,4000-(280+4*84+10*10))
  assert.equal(behind.hp,4000)
  assert.equal(e.burning,5)
  assert.equal(p.blaze,10)
  assert.ok(p.blazeUntil>3&&p.blazeUntil<=g.time+3)
  e.common='cleanse'
  assert.ok(g.useCommon(e))
  assert.equal(e.burningUntil,0)
  assert.equal(p.blaze,10)
})

test('Angela gains no stacks on a blocked cast and expired stacks reset',()=>{
  const {g,p,e}=duel(142)
  e.shroud=1
  assert.ok(g.cast(p,0))
  g.bot=()=>{};g.wave=Infinity
  for(let i=0;i<27;i++)g.tick(1/30)
  assert.ok(!p.blaze)
  assert.ok(!e.burning)
  Object.assign(p,{blaze:10,blazeUntil:2})
  Object.assign(e,{burning:10,burningUntil:2})
  g.time=6
  assert.ok(g.cast(p,0))
  g.bot=()=>{};g.wave=Infinity
  for(let i=0;i<27;i++)g.tick(1/30)
  assert.equal(p.blaze,5)
  assert.equal(e.burning,5)
})

test('Angela’s full-hit totals match each skill from an unmarked target through the Burning cap',()=>{
  for(const i of [0,1,2])for(const level of [4,15]){
    const {g,p,e}=duel(142)
    g.bot=g.defend=()=>{};g.wave=Infinity
    Object.assign(p,{level,magic:123,ranks:level===15?[6,6,3]:[2,1,1]})
    const hits=[]
    g.hurt=(u,v,damage)=>{if(u===p&&v===e)hits.push(damage)}
    const details=skillDetails(p,i,g.time)
    assert.ok(g.cast(p,i,{x:1,y:0,distance:6}))
    for(let n=0;n<102;n++)g.tick(1/30)
    assert.equal(hits.length,[5,6,12][i])
    assert.equal(e.burning,Math.min(10,hits.length))
    assert.equal(details.at(-1),Math.round(hits.reduce((n,d)=>n+d,0))+' total for '+hits.length+' hits from 0 stacks')
  }
})

test('Angela’s shield timer follows damage, early Stop, shield break and the original expiry tick',()=>{
  for(const broken of [false,true]){
    const {g,p,e}=duel(142)
    g.bot=g.defend=()=>{};g.wave=Infinity
    g.time=1/30
    const guard=()=>statusList(g).find(s=>s.key==='shieldUntil')
    assert.ok(g.cast(p,2,{x:1,y:0}))
    assert.equal(guard().timer,'3.3s')
    assert.equal(guard().end,100/30)
    g.tick(.5)
    g.hurt(e,p,600,true)
    assert.ok(g.cast(p,2))
    assert.deepEqual(guard().label,['Control immunity · 2.8s','250 shield'])
    if(broken)g.hurt(e,p,250,true)
    for(let n=0;n<83;n++)g.tick(1/30)
    assert.equal(guard()?.timer,broken?undefined:'0.1s')
    assert.equal(p.indomitable>g.time,!broken)
    g.tick(1/30)
    assert.equal(guard(),undefined)
    assert.equal(p.shield,0)
    assert.ok(!(p.indomitable>g.time))
  }
})

test('Angela steers without walking, then cancels the beam without paying twice',()=>{
  const {g,p}=duel(142)
  assert.ok(g.cast(p,2,{x:1,y:0}))
  const mana=p.mana,ready=p.cd[2]
  assert.equal(p.shield,850)
  assert.equal(p.indomitable,3.3)
  assert.equal(g.cast(p,2),false)
  g.input.move={x:0,y:1}
  for(let j=0;j<15;j++)g.tick(1/30)
  assert.ok(p.face.y>.99)
  assert.equal(p.x,50)
  assert.equal(p.y,50)
  assert.ok(g.cast(p,2))
  assert.equal(p.beam,0)
  assert.equal(p.indomitable,3.3)
  assert.equal(p.shield,850)
  g.tick(1/30)
  assert.ok(p.y>50)
  assert.ok(p.mana>=mana)
  assert.equal(p.cd[2],ready)
})

test('mouse steering follows the cursor and breaking the beam shield ends immunity',()=>{
  const {g,p,e}=duel(142)
  g.cast(p,2,{x:1,y:0})
  g.input.beamAim={x:0,y:-1}
  g.input.move={x:0,y:1}
  g.tick(1/30)
  assert.ok(p.face.y<0)
  g.hurt(e,p,1000,true)
  assert.equal(p.indomitable,0)
  assert.ok(p.beam>g.time)
})

test('Cinders shows actual slow strength and resistance time, and Purify clears both debuffs',()=>{
  for(const boots of [0,1422]){
    const hero=id=>heroes.find(h=>h.id===id)
    const g=new Match(hero(166),{autoAttack:false},null,heroes,null,'Standard',null,hero(142))
    const [p,a]=g.heroes
    g.bot=g.defend=()=>{};g.wave=Infinity
    Object.assign(p,{x:50,y:50,boots,common:'cleanse',commonReady:0,nextShop:100})
    Object.assign(a,{x:44,y:50,ranks:[1,6,1]})
    const slow=()=>statusList(g).find(s=>s.key==='cinderSlow')
    assert.ok(g.cast(a,1,{x:1,y:0}))
    for(let i=0;i<30&&!slow();i++)g.tick(1/30)
    assert.equal(slow().timer,boots?'1.2s':'1.5s')
    assert.equal(slow().detail,'Chaos Cinders reduces your movement speed by 60%.')
    assert.ok(slow().negative)
    assert.ok(statusList(g).some(s=>s.key==='burning'))
    assert.ok(g.useCommon(p))
    assert.equal(slow(),undefined)
    assert.ok(!statusList(g).some(s=>s.key==='burning'))
    for(let i=0;i<15;i++)g.tick(1/30)
    assert.equal(slow(),undefined)
  }
})

test('Chaos Cinders stops at the first minion and hits enemies entering the vortex',()=>{
  const {g,p,e}=duel(142)
  g.bot=()=>{};g.wave=Infinity
  const wave=g.add(1,'minion',{x:54,y:50},4000,10,2)
  Object.assign(e,{stun:0,x:60})
  p.ranks[1]=6;p.magic=100
  const hits=[]
  g.hurt=(_,target,n)=>hits.push([target.x,n])
  g.cast(p,1,{x:1,y:0})
  g.tick(.2)
  assert.equal(hits.length,0)
  g.tick(.23)
  assert.equal(g.fireballs.length,0)
  assert.equal(g.cinders[0].x,53.25)
  assert.equal(wave.stun,g.time+1)
  assert.equal(wave.cinderRate,.6)
  assert.deepEqual(hits,[[54,270]])
  e.x=55.9;wave.y=58
  g.tick(.5)
  assert.equal(e.stun,0)
  assert.equal(e.cinderSlow,g.time+1.5)
  g.tick(2.51)
  assert.equal(hits.length,6)
  assert.equal(e.burning,5)
  assert.equal(g.cinders.length,0)
})

test('Chaos Cinders forms a vortex at maximum range on a miss',()=>{
  const {g,p,e}=duel(142)
  g.bot=()=>{};g.wave=Infinity
  e.y=60
  p.ranks[1]=1
  g.cast(p,1,{x:1,y:0})
  g.tick(.9)
  assert.equal(g.cinders[0].x,60)
  assert.equal(g.cinders[0].y,50)
  assert.ok(!p.blaze)
  e.x=60;e.y=50;e.stun=0
  g.tick(.5)
  assert.equal(e.stun,0)
  assert.equal(e.burning,1)
})

test('Blazing Brilliance strikes at most twelve times and stacks Burning up to ten',()=>{
  const {g,p,e}=duel(142)
  g.bot=()=>{};g.wave=Infinity
  p.ranks[2]=3;p.magic=100
  const hits=[]
  g.hurt=(_,target,n)=>hits.push(n)
  g.cast(p,2,{x:1,y:0})
  assert.equal(p.shield,1838)
  for(let i=0;i<65;i++)g.tick(1/30)
  assert.equal(hits.length,8)
  for(let i=65;i<99;i++)g.tick(1/30)
  assert.equal(hits.length,12)
  assert.equal(hits[0],251)
  assert.equal(e.burning,10)
  assert.equal(hits.at(-1),hits.at(-2))
})

test('Angela bots lead with Chaos Cinders and turn a channel only toward visible heroes',()=>{
  const {g,p,e}=duel(142)
  g.player=e
  p.x=50;p.y=50
  g.time=45;g.wave=Infinity
  g.bot(p,.03)
  assert.equal(g.fireballs.length,1)
  assert.ok(g.fireballs[0].slow)
  assert.equal(g.cast(p,2,{x:1,y:0}),false)
  g.bot=()=>{}
  g.tick(.2)
  assert.ok(g.fireballs[0].launched)
  assert.ok(g.cast(p,2,{x:1,y:0}))
  e.y=55
  g.tick(.1)
  assert.equal(p.face.y,0)
  g.tick(.1)
  assert.equal(p.face.y,0)
  g.tick(.1)
  assert.ok(p.face.y>0&&p.face.y<.32)
  const heading={...p.face}
  e.hiddenUntil=g.time+3
  g.tick(.1)
  assert.deepEqual(p.face,heading)
})

test('Strike a Pose follows cursor distance or drag strength, keeping quick tap and portrait priority',()=>{
  for(const [aim,lock,far] of [
    [null,false,false],
    [{x:1,y:0,distance:10},false,true],
    [{x:1,y:0,fraction:.95},false,true],
    [{x:1,y:0,fraction:.95},true,false]
  ]){
    const {g,p,e}=duel(109),other=g.heroes[6]
    Object.assign(other,{x:57.5,y:50,revealed:10})
    g.add(1,'minion',{x:50.1,y:50},1000,0,1)
    if(lock)assert.ok(g.lockHero(e))
    assert.ok(g.cast(p,1,aim))
    assert.equal(g.dajiShots[0].target,far?other:e)
  }
})

test('Daji skips untargetable enemies at cast time and between Heartbreaker launches',()=>{
  const {g,p,e}=duel(109)
  g.bot=g.defend=()=>{}
  e.invulnerable=3
  const mana=p.mana
  assert.equal(g.cast(p,1),false)
  assert.equal(g.cast(p,2),false)
  assert.equal(p.mana,mana)
  e.invulnerable=0
  assert.ok(g.cast(p,2))
  g.tick(.099)
  assert.equal(g.dajiShots.length,0)
  g.tick(.001)
  assert.equal(g.dajiShots.length,1)
  e.invulnerable=5
  g.tick(.12)
  assert.equal(g.dajiShots.length,1)
  g.tick(.5)
  assert.equal(e.hp,e.max)
  assert.equal(e.stacksMagic,undefined)
})

test('Purify clears the charm timer before an unrelated stun and new Captivate stack',()=>{
  const {g,p,e}=duel(109)
  g.bot=g.defend=()=>{}
  Object.assign(e,{stun:0,common:'cleanse',commonReady:0,boots:1422,hp:8000,max:8000})
  assert.ok(g.cast(p,1))
  g.tick(.3)
  g.tick(.36)
  assert.equal(e.charmEnd,g.time+1.5*.75)
  assert.ok(g.useCommon(e))
  e.stun=g.time+1
  g.cast(p,0,{x:1,y:0})
  g.tick(.35)
  g.tick(.25)
  assert.ok(e.captivated>g.time&&e.stun>g.time)
  assert.equal(e.charmEnd,0)
})

test('Meteor Storm skips invulnerable heroes and switches back when they can be hit',()=>{
  const {g,p,e}=duel(106)
  g.bot=g.defend=()=>{}
  const m=g.add(1,'minion',{x:52,y:50},4000,0,1)
  e.invulnerable=.45
  g.cast(p,2)
  g.tick(.066)
  assert.equal(g.fx.find(f=>f.kind==='meteor').target,m)
  g.tick(.399)
  assert.equal(m.hp,4000)
  g.tick(.001)
  assert.equal(m.hp,3600)
  g.tick(.1)
  assert.equal(g.fx.find(f=>f.kind==='meteor').target,e)
  g.tick(.4)
  assert.equal(e.hp,e.max-400)
})

test('Whirlwind switches from warning to vortex on launch and cancels on death during windup',()=>{
  for(const interrupted of [true,false]){
    const {g,p,e}=duel(106)
    g.bot=g.defend=()=>{}
    g.cast(p,1,{x:1,y:0,distance:6})
    g.tick(.065)
    assert.equal(g.fx.some(f=>f.kind==='whirlwind'),false)
    g.tick(.001)
    const wind=g.fx.find(f=>f.kind==='whirlwind')
    assert.ok(Math.abs(wind.duration-.5)<1e-9)
    assert.ok(!wind.active)
    if(interrupted)g.hurt(e,p,1e6)
    g.tick(.5)
    assert.equal(g.fx.includes(wind),!interrupted)
    if(interrupted)assert.equal(e.launchedUntil,undefined)
    else{
      assert.ok(wind.active)
      assert.ok(Math.abs(wind.start-g.time)<1e-9)
      assert.equal(e.launchedUntil,g.time+1.5)
      assert.equal(wind.start+wind.duration,2.366)
    }
  }
})

test('Honeysweet Breeze detaches at release but a canceled windup clears the tell for bots and players',()=>{
  for(const delay of [.065,.265,.266,.565,.6]){
    const {g,p,e}=duel(106)
    g.bot=g.defend=()=>{}
    e.level=15
    g.cast(p,1,{x:1,y:0,distance:6})
    g.tick(delay)
    g.hurt(e,p,1e6,false,true)
    if(delay<.266){
      g.tick(.266-delay)
      assert.equal(g.warnings.length,0)
      assert.ok(!g.fx.some(f=>f.kind==='whirlwind'))
    }
    const late=g.add(1,'minion',{x:56,y:50},1000,0,2)
    g.tick(.73-g.time)
    assert.equal(!!e.launchedUntil,delay>=.266)
    assert.equal(late.hp,delay>=.266?700:1000)
    assert.ok(!p.breeze)
  }
})

test('defeat cancels the whole barrage until its shared release frame',()=>{
  for(const [delay,count] of [[.1,0],[.199,0],[.2,5],[.21,5]]){
    const {g,p,e}=duel(142)
    g.bot=g.defend=()=>{};g.wave=Infinity
    g.cast(p,0,{x:1,y:0})
    g.tick(delay)
    g.hurt(e,p,1e6,false,true)
    g.tick(.8)
    assert.equal(g.fireballs.length,0)
    assert.equal(e.burning||0,count)
    assert.equal(p.hp,0)
    assert.equal(p.blazeUntil,0)
  }
})

test('a flying Chaos Cinders can stun after defeat and all six pulses use cast-time Burning damage',()=>{
  const {g,p,e}=duel(142)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{level:1,magic:0,vamp:.5})
  p.ranks[1]=1
  Object.assign(e,{hp:9000,max:9000,stun:0,baseDefense:{resist:0}})
  g.cast(p,1,{x:1,y:0})
  g.tick(.2)
  assert.equal(g.cinders.length,0)
  g.hurt(e,p,1e6,false,true)
  p.magic=900
  g.tick(.37)
  assert.equal(g.cinders.length,1)
  assert.equal(e.stun,g.time+1)
  assert.equal(e.burning,1)
  for(let i=0;i<5;i++)g.tick(.5)
  assert.equal(e.burning,6)
  assert.equal(e.cinderSlow,g.time+1.5)
  assert.equal(p.damage,6*125+15*10)
  assert.equal(p.hp,0)
  assert.equal(p.blazeUntil,0)
  g.tick(.51)
  assert.equal(g.cinders.length,0)
})

test('a lingering vortex can trade kills but a defeated Angela cannot keep channeling',()=>{
  const {g,p,e}=duel(142)
  g.bot=g.defend=()=>{};g.wave=Infinity
  g.cast(p,1,{x:1,y:0})
  g.tick(.57)
  assert.equal(g.cinders[0].ticks,1)
  g.cast(p,2,{x:1,y:0})
  assert.ok(p.beam>g.time)
  g.hurt(e,p,1e6,false,true)
  e.xp=0
  e.hp=10
  g.tick(.3)
  assert.equal(e.hp,10)
  g.tick(.21)
  assert.deepEqual(g.score,[1,1])
  assert.equal(g.combatLog.at(-1).killer,p.hero)
  assert.equal(p.kills,1)
  assert.equal(p.hp,0)
  assert.equal(p.blazeUntil,0)
})

test('a pre-revival vortex still affects new entrants without giving the new life a speed buff',()=>{
  const {g,p,e}=duel(142)
  g.bot=g.defend=()=>{};g.wave=Infinity
  g.cast(p,1,{x:1,y:0})
  g.tick(.57)
  g.hurt(e,p,1e6,false,true)
  const newcomer=g.heroes[6]
  Object.assign(newcomer,{x:e.x,y:e.y})
  g.respawn(p)
  g.tick(.5)
  assert.equal(newcomer.burning,1)
  assert.ok(newcomer.cinderSlow>g.time)
  assert.equal(newcomer.stun,0)
  assert.ok(p.hp)
  assert.equal(p.blazeUntil,0)
})

test('Blazing Brilliance spreads twelve strikes over three seconds and releases on the 99th tick',()=>{
  const {g,p,e}=duel(142)
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(e,{hp:20000,max:20000})
  const hits=[],hurt=g.hurt.bind(g)
  g.hurt=(u,v,...args)=>{
    if(u===p&&v===e)hits.push(g.time)
    return hurt(u,v,...args)
  }
  g.cast(p,2,{x:1,y:0})
  for(let n=1;n<=99;n++)g.tick(1/30)
  assert.equal(hits.length,12)
  for(const [j,t] of hits.entries())assert.ok(Math.abs(t-Math.ceil(9+j*7.5)/30)<1e-8)
  assert.equal(p.shield,0)
  assert.ok(!(p.indomitable>g.time))
  assert.ok(!(p.beam>g.time))
})

test('cancelling a damaged shield stops all pending strikes without refilling or extending it',()=>{
  for(const broken of [false,true]){
    const {g,p,e}=duel(142)
    g.bot=g.defend=()=>{};g.wave=Infinity
    p.indomitable=1
    g.cast(p,2,{x:1,y:0})
    g.tick(.5)
    g.hurt(e,p,600,true)
    assert.ok(g.cast(p,2))
    const damage=p.damage
    assert.equal(p.shield,250)
    assert.equal(p.shieldUntil,3.3)
    if(broken){
      g.hurt(e,p,250,true)
      assert.equal(p.shield,0)
      assert.equal(p.indomitable,1)
    }
    g.tick(2.79)
    assert.equal(p.shield,broken?0:250)
    g.tick(.02)
    assert.equal(p.shield,0)
    assert.equal(p.damage,damage)
  }
})

test('a stunned bot leaves Chaos Cinders after control returns, before the last pulse',()=>{
  const {g,p,e}=duel(142)
  const bot=g.bot.bind(g)
  g.wave=Infinity
  Object.assign(e,{stun:0,x:54,y:50,commonReady:99,gold:0,cd:[99,99,99]})
  g.bot=(h,dt)=>{if(h===e&&g.cinders.length)bot(h,dt)}
  assert.ok(g.cast(p,1,{x:1,y:0}))
  for(let i=0;i<24;i++)g.tick(1/30)
  const c=g.cinders[0]
  assert.equal(c.first,e)
  assert.ok(e.stun>g.time)
  assert.equal(e.x,54)
  assert.equal(e.y,50)
  for(let i=0;i<80&&c.ticks<6;i++)g.tick(1/30)
  assert.ok(Math.hypot(e.x-c.x,e.y-c.y)>c.radius)
  assert.equal(c.ticks,6)
  assert.ok(e.burning<6)
})

test('Honeysweet Breeze catches late arrivals once within its 200 ms active window',()=>{
  const {g,p,e}=duel(106)
  g.bot=g.defend=()=>{}
  const m=g.add(1,'minion',{x:56,y:52.41},3000,0,0)
  const late=g.add(1,'minion',{x:56,y:52.41},3000,0,0)
  assert.ok(g.cast(p,1,{x:1,y:0,distance:6}))
  for(let i=0;i<21;i++)g.tick(1/30)
  assert.equal(m.hp,m.max)
  m.y=52.39
  g.tick(1/30)
  late.y=52.39
  g.tick(1/30)
  assert.equal(e.max-e.hp,300)
  assert.equal(m.max-m.hp,300)
  assert.equal(m.launchDuration,1.5)
  assert.equal(late.hp,late.max)
})

test('Meteor Storm checks the eight-unit radius at each selection and tracks the chosen target',()=>{
  const {g,p,e}=duel(106)
  g.bot=g.defend=()=>{}
  e.x=58.01
  g.cast(p,2)
  g.tick(.066)
  assert.ok(!g.fx.some(f=>f.kind==='meteor'))
  e.x=58
  g.tick(.5)
  assert.equal(g.fx.find(f=>f.kind==='meteor').target,e)
  e.x=59
  g.tick(.4)
  assert.equal(e.max-e.hp,400)
  g.tick(.1)
  assert.ok(!g.fx.some(f=>f.kind==='meteor'))
})
