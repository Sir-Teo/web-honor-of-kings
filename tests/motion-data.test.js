import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actorFrames} from '../web/assets/actor-frames.js'
import {packMotion} from '../server-motion.js'
import {unpackMotion,compactMotion} from '../web/motion-data.js'

test('every packed APK motion retains all track IDs, signed zeroes and final samples',()=>{
  const clips=Object.entries(actorFrames).flatMap(([id,actions])=>Object.keys(actions).map(name=>id+'-'+name))
  clips.push('halberds-rise','overlord-buff-rise','phoenix-fly')
  for(const name of clips){
    const source=JSON.parse(readFileSync('web/assets/'+name+'.json'))
    const decoded=unpackMotion(packMotion(source))
    assert.equal(decoded.rate,source.rate,name)
    assert.deepEqual(decoded.tracks,source.tracks,name)
    assert.equal(decoded.rows.length,source.rows.length,name)
    const cached=compactMotion(decoded)
    assert.equal(cached.rows.length,source.rows.length,name)
    for(const [frame,row] of source.rows.entries()){
      const values=decoded.rows[frame]
      const sample=cached.rows[frame]
      assert.equal(values.length,row.length,name)
      for(let i=0;i<row.length;i++){
        if(!Object.is(values[i],row[i])||!Object.is(sample[i],row[i]))assert.fail(name+' frame '+frame+' channel '+i)
      }
    }
  }
})

test('compact playback reuses buffers without mutating indexed reads or rounding JSON',()=>{
  const clip={rows:[[1,-0,0],[1,-0,.3],[1,-0,-0],[1,-0,-1]]}
  const cached=compactMotion(clip)
  const held=cached.rows[1],buffer=cached.read(1)
  assert.equal(buffer,cached.read(2,buffer))
  assert.deepEqual([...buffer],clip.rows[2])
  assert.deepEqual([...held],clip.rows[1])
  assert.deepEqual(cached.rows.map(row=>[...row]),clip.rows)
  assert.deepEqual([...cached.read(0,buffer)],clip.rows[0])
  for(const value of [.000001,-21474.83648,29000]){
    clip.rows[1][2]=value
    assert.equal(compactMotion(clip),clip)
  }
})

test('motion encoding declines unknown fields and extra precision, and rejects truncated transfers',()=>{
  const input={rate:30,tracks:[['1','position']],rows:[[0,-0,.1],[-.1,1,1234.56789]]}
  assert.equal(packMotion({...input,other:true}),undefined)
  assert.equal(packMotion({...input,rows:[[0,.000001,1]]}),undefined)
  assert.equal(packMotion({...input,rows:[[],[0]]}),undefined)
  const data=packMotion(input)
  for(let i=0;i<data.length;i++)assert.throws(()=>unpackMotion(data.subarray(0,i)))
  assert.throws(()=>unpackMotion(Buffer.concat([data,Buffer.of(0)])))
})
