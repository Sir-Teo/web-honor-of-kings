import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {confirmation as clip} from '../web/assets/match-confirm.js'
import {confirmationSeconds} from '../web/match-confirm.js'

test('5v5 confirmation layout and timer use the matching panel and clips',()=>{
  assert.equal(confirmationSeconds,30)
  assert.equal(clip.rate,60)
  assert.deepEqual(clip.slots,[403,316,229,144,58,877,964,1051,1136,1225])
  assert.equal(clip.fill.length,1801)
  assert.equal(clip.fill[0],0)
  assert.equal(clip.fill.at(-1),1)
  assert.ok(clip.fill.every((v,i)=>!i||v>=clip.fill[i-1]))
  for(const curve of [clip.button,clip.show,clip.players,clip.count,clip.arena,clip.frame,clip.clock]){
    assert.equal(curve.length,139)
    assert.equal(curve.at(-1),1)
    assert.ok(curve.every(Number.isFinite))
  }
  assert.ok(Math.max(...clip.button)>1)
})

test('the map, team strips, player tiles and button have APK source records and native dimensions',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const key of ['form','panel','backdrop','timer','entry','atlas-texture'])assert.match(sources['match-confirm/'+key].sha256,/^[a-f0-9]{64}$/)
  const sizes={map:[232,232],orbit:[310,296],blue:[630,216],red:[630,216],diamond:[360,360],
    'player-blue':[63,63],'player-red':[63,63],accept:[330,106]}
  for(const [name,size] of Object.entries(sizes)){
    const file='match-'+name+'.png'
    const png=readFileSync('web/assets/'+file)
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],size)
    const {atlas,stream}=sources[file]
    assert.equal(sources[atlas||stream].match,'visual')
  }
})
