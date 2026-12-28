import test from 'node:test'
import assert from 'node:assert/strict'
import {dodgeClearance} from '../web/difficulty.js'
import {evadeProjectile} from '../web/bot-combat.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'

const dt=1/30
function setup(id=112,distance=16){
  const g=new Match(heroes.find(h=>h.id===id)),caster=g.player,bot=g.heroes[5]
  g.wave=Infinity;g.time=80;g.defend=()=>{}
  Object.assign(caster,{x:50-distance,y:50,ranks:[1,1,1],mana:500})
  Object.assign(bot,{x:50,y:50,hero:heroes[0],range:22,busy:100,commonReady:100,shield:0})
  bot.hp=bot.max
  // Put the dodger near the edge of the shot at ordinary running speed.
  const think=g.bot.bind(g)
  g.bot=(u,t)=>{if(u===bot)think(u,t)}
  const tick=n=>{for(let i=0;i<n;i++)g.tick(dt)}
  const cast=i=>assert.ok(g.cast(caster,i,{x:1,y:0,distance}))
  return {g,caster,bot,tick,cast}
}

test('an incoming rocket gives a distant bot time to sidestep after sighting it',()=>{
  const {g,bot,cast,tick}=setup()
  g.scout(bot,{x:35,y:50},5,1)
  bot.y=50.9
  cast(1)
  tick(6)
  assert.equal(g.rockets[0].travel,0)
  tick(4)
  assert.equal(bot.y,50.9)
  tick(2)
  assert.ok(bot.y>50.9)
  tick(12)
  assert.ok(bot.y>51.5)
  assert.equal(g.rockets.length,1)
  assert.ok(g.rockets[0].x>bot.x)
})

test('a close rocket hits before a bot can escape',()=>{
  const {bot,cast,tick}=setup(112,7)
  cast(1)
  tick(6+8)
  assert.equal(bot.y,50)
  assert.ok(bot.hp<bot.max)
})

test('Oak Bolt windup is private, then the released bolt can be evaded',()=>{
  const {g,bot,cast,tick}=setup(174)
  g.scout(bot,{x:35,y:50},5,2)
  bot.y=50.75
  cast(0)
  tick(19)
  assert.ok(g.player.oak)
  tick(2)
  assert.equal(bot.y,50.75)
  tick(15)
  assert.ok(bot.y>51)
  assert.equal(bot.hp,bot.max)
})

test('bots can dodge the leading edge of Soul Impact but never read the windup',()=>{
  for(const distance of [11,7,11.01]){
    const {g,bot,cast,tick}=setup(109,distance)
    bot.speed=8 // 672.5 effective points after the curve
    bot.y=50.45
    bot.nextShop=Infinity
    cast(0)
    tick(10)
    assert.ok(g.dajiShots[0].drawing)
    assert.equal(bot.y,50.45)
    tick(5)
    assert.equal(bot.y,50.45)
    tick(12)
    if(distance===11)assert.ok(bot.y>52.25)
    else assert.equal(bot.y,50.45)
    assert.equal(bot.hp<bot.max,distance===7)
  }
})

test('bots sidestep a dagger and a vortex before direct impact',()=>{
  for(const id of [153,142]){
    const {bot,cast,tick}=setup(id,id===142?9:9.5)
    bot.y=id===142?50.45:51.1
    cast(1)
    tick(26)
    assert.ok(bot.y>(id===142?50.9:51.4))
    assert.ok(!bot.dagger)
    assert.ok(!(bot.stun>0))
  }
})

test('a teammate can spot a distant sun arrow, but losing vision resets reaction time',()=>{
  const {g,caster,bot}=setup(169,20)
  bot.y=51
  const arrow={u:caster,x:32.5,y:50,dx:1,dy:0,travel:0}
  g.sunArrows.push(arrow)
  g.units=[bot]
  const react=()=>{g.time+=dt;return evadeProjectile(g,bot,dt)}
  const scout=()=>g.scout(bot,arrow,6,1)
  scout()
  for(let i=0;i<5;i++)assert.equal(react(),false)
  g.scouts=[]
  assert.equal(react(),false)
  scout()
  // Close to within the dodge window after the scout regains sight.
  arrow.x=40.5
  for(let i=0;i<5;i++)assert.equal(react(),false)
  assert.equal(react(),true)
  assert.ok(bot.y>51)
})

test('a warning or unsupported tower blocks the preferred exit',()=>{
  for(const tower of [false,true]){
    const {g,bot,cast,tick}=setup(112,20)
    bot.speed=5.5;bot.nextShop=Infinity
    g.scout(bot,{x:30,y:50},12,1)
    if(tower)g.defenses=[{x:50,y:62,team:0,hp:5000,range:11}]
    else g.warn(g.player,{x:50,y:52},1,1)
    cast(1)
    tick(6+10)
    assert.ok(bot.y<50)
  }
})

