// Repeat the same draft without a browser. Report time spent in each
// stage separately so a shorter match cannot look like a faster renderer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {tickRate} from '../web/match-clock.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'
import {animate,instantiate,playableClip} from '../web/models.js'
import {compactMotion} from '../web/motion-data.js'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const rigs=new Match(heroes[0]).heroes.map(({hero:{id}})=>({
  model:instantiate(asset(id).nodes,[]),clip:compactMotion(playableClip(id,'Run',asset(id+'-run')))
}))

function run(){
  const game=new Match(heroes[0])
  game.playerActions=dt=>game.bot(game.player,dt)
  beginRecording(game)
  let ticks=0,simulation=0,capture=0
  while(game.winner===null&&ticks<20*60*tickRate){
    const start=performance.now()
    game.tick(1/tickRate)
    const recorded=performance.now()
    captureFrame(game)
    simulation+=recorded-start
    capture+=performance.now()-recorded
    ticks++
  }
  assert.notEqual(game.winner,null,'Draft did not finish')
  const track=finishRecording(game)
  const {seek}=fieldPlayback(game,track.field)
  const start=performance.now()
  for(let i=0;i<8000;i++)seek(game.time*i/8000,0)
  const replay=performance.now()-start
  const before=performance.now()
  for(let i=0;i<5000;i++)for(const {model,clip} of rigs)animate(model,clip,i/60)
  const poses=performance.now()-before
  return {outcome:{ticks,score:game.score,winner:game.winner},ms:{simulation,capture,replay,poses}}
}

const {outcome}=run()
console.log('Warm-up complete',outcome)
const samples=Array.from({length:3},()=>{
  const {outcome:actual,ms}=run()
  assert.deepEqual(actual,outcome)
  return ms
})
console.table(Object.keys(samples[0]).map(stage=>{
  const times=samples.map(s=>s[stage]).sort((a,b)=>a-b)
  return {stage,'median ms':Math.round(times[1]),'min ms':Math.round(times[0]),'max ms':Math.round(times[2])}
}))
