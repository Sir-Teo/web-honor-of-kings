import test from 'node:test'
import assert from 'node:assert/strict'
import {attackRate} from '../web/attack-speed.js'
import {popularLoadouts} from '../web/popular-loadouts.js'
import {arcana,bonuses,colors,count,pageFor,preset,presets,summary} from '../web/arcana.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {purchase,sell,indexOf} from '../web/equipment.js'

test('level five pages have 10 slots per color and all 30 stones have labeled bonuses',()=>{
  assert.equal(arcana.length,30)
  for(const [,stats] of arcana)assert.ok(summary(stats).every(([name,value])=>name&&value.startsWith('+')))
  for(const name of Object.keys(presets)){
    const page=preset(name)
    assert.deepEqual(colors.map((_,i)=>count(page,i)),[10,10,10])
  }
  assert.deepEqual(bonuses(preset('Physical')),{attack:29,physicalPierce:100,speed:10,swift:10})
  assert.deepEqual(bonuses(preset('Magic')),{magic:42,magicPierce:88,speed:16,swift:10})
})
test('invalid or overfull pages fall back to a full recommendation',()=>{
  for(const page of [null,[1],Array(30).fill(10),Array(30).fill(-1),Array(30).fill('1'),Array(30)]){
    assert.deepEqual(pageFor(heroes[0],{166:page}),preset('Tank'))
  }
})
test('pages are locked at spawn and persist through a purchase, sale and level up',()=>{
  const page=preset('Physical')
  page[8]=7;page[7]=3
  const g=new Match(heroes[0],{arcana:{166:page}}),p=g.player
  page[8]=0
  assert.equal(p.arcana[8],7)
  assert.equal(p.atk,207.6)
  assert.ok(g.heroes.every(h=>h.arcana.length===30))
  assert.ok(purchase(p,indexOf(1111)))
  assert.equal(p.atk,227.6)
  sell(p,0)
  assert.equal(p.atk,207.6)
  p.xp=160;g.tick(1/30)
  assert.equal(p.atk,220.6)
  assert.equal(p.bonus.physicalPierce,89.2)
})
test('flat pierce is distinct from percentage pierce and cannot make defense negative',()=>{
  const g=new Match(heroes[0],{arcana:{166:preset('Physical')}}),p=g.player,e=g.heroes[5]
  assert.deepEqual(e.baseDefense,{armor:150,resist:75})
  e.bonus={armor:50,resist:0}
  const hp=e.hp
  g.hurt(p,e,700)
  assert.equal(hp-e.hp,600)
  const mage=g.heroes.find(h=>h.hero.id===142)
  assert.equal(mage.bonus.magicPierce,88)
  g.hurt(mage,e,700,true)
  assert.equal(hp-e.hp,1300)
})

test('critical damage and recovery use the equipped page in a prepared match',()=>{
  const g=new Match(heroes[0],{arcana:{166:preset('Critical')}}),p=g.player
  g.bot=g.defend=()=>{};g.wave=Infinity
  Object.assign(p,{x:50,y:50,critCharge:93})
  const enemy=g.add(1,'minion',{x:52,y:50},5000,0,0)
  g.attack(p,enemy)
  assert.equal(g.shots[0].critical,true)
  assert.equal(g.shots[0].damage,p.atk*2.21)
  const tank=g.heroes.find(h=>h.hero.id===105)
  Object.assign(tank,{x:50,y:50,hp:2000,combatUntil:10})
  for(let i=0;i<150;i++)g.tick(1/30)
  assert.ok(Math.abs(tank.hp-(2000+tank.hero.regen+50))<1e-6)
})

test('prepared teams finish a match with a full page per player',()=>{
  const g=new Match(heroes[0],{arcana:{}})
  for(let i=0;i<54000&&g.winner===null;i++)g.tick(1/30)
  assert.notEqual(g.winner,null)
  assert.equal(g.bases[1-g.winner].hp,0)
  assert.ok(g.heroes.every(u=>Number.isFinite(u.hp)&&u.arcana.reduce((a,b)=>a+b)===30))
})

for(const [id,swift,rate] of [[169,10,1.2],[112,10,1.2],[174,7,1.17]]){
  const hero=heroes.find(h=>h.id===id)
  test(hero.name+' uses the first Popular page for walking and attacking unless a page was saved',()=>{
    const g=new Match(hero,{arcana:{}}),p=g.player
    Object.assign(p,{x:50,y:50})
    assert.deepEqual(p.arcana,popularLoadouts(hero)[0].arcana[id])
    assert.deepEqual(p.arcanaStats,{attack:9,physicalPierce:64,crit:16,speed:swift,swift,...(id===174?{drain:4.8}:{})})
    const period=id===169?.95:id===112?.8:1
    for(const [item,move,attack] of [[null,370,rate],[1411,400,rate],[1425,420,rate+.2]]){
      if(item){
        if(item===1425)p.gold+=400
        assert.ok(purchase(p,indexOf(item)))
      }
      assert.ok(Math.abs(g.walkSpeed(p)*100-move*(1+swift/100))<1e-8)
      assert.ok(Math.abs(p.interval-period/attack)<1e-8)
      assert.ok(Math.abs(attackRate(p,0)-attack)<1e-8)
    }
    const saved=new Match(hero,{arcana:{[id]:preset('Speed')}})
    Object.assign(saved.player,{x:50,y:50})
    assert.equal(saved.walkSpeed(saved.player),3.7)
    assert.equal(saved.player.arcanaStats.drain,16)
    assert.equal(saved.player.arcanaStats.crit,5)
  })
}

