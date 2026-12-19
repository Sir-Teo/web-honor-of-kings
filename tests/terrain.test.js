import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rows} from '../web/assets/terrain/walk.js'

test('the packed APK ground covers the navigation grid with continuous projected UVs',()=>{
  const batches=JSON.parse(readFileSync('web/assets/terrain/scene.json'))
  const buffer=readFileSync('web/assets/terrain/scene.bin')
  const {count,indices,key}=batches[0]
  assert.equal(key,'ground')
  assert.equal(count,3304)
  assert.equal(indices,10239)
  const size=rows.length,covered=new Uint8Array(size*size)
  const points=Array.from({length:count},(_,i)=>{
    const v=j=>buffer.readInt16LE(10*i+2*j)
    const x=v(0)/256,z=v(2)/256
    // Within a quarter pixel even at High quality, including quantization.
    assert.ok(Math.abs(v(3)/16384-((x-.07)/111.5+.5))<.25/4096)
    assert.ok(Math.abs(v(4)/16384-((z-.34)/111.5+.5))<.25/4096)
    return [(50+x/1.11)*size/100-.5,(50-z/1.11)*size/100-.5]
  })
  const vertex=i=>points[buffer.readUInt16LE(10*count+2*i)]
  for(let i=0;i<indices;i+=3){
    const [ax,ay]=vertex(i),[bx,by]=vertex(i+1),[cx,cy]=vertex(i+2)
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(!area)continue
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(size-1,Math.max(ax,bx,cx))
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(size-1,Math.max(ay,by,cy))
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const b=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/area
      const c=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/area
      if(b>=0&&c>=0&&b+c<=1)covered[y*size+x]=1
    }
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(rows[y][x]==='.')assert.ok(covered[y*size+x],`missing terrain at cell ${x},${y}`)
  }
})
