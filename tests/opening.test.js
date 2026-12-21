import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {passiveXP,xpNeeded,botOrder,defaultOrder} from '../web/skill-order.js'
import {tickRate} from '../web/match-clock.js'
import {formation} from '../web/waves.js'
import {waveReward} from '../web/farming.js'

test('passive XP starts at camp spawn and is invariant to simulation step size',()=>{
  assert.equal(passiveXP(0,30),0)
  assert.equal(passiveXP(29,31),1.9)
  assert.equal(passiveXP(30,60),57)
  assert.equal(passiveXP(59,61),4.9)
  assert.equal(passiveXP(239,241),7.05)
  const expected=57+3*180+4.05*60
  assert.equal(passiveXP(0,300),expected)
  for(const hz of [20,30,60]){
    let total=0
    for(let i=0;i<300*hz;i++)total+=passiveXP(i/hz,(i+1)/hz)
    assert.ok(Math.abs(total-expected)<1e-7)
  }
})

test('a solo opening wave unlocks one more skill but never the ultimate',()=>{
  for(const lane of [0,1,2]){
    const xp=formation(new Match(heroes[0]),1,lane,10).reduce((sum,type)=>sum+waveReward(type,lane,10).xp,0)
    assert.ok(xp>=xpNeeded(1)&&xp<xpNeeded(1)+xpNeeded(2))
  }
  const g=new Match(heroes[0])
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.player.xp=709
  g.tick(.05)
  assert.equal(g.player.level,3)
  assert.ok(!g.canUpgrade(g.player,2))
  g.player.xp++
  g.tick(.05)
  assert.equal(g.player.level,4)
  assert.ok(g.canUpgrade(g.player,2))
})

test('spawned camps apply species defenses to attacks and spells, while Smite bypasses both',()=>{
  const g=new Match(heroes[0]),u=g.player
  g.time=30
  for(const [buff,hp,armor,resist] of [['azure',6000,210,150],['crimson',6000,210,150],['boar',2112,420,60],['firebeak',3740,210,150]]){
    const m=g.camps.find(c=>c.buff===buff)
    g.golem(m,0)
    assert.equal(m.hp,hp)
    g.hurt(u,m,600+armor)
    assert.equal(m.hp,hp-600)
    g.hurt(u,m,600+resist,true)
    assert.equal(m.hp,hp-1200)
    g.hurt(u,m,500,false,true,false,'Smite')
    assert.equal(m.hp,hp-1700)
  }
})

test('jungle Cai Yan opens with Earworm unless the player supplied a skill order',()=>{
  const hero=heroes.find(h=>h.id===184)
  const jungle={...hero,lane:'Jungle'}
  assert.equal(botOrder(hero)[0],0)
  assert.equal(botOrder(jungle)[0],1)
  assert.equal(botOrder(jungle,{orders:{184:defaultOrder}})[0],0)
})

for(const quiet of [true,false]){
  test('both junglers reach level 4 and secure both buffs around the third wave '+(quiet?'without lane combat':'with catch-up XP'),()=>{
    const g=new Match(heroes[0])
    const junglers=g.heroes.filter(h=>h.hero.lane==='Jungle')
    assert.equal(junglers.length,2)
    if(quiet){
      const bot=g.bot.bind(g)
      g.wave=Infinity
      g.bot=(u,dt)=>{if(junglers.includes(u))bot(u,dt)}
    }else g.playerActions=dt=>g.bot(g.player,dt)
    const times=new Map(),both=new Map()
    while(g.time<100&&(times.size<2||both.size<2)){
      g.tick(1/tickRate)
      for(const j of junglers){
        if(!both.has(j)&&j.azure>g.time&&j.crimson>g.time)both.set(j,g.time)
        if(!times.has(j)&&j.ranks[2]){
          assert.ok(j.azure>g.time)
          if(quiet)assert.ok(j.crimson>g.time)
          else if(!(j.crimson>g.time))assert.equal(j.camp?.buff,'crimson')
          times.set(j,g.time)
        }
      }
    }
    for(const j of junglers){
      assert.ok(times.get(j)>=65&&times.get(j)<=95,j.hero.name+' level 4 at '+times.get(j))
      assert.ok(both.get(j)>=65&&both.get(j)<=95,j.hero.name+' both buffs at '+both.get(j))
    }
  })
}