test('Daji and Garuda carry their opening page through Arcane Boots and keep custom Magic pages',()=>{
  for(const [id,power,pierce,speed,crit,cdr] of [[109,75,0,10,0,7],[110,37.8,85.6,17.6,.5,0]]){
    const h=heroes.find(h=>h.id===id),g=new Match(h,{arcana:{}}),p=g.player
    assert.equal(p.magic,power)
    assert.equal(p.bonus.magicPierce||0,pierce)
    assert.equal(p.bonus.speed,speed)
    assert.equal(p.bonus.crit||0,crit)
    assert.ok(Math.abs(g.cooldown(p,0)-h.skills[0][1]*(1-cdr/100))<1e-8)
    p.gold=700
    assert.ok(purchase(p,indexOf(1424)))
    assert.equal(p.bonus.magicPierce,pierce+60)
    assert.equal(p.maxMana,1040)
    const saved=new Match(h,{arcana:{[id]:preset('Magic')}})
    assert.equal(saved.player.magic,42)
    assert.equal(saved.player.bonus.magicPierce,88)
  }
})

test('Clash Lane pages change stats and opening travel without overriding a saved page',()=>{
  for(const [id,stats] of [
    [166,{speed:10,health:1187,armor:23,regen:50,swift:5,cdr:5}],
    [123,{speed:4.2,crit:1,attack:40,swift:10,health:450,cdr:5}],
    [117,{attack:45,physicalPierce:100,swift:10}],
    [537,{speed:29,health:168.5,armor:11.5,crit:2.5,swift:10,magicPierce:64}]
  ]){
    const h=heroes.find(hero=>hero.id===id),g=new Match(h,{arcana:{}}),p=g.player
    Object.assign(p,{x:50,y:50})
    assert.deepEqual(p.arcanaStats,stats,h.name)
    assert.equal(p.max,Math.round(h.hp+(stats.health||0)))
    assert.equal(p.atk,h.atk+(stats.attack||0))
    for(const [boots,move] of [[null,0],[1411,30],[id===537?1425:1422,50]]){
      if(boots){
        p.gold=700
        assert.ok(purchase(p,indexOf(boots)))
      }
      assert.ok(Math.abs(g.walkSpeed(p)*100-(h.move+move)*(1+stats.swift/100))<1e-8,h.name)
    }
    const saved=new Match(h,{arcana:{[id]:preset('Physical')}})
    assert.deepEqual(saved.player.arcana,preset('Physical'))
    assert.equal(saved.player.atk,h.atk+29)
  }
})

test('jungle recommendations match the first Popular page and preserve saved pages',()=>{
  for(const [id,attack,crit,speed] of [[538,45,0,0],[153,45,0,0],[129,25,16,0],[193,9,16,10],[167,9,7,3]]){
    const h=heroes.find(h=>h.id===id),g=new Match(h,{arcana:{}}),p=g.player
    assert.deepEqual(p.arcana,popularLoadouts(h)[0].arcana[id],h.name)
    assert.equal(p.atk,h.atk+attack,h.name)
    assert.equal(p.arcanaStats.crit||0,crit,h.name)
    assert.equal(p.arcanaStats.speed||0,speed,h.name)
    assert.deepEqual(pageFor(h,{[id]:preset('Physical')}),preset('Physical'))
  }
})

test('Wukong walks with three Hunt and seven Reaver on either team, including after buying boots',()=>{
  const g=new Match(heroes.find(h=>h.id===167),{arcana:{}})
  const mirror=new Match(heroes[0],{arcana:{}})
  const bot=mirror.heroes.find(h=>h.hero.id===167)
  assert.equal(bot.team,1)
  for(const [match,u] of [[g,g.player],[mirror,bot]]){
    Object.assign(u,{x:50,y:50})
    assert.equal(u.arcanaStats.drain,11.2)
    assert.ok(Math.abs(u.drain-.112)<1e-8)
    const start=u.x
    for(let i=0;i<30;i++)match.walk(u,{x:1,y:0},1/30)
    assert.ok(Math.abs(u.x-start-3.9655)<1e-8)
    assert.ok(purchase(u,indexOf(1411)))
    assert.ok(Math.abs(match.walkSpeed(u)-4.2745)<1e-8)
  }
})

test('the roster and both teams use the first Popular page when no Arcana was saved',()=>{
  for(const h of heroes){
    const g=new Match(h,{arcana:{}})
    for(const u of g.heroes){
      const {id,name}=u.hero
      assert.deepEqual(u.arcana,popularLoadouts(u.hero)[0].arcana[id],name)
      if(id===114)assert.equal(u.speed,4.125)
      if(id===184)assert.equal(u.magic,75)
      if(id===118)assert.equal(u.max,u.hero.hp+1187)
    }
  }
})
