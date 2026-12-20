import test from 'node:test'
import assert from 'node:assert/strict'
import {mvpStats} from '../web/mvp.js'

test('MVP figures combine assists and kills and compare damage with the same team only',()=>{
  const u={team:1,kills:6,assists:3,damage:3000.8,gold:1250.6,bag:[0,1]}
  const game={score:[6,12],heroes:[{team:0,damage:11000},u,{team:1,damage:6000}]}
  const expected=[
    ['Hero damage','3,000'],['Damage share','33.3%'],['Participation','75.0%'],['Gold','1,750']
  ]
  assert.deepEqual(mvpStats(game,u),expected)
  // Saved reports retain value at finish, including equipment.
  assert.deepEqual(mvpStats(game,{...u,gold:undefined,bag:[],value:1750}),expected)
})

test('MVP shares distinguish a scoreless game from zero personal contribution',()=>{
  const u={team:0,kills:0,assists:0,damage:0,value:0}
  const game={score:[0,0],heroes:[u]}
  const shares=()=>mvpStats(game,u).slice(1,3).map(([,v])=>v)
  assert.deepEqual(shares(),['—','—'])
  game.heroes.push({team:0,damage:50})
  game.score[0]=2
  assert.deepEqual(shares(),['0.0%','0.0%'])
})
