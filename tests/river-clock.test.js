import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {riverPhase,riverTick,nextPit} from '../web/river.js'
import {riverPhases} from '../web/assets/terrain/camps.js'
import {arrivingSite} from '../web/river-clock.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {arriving,departing} from '../web/monster-motion.js'
import {readFileSync} from 'node:fs'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const clips={Leave:asset('overlord-leave'),Born:asset('overlord-born')}
function setup(){
  const g=new Match(heroes[0])
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  g.time=239.9
  g.tick(.1)
  return g
}

test('PVP_16 fixed phases end before their replacements begin to surface',()=>{
  assert.deepEqual(riverPhases.map(p=>[p.start,p.entrance,p.respawn,p.until]),
    [[236,4,240,570],[596,4,210,1170],[1196,4,180,null]])
  for(const end of [570,1170]){
    const g=setup(),[b]=g.bosses,p=g.player
    g.time=end-.5
    riverTick(g,b,0)
    Object.assign(p,b.spawn)
    assert.ok(g.lockTarget(b))
    const before=[b.life,g.objectives.length,p.gold]
    b.impact={at:end,x:b.x,y:b.y,radius:7,kind:'slam'}
    b.monsterStrike={at:end,v:p,life:p.life,damage:900}
    g.shots.push({u:b,v:p},{u:p,v:b})
    g.time=end
    riverPhase(g)
    riverTick(g,b,0)
    assert.equal(g.lockedTarget(),null)
    assert.equal(b.hp,0)
    assert.equal(b.impact,null)
    assert.equal(b.monsterStrike,null)
    assert.deepEqual(g.shots,[])
    assert.ok(departing(b,end+.1,clips))
    assert.ok(!departing(b,end+2.1,clips))
    assert.equal(p.hp,p.max)
    assert.deepEqual([b.life,g.objectives.length,p.gold],[before[0]+1,...before.slice(1)])
    assert.equal(nextPit(g,b)?.name,end===570?'Shadow Overlord':undefined)
  }
})

test('a late kill skips obsolete pit timers and cannot play Leave again',()=>{
  for(const [kill,end] of [[330,570],[960,1170]]){
    const g=setup(),b=g.bosses[1]
    g.time=kill
    riverTick(g,b,0)
    g.hurt(g.player,b,1e6)
    assert.equal(b.deadUntil,end)
    assert.equal(nextPit(g,b)?.at,end===570?600:undefined)
    assert.ok(!arriving(b,end-1,clips))
    g.time=end
    riverPhase(g)
    assert.ok(!departing(b,end,clips))
    assert.equal(b.hp,0)
  }
})

test('the recorded pit, entrance and withdrawal remain stable across reverse seeks',()=>{
  const g=setup()
  beginRecording(g)
  let draws=0
  g.sample=list=>list[++draws%2]
  for(const time of [569,570,573,596,599,600,1170,1195,1196,1199,1200,1202]){
    g.time=time
    riverPhase(g)
    for(const b of g.bosses)riverTick(g,b,0)
    captureFrame(g,true)
  }
  assert.equal(draws,1)
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const time of [1201,1197,1195,570.4,598,573,569,1198,1201]){
    seek(time,0)
    const b=game.bosses[0]
    if(time>=1200){
      assert.equal(b,game.storm)
      assert.ok(b.hp&&b.x>50)
    }else if(time>=1196){
      assert.ok(arriving(game.storm,time,clips))
      assert.ok(arrivingSite(game.storm).x>50)
      assert.ok(!game.storm.hp)
    }else{
      assert.equal(game.storm.pitIndex,undefined)
      assert.equal(departing(b,time,clips),time===570.4)
      assert.equal(arriving(b,time,clips),time===598)
    }
  }
})