test('friendly, spent, out-of-range and unreleased shots do not interrupt a bot',()=>{
  const {g,bot,caster}=setup()
  const p={u:caster,x:37,y:50,v:{x:1,y:0},left:14,width:1.4}
  g.daggers.push({...p,u:bot},{...p,seen:new Set([bot])},{...p,left:9})
  g.fireballs.push({...p,release:g.time+1})
  g.shots.push({...p,v:bot})
  for(let i=0;i<10;i++){
    g.time+=dt
    assert.equal(evadeProjectile(g,bot,dt),false)
  }
})

for(const [id,slot,name] of [[184,1,'Earworm'],[118,0,'Time Bomb']]){
  test(name+' can be avoided at maximum range but a close shot connects',()=>{
    const far=11
    for(const distance of [far,5]){
      const {g,bot,cast,tick}=setup(id,distance)
      // Pin movement speed to keep the outcome independent of draft stats.
      bot.nextShop=Infinity
      bot.speed=8 // 672.5 effective points after the curve
      bot.y=50.45
      cast(slot)
      tick(id===118?8:6)
      tick(3)
      assert.equal(bot.y,50.45)
      tick(13)
      if(distance===far){
        assert.ok(bot.y>=(id===118?51:51.25))
        assert.equal(bot.hp,bot.max)
      }else{
        assert.equal(bot.y,50.45)
        assert.ok(bot.hp<bot.max)
        assert.ok(id===184?bot.stun>g.time:bot.bomb)
      }
    }
  })

  test(name+' hits the visible minion first and a homing bounce does not prompt a sidestep',()=>{
    const {g,bot,cast,tick}=setup(id,11)
    const m=g.add(1,'minion',{x:48,y:50},5000,0,0)
    cast(slot)
    tick(id===118?9:7)
    tick(13)
    assert.ok(m.hp<5000)
    assert.equal(bot.y,50)
    if(id===184){
      assert.equal(g.notes[0].target,bot)
      tick(14)
      assert.equal(bot.y,50)
      assert.ok(bot.stun>g.time)
    }else assert.ok(m.bomb)
  })
}

test('Time Lapse allows a fight inside the ring before bots leave ahead of the delayed hit',()=>{
  const {g,bot,cast,tick}=setup(118,11)
  cast(2)
  tick(8)
  tick(22)
  const field=g.timeFields[0],warning=g.warnings.find(w=>w.kind==='timeLapse')
  assert.equal(warning.at,field.until)
  assert.equal(warning.radius,5)
  assert.equal(bot.x,field.x)
  assert.equal(bot.y,field.y)
  assert.ok(bot.silence>g.time)
  tick(75)
  assert.equal(bot.x,field.x)
  assert.equal(bot.y,field.y)
  const hp=bot.hp
  tick(76)
  assert.ok(Math.hypot(bot.x-field.x,bot.y-field.y)>5)
  assert.ok(bot.hp>=hp)
  assert.equal(g.timeFields.length,0)
  assert.ok(!g.warnings.includes(warning))
})

test('a sidestep must clear the shot at the actual sprint or slowed movement speed',()=>{
  for(const state of ['normal','slow','sprintUntil']){
    const {g,caster,bot}=setup(169,20)
    bot.speed=4
    bot.y=50.75
    if(state!=='normal')bot[state]=g.time+3
    // With 0.25s to contact, this exit needs 1.16 units of travel.
    const arrow={u:caster,x:50-17.5*.25-1.75,y:50,dx:1,dy:0,travel:0}
    g.sunArrows.push(arrow)
    g.scout(bot,arrow,6,1)
    for(let i=0;i<6;i++){
      g.time+=dt
      const step=evadeProjectile(g,bot,dt)
      assert.equal(step,i===5&&state==='sprintUntil')
    }
    assert.equal(bot.y>50.75,state==='sprintUntil')
    if(state==='normal'){
      bot.y=51.1
      assert.ok(evadeProjectile(g,bot,dt))
      bot.y=51.1
      bot.slow=g.time+1
      assert.ok(!evadeProjectile(g,bot,dt))
    }
  }
})

test('without allied vision the same distant rocket arrives too late to sidestep',()=>{
  const {bot,cast,tick}=setup()
  bot.y=50.9
  cast(1)
  tick(12)
  assert.equal(bot.y,50.9)
  tick(10)
  assert.ok(bot.hp<bot.max)
})

test('a visible Blossoming Fan near the shoulder can be dodged after release, never during windup',()=>{
  const {bot,caster,cast,tick}=setup(106,10)
  bot.y=51.5
  cast(0)
  tick(12)
  assert.ok(caster.fan.x!=null)
  assert.equal(bot.y,51.5)
  tick(9)
  assert.ok(bot.y>51.75)
  tick(37)
  assert.ok(!caster.fan)
  assert.equal(bot.hp,bot.max)
})

