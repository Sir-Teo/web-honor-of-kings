import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {voiced} from '../web/audio.js'

const manifest=JSON.parse(readFileSync('web/assets/audio/sources.json'))
test('every sound is a nonempty PCM clip linked to an APK event',()=>{
  const events=JSON.parse(readFileSync('tools/events.json'))
  assert.deepEqual(Object.keys(manifest),Object.keys(events))
  for(const [name,info] of Object.entries(manifest)){
    assert.deepEqual([info.bank,info.event,info.media],events[name])
    const file=readFileSync('web/assets/audio/'+name+'.wav')
    assert.equal(file.toString('ascii',8,12),'WAVE')
    assert.equal(file.readUInt32LE(24),24000)
    assert.equal(file.length,44+2*info.samples)
    assert.ok(file.subarray(44).some(n=>n!==0))
  }
})

test('skill cues fire only on a successful cast and stay local',()=>{
  for(const id of voiced){
    const cues=[]
    const g=new Match(heroes.find(h=>h.id===id),{},(key,volume)=>cues.push([key,volume]))
    const p=g.player
    g.cue(g.heroes[5],'remote')
    assert.equal(cues.length,0)
    assert.ok(g.cast(p,0))
    assert.equal(g.cast(p,0),false)
    assert.deepEqual(cues,[[id+'-0',1]])
    for(const suffix of ['attack',0,1,2])assert.ok(manifest[id+'-'+suffix])
  }
})
