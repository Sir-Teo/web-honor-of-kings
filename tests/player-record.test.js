import {test} from 'node:test'
import assert from 'node:assert/strict'
import {playerRecord} from '../web/player-record.js'
import {recordMotion} from '../web/assets/record-motion.js'
import {heroes} from '../web/heroes.js'

const [arthur,angela]=heroes
function match(hero=arthur,kills=2,year=2026,winner=0,lane=hero.lane){
  const player={team:0,hero:{...hero,lane},kills,deaths:1,assists:1,damage:6000,structureDamage:0,taken:1200}
  const ally={...player,kills:3,hero:hero===arthur?angela:arthur}
  const rival={...player,kills:9,team:1}
  return {finished:new Date(year,0,1).getTime(),player,winner,heroes:[player,ally,rival]}
}

test('the player panel uses the newest five assignments and excludes bot picks from hero results',()=>{
  const games=[match(arthur,6,2026,1,'Roaming'),match(angela),match(),match(angela),match(angela),match(arthur,6,2025)]
  const record=playerRecord(arthur,games)
  assert.deepEqual([record.played,record.wins,record.mvps],[3,2,2])
  assert.equal(record.best[0],games[0])
  assert.deepEqual(record.lanes.find(r=>r.name==='Clash Lane'),{name:'Clash Lane',last:1,count:2})
  assert.deepEqual(record.lanes.find(r=>r.name==='Roaming'),{name:'Roaming',last:1,count:1})
  const current=playerRecord(arthur,games,2026)
  assert.deepEqual([current.total,current.played,current.wins,current.mvps],[5,2,1,1])
  assert.equal(playerRecord(arthur,games,2025).best[0],games[5])
})

test('an unplayed hero has no personal best even when an ally played that hero',()=>{
  const record=playerRecord(arthur,[match(angela)])
  assert.equal(record.total,1)
  assert.equal(record.played,0)
  assert.deepEqual(record.best,[null,null,null,null])
  assert.equal(playerRecord(arthur,[],2026).total,0)
})

test('the player bubble plays all 22 frames from the APK including its final hold',()=>{
  const {frames,rate,width}=recordMotion
  assert.deepEqual([frames.length,rate,width],[22,60,310])
  assert.deepEqual(frames[0],[130,0])
  assert.deepEqual(frames.slice(-2),[[0,1],[0,1]])
})
