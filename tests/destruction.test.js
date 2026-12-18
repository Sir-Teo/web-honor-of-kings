import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
for(const team of [0,1]){
  test('tower ruins have mapped triangles for team '+team,()=>{
    const {position,uv,index}=asset('ruin'+team)
    assert.equal(position.length/3,uv.length/2)
    assert.ok(index.length>0&&index.length%3===0)
    assert.ok(index.every(i=>Number.isInteger(i)&&i>=0&&i<position.length/3))
  })
  test('crystal collapse binds to team '+team+' and fractures during the camera shot',()=>{
    const {nodes}=asset('crystal'+team)
    const {rate,rows,tracks}=asset('crystal'+team+'-dead')
    assert.equal(rate,30)
    assert.equal(rows.length,252)
    for(const [id] of tracks)assert.ok(nodes[id])
    const change=n=>Math.max(...rows[n].map((v,i)=>Math.abs(v-rows[120][i])))
    assert.ok(change(140)<1)
    assert.ok(change(160)>10)
  })
}
