import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes,matchTeams} from '../web/heroes.js'
import {lanePreferences,toggleLane,firstPick,prepareDraft} from '../web/prepick.js'
import {positions} from '../web/lanes.js'
import {Match} from '../web/game.js'

const lanes=positions.map(([name])=>name)
const settings=prepick=>({prepick,favorites:[]})

test('invalid, repeated or incomplete lane choices retain the normal draft',()=>{
  for(const order of [null,{},'Mid Lane',[],['Jungle'],['Jungle','Jungle'],['Jungle','x'],lanes]){
    assert.equal(prepareDraft(heroes[0],settings({order})),undefined)
  }
  assert.deepEqual(lanePreferences({starters:{Jungle:166,Roaming:184,x:123}}).starters,{Roaming:184})
})

test('replacing backup, promoting it and leaving Fill do not edit saved preferences',()=>{
  const saved={order:['Jungle','Mid Lane'],starters:{Jungle:167}}
  const plan=lanePreferences(saved)
  toggleLane(plan,'Farm Lane')
  assert.deepEqual(plan.order,['Jungle','Farm Lane'])
  toggleLane(plan,'Jungle')
  assert.deepEqual(plan.order,['Farm Lane'])
  plan.starters.Jungle=538
  assert.deepEqual(saved,{order:['Jungle','Mid Lane'],starters:{Jungle:167}})
  const fill=lanePreferences({...saved,fill:true})
  toggleLane(fill,'Roaming')
  assert.deepEqual(fill,{order:['Roaming'],fill:false,starters:{Jungle:167}})
})

test('explicit starter takes priority over current pick, favorites and roster order',()=>{
  const plan=lanePreferences(),wu=heroes.find(h=>h.id===167)
  assert.equal(firstPick(plan,'Jungle',heroes[0],[]).id,538)
  assert.equal(firstPick(plan,'Jungle',heroes[0],[167]),wu)
  assert.equal(firstPick(plan,'Jungle',wu,[538]),wu)
  plan.starters.Jungle=129
  assert.equal(firstPick(plan,'Jungle',wu,[538]).id,129)
})

test('each preferred pair can get either lane and draft the same unique ten heroes in battle',()=>{
  for(const main of lanes)for(const backup of lanes)if(main!==backup){
    for(const taken of [main,backup]){
      const pool=heroes.slice().sort((a,b)=>Number(b.lane===taken)-Number(a.lane===taken))
      const setup=prepareDraft(heroes[0],settings({order:[main,backup]}),pool)
      assert.equal(setup.fixedLane,taken===main?backup:main)
      assert.equal(setup.pick.lane,setup.fixedLane)
      const sides=matchTeams(setup.pick,setup.pool)
      const g=new Match(setup.pick,{},null,setup.pool)
      assert.equal(new Set(g.heroes.map(u=>u.hero.id)).size,10)
      assert.deepEqual(g.heroes.map(u=>u.hero),sides.flat())
      for(const team of sides)assert.equal(new Set(team.map(h=>h.lane)).size,5)
    }
  }
})

test('Fill takes the last unclaimed lane even when several bots want the same role',()=>{
  for(const lane of lanes){
    const pool=heroes.slice().sort((a,b)=>Number(a.lane===lane)-Number(b.lane===lane))
    const setup=prepareDraft(heroes[0],settings({fill:true}),pool)
    assert.equal(setup.pick.lane,lane)
    assert.equal(setup.fixedLane,lane)
    for(const h of matchTeams(setup.pick,setup.pool)[0].slice(1))assert.notEqual(h.lane,lane)
  }
})
