import test from 'node:test'
import assert from 'node:assert/strict'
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
  const think=g.bot.bind(g)
  g.bot=(u,t)=>{if(u===bot)think(u,t)}
  const tick=n=>{for(let i=0;i<n;i++)g.tick(dt)}
  const cast=i=>assert.ok(g.cast(caster,i,{x:1,y:0,distance}))
  return {g,caster,bot,tick,cast}
}

test('an incoming rocket gives a distant bot time to sidestep after sighting it',()=>{
  const {g,bot,cast,tick}=setup()
  cast(1)
  tick(5)
  assert.equal(bot.y,50)
  tick(2)
  assert.ok(bot.y>50)
  tick(10)
  assert.ok(bot.y>51.5)
  assert.equal(g.rockets.length,1)
  assert.ok(g.rockets[0].x>bot.x)
})

test('a close rocket hits before a bot can escape',()=>{
  const {bot,cast,tick}=setup(112,7)
  cast(1)
  tick(8)
  assert.equal(bot.y,50)
  assert.ok(bot.hp<bot.max)
})

test('Oak Bolt windup is private, then the released bolt can be evaded',()=>{
  const {bot,cast,tick}=setup(174)
  cast(0)
  tick(30)
  assert.equal(bot.y,50)
  tick(17)
  assert.ok(bot.y>51.7)
})

test('bots sidestep a dagger and a vortex before direct impact',()=>{
  for(const id of [153,142]){
    const {bot,cast,tick}=setup(id,13)
    cast(1)
    tick(26)
    assert.ok(bot.y>51.4)
    assert.ok(!bot.dagger)
    assert.ok(!(bot.stun>0))
  }
})

test('a teammate can spot a distant sun arrow, but losing vision resets reaction time',()=>{
  const {g,caster,bot}=setup(169,20)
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
  for(let i=0;i<5;i++)assert.equal(react(),false)
  assert.equal(react(),true)
  assert.ok(bot.y>50)
})

test('a warning or unsupported tower blocks the preferred exit',()=>{
  for(const tower of [false,true]){
    const {g,bot,cast,tick}=setup(112,20)
    g.scout(bot,{x:30,y:50},12,1)
    if(tower)g.defenses=[{x:50,y:62,team:0,hp:5000,range:11}]
    else g.warn(g.player,{x:50,y:52},1,1)
    cast(1)
    tick(10)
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