test('the second fan hit has a separate escape window that depends on sight of the caster',()=>{
  for(const mode of ['visible','hidden','center']){
    const {g,bot,caster,cast,tick}=setup(106,8)
    if(mode!=='center')bot.y=50.35
    cast(0)
    tick(18)
    if(mode==='hidden')caster.hiddenUntil=g.time+2
    tick(6)
    const afterFirst=bot.hp
    assert.ok(afterFirst<bot.max)
    assert.ok(caster.fan.seen.has(bot))
    tick(34)
    assert.ok(!caster.fan)
    if(mode==='visible'){
      assert.ok(bot.y>51.75)
      assert.equal(bot.hp,afterFirst)
    }else{
      assert.ok(bot.hp<afterFirst)
      if(mode==='center')assert.equal(bot.y,50)
    }
  }
})

test('a bot can start dodging a visible Garuda barrage before impact',()=>{
  const {g,bot,cast,tick}=setup(110,8)
  g.bot=(u,t)=>{if(u===bot)evadeProjectile(g,u,t)}
  cast(2)
  tick(30)
  assert.equal(bot.y,50)
  assert.equal(bot.hp,bot.max)
  tick(4)
  assert.ok(bot.y>50)
  assert.equal(bot.hp,bot.max)
  tick(2)
  assert.ok(bot.hp<bot.max)
  tick(23)
  assert.ok(bot.y>51.78&&bot.y<52,bot.y)
  const {hp,y,lastFight}=bot
  tick(60)
  assert.equal(bot.lastFight,lastFight)
  assert.ok(bot.hp>=hp)
  assert.equal(bot.y,y)
})

test('the barrage reaction restarts after fog and ends when Garuda scatters',()=>{
  const {g,caster,bot,cast,tick}=setup(110,8)
  g.bot=(u,t)=>{if(u===bot)evadeProjectile(g,u,t)}
  cast(2)
  tick(29)
  caster.hiddenUntil=g.time+dt*4
  tick(6)
  assert.equal(bot.y,50)
  tick(7)
  assert.ok(bot.y>50)
  const {y}=bot
  cast(2)
  assert.equal(caster.volley,null)
  assert.equal(evadeProjectile(g,bot,dt),false)
  assert.equal(bot.y,y)
})

test('an allied blocker screens the full fan until it moves aside',()=>{
  const {g,bot,cast,tick}=setup(110,8)
  const ally=g.add(bot.team,'minion',{x:45,y:50},5000,1,1)
  g.bot=(u,t)=>{if(u===bot)evadeProjectile(g,u,t)}
  cast(2)
  tick(40)
  assert.equal(bot.y,50)
  assert.equal(bot.hp,bot.max)
  assert.ok(ally.hp<ally.max)
  ally.y+=4
  tick(3)
  assert.ok(bot.y>50)
})

test('Time Lapse bots dodge a reachable splash and avoid a futile sidestep into the field',()=>{
  for(const [side,escapes] of [[4.65,true],[1,false]]){
    const {bot,cast,tick,g}=setup(118,11)
    bot.y=50+side
    g.settings.shotWarnings=false
    cast(2)
    tick(12)
    assert.equal(bot.y,50+side)
    tick(21)
    const field=g.timeFields[0]
    assert.equal(Math.hypot(bot.x-field.x,bot.y-field.y)>field.radius,escapes)
    assert.equal(bot.taken===0,escapes)
    assert.equal(bot.silence>g.time,!escapes)
    if(!escapes)assert.equal(bot.y,50+side)
  }
})

test('a fast bot completes its Earworm sidestep past the hitbox, then holds the safety margin',()=>{
  const {g,bot,cast,tick}=setup(184,11)
  bot.nextShop=Infinity
  bot.speed=10.55
  cast(1)
  const note=g.notes[0]
  // Five steps at the speed cap clear the projectile but leave only
  // 0.083 units of space. The sixth step completes the planned dodge.
  for(let i=0;i<22&&Math.abs(bot.y-50)<=note.width;i++)tick(1)
  const gap=()=>Math.abs(bot.y-50)-note.width
  assert.ok(gap()>0&&gap()<dodgeClearance)
  tick(1)
  assert.ok(gap()>dodgeClearance)
  const y=bot.y
  tick(1)
  assert.equal(bot.y,y)
  tick(12)
  assert.equal(bot.hp,bot.max)
})

test('a nearby Earworm that never threatened the bot does not start a clearance step',()=>{
  const {g,bot,cast,tick}=setup(184,11)
  bot.nextShop=Infinity
  cast(1)
  const y=bot.y=50+g.notes[0].width+dodgeClearance/2
  tick(18)
  assert.equal(bot.y,y)
  assert.equal(bot.hp,bot.max)
})
