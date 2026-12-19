import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {endingArt} from '../web/assets/ending.js'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
test('outcome ornaments and titles follow the supplied fade clip',()=>{
  const sources=asset('sources')
  assert.equal(sources['ending/fade'].key,'56e258e9c4aa3221')
  assert.equal(endingArt.rate,60)
  for(const result of ['victory','defeat']){
    const [left,right,title]=endingArt[result]
    assert.deepEqual(endingArt[result].map(p=>[p.role,p.mirror]),[['wing',false],['wing',true],['title',false]])
    assert.ok(left.x<0&&right.x>0&&Math.abs(title.x)<5)
    assert.equal(left.width,right.width)
    assert.deepEqual(left.alpha,right.alpha)
    for(const {role,alpha} of [left,title]){
      assert.equal(sources['ending/'+result+'-'+role+'/pixels'].match,'visual')
      assert.equal(alpha.length,17)
      assert.equal(alpha[0],0)
      assert.ok(alpha.every((value,i)=>!i||value>=alpha[i-1]))
      assert.equal(alpha.at(-1),role==='title'&&result==='victory'?.503:1)
    }
  }
})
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
