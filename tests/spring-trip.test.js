import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {canHealBetweenWaves} from '../web/bot-lane.js'
import {fountains,fountainRadius} from '../web/assets/terrain/fountain.js'
import {insideFountain,springDistance,springWait} from '../web/fountain.js'

function scenario(team=0){
  const g=new Match(heroes[0])
  const u=g.heroes.find(h=>h.team===team&&h.hero.lane==='Farm Lane')
  const d=g.defenses.find(t=>t.team===team&&t.lane===2&&t.tier===1)
  const e=g.heroes.find(h=>h.team!==team)
  g.time=320
  g.wave=Infinity
  Object.assign(u,{x:d.x,y:d.y,hp:u.max*.3,mana:u.maxMana,recoveryReady:360,nextShop:Infinity})
  return {g,u,d,e}
}

test('the fountain trip accounts for entry geometry and the actual healing pulses',()=>{
  for(const team of [0,1]){
    const {u}=scenario(team)
    assert.ok(Math.abs(springDistance(u)-(dist(u,fountains[team])-fountainRadius))<.2)
    assert.equal(springDistance(u,3),Infinity)
    assert.equal(springWait(u),2)
    // 20% + 10 pulses lands exactly on 80%. It takes one more to leave.
    u.hp=u.max*.2
    assert.equal(springWait(u),2.5)
    u.mana=u.maxMana*.03
    assert.equal(springWait(u),2.75)
    Object.assign(u,u.spawn)
    assert.equal(springDistance(u),0)
  }
})

test('a wounded marksman walks home and returns to high ground before the next wave',()=>{
  for(const team of [0,1]){
    const {g,u,d}=scenario(team)
    const act=g.bot.bind(g)
    g.bot=(h,dt)=>{if(h===u)act(h,dt)}
    assert.ok(canHealBetweenWaves(g,u))
    let healed=false,returned=false
    for(let i=0;i<18*30;i++){
      g.tick(1/30)
      if(i===0)assert.ok(u.retreat)
      assert.ok(!u.recall)
      if(insideFountain(u,team)&&u.hp>u.max*.8)healed=true
      if(healed&&!u.retreat&&dist(u,d)<4){returned=true;break}
    }
    assert.ok(returned)
    assert.equal(u.recoveryReady,360)
    assert.ok(u.hp>u.max*.8)
  }
})

test('only visible approaching minions and threats affect the between-wave trip',()=>{
  for(const mode of ['wave','far','hidden','combat','incoming','hero','hit','recovery','healing','healthy','slow','practice','order']){
    const {g,u,d,e}=scenario()
    const m=Object.assign(g.add(e.team,'minion',{x:d.x+22,y:d.y},1200,30,2),{lane:d.lane})
    g.concealed=v=>v===m&&!['wave','far'].includes(mode)
    if(mode==='far')m.x+=50
    if(mode==='combat')u.lastFight=g.time-2
    if(mode==='incoming')g.shots.push({u:e,v:u,life:u.life})
    if(mode==='hero')Object.assign(e,{x:u.x+5,y:u.y})
    if(mode==='hit')d.underAttackUntil=g.time+1
    if(mode==='recovery')u.recoveryReady=g.time+6
    if(mode==='healing')u.recoverUntil=g.time+4
    if(mode==='healthy')u.hp=u.max*.45
    if(mode==='slow')u.speed=1.5
    if(mode==='practice')g.practice=true
    if(mode==='order'){
      g.call={type:'gather',x:d.x+12,y:d.y,until:322,responders:new Map([[u,u.life]])}
      g.bot(u,1/30)
      assert.equal(u.retreat,false)
    }else assert.equal(canHealBetweenWaves(g,u),mode==='hidden'||mode==='far',mode)
  }
})
