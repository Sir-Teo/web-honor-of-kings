import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {open} from '../web/nav.js'
import {battleCamera} from '../web/assets/terrain/camera.js'
import {groundAspect} from '../web/terrain.js'
import {bounds} from '../web/canvas-terrain.js'

test('the APK camera pitch matches both baked terrain resolutions',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  assert.equal(sources['terrain/camera.js'].key,'d4926a1e86cda453')
  assert.deepEqual(sources['terrain/camera.js'],sources['terrain/brush.js'])
  assert.equal(battleCamera.pitch,42)
  assert.equal(battleCamera.fov,30)
  assert.deepEqual(battleCamera.zoom,{min:15,default:18,max:19})
  assert.ok(Math.abs(groundAspect-.66913060636)<1e-10)
  for(const [name,density] of [['battlefield',20],['battlefield-low',10]]){
    const bytes=readFileSync('web/assets/terrain/'+name+'.webp')
    const extended=bytes.toString('ascii',12,16)==='VP8X'
    const dims=extended?[bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1]:
      [bytes.readUInt16LE(26),bytes.readUInt16LE(28)]
    assert.deepEqual(dims,[bounds.width*density,Math.round(bounds.height*density*groundAspect)])
  }
})

test('the packed APK ground covers the navigation grid with continuous projected UVs',()=>{
  const batches=JSON.parse(readFileSync('web/assets/terrain/scene.json'))
  const buffer=readFileSync('web/assets/terrain/scene.bin')
  const {count,indices,key}=batches[0]
  assert.equal(key,'ground')
  assert.equal(count,3304)
  assert.equal(indices,10239)
  const size=200,covered=new Uint8Array(size*size)
  let offset=0
  function cover({count,indices,key}){
    const points=Array.from({length:count},(_,i)=>{
      const v=j=>buffer.readInt16LE(offset+10*i+2*j)
      const x=v(0)/256,z=v(2)/256
      // Within a quarter pixel even at High quality, including quantization.
      if(key==='ground')assert.ok(Math.abs(v(3)/16384-((x-.07)/111.5+.5))<.25/4096)
      if(key==='ground')assert.ok(Math.abs(v(4)/16384-((z-.34)/111.5+.5))<.25/4096)
      return [(50+x/1.11)*size/100-.5,(50-z/1.11)*size/100-.5]
    })
    const vertex=i=>points[buffer.readUInt16LE(offset+10*count+2*i)]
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
  }
  for(const batch of batches){
    if(batch.key==='ground'||/^Side[AB]_Albedo/.test(batch.name))cover(batch)
    offset+=batch.count*10+batch.indices*2
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(open((x+.5)/2,(y+.5)/2))assert.ok(covered[y*size+x],`missing terrain at cell ${x},${y}`)
  }
})

test('APK grass masks follow the packed grass mesh and distinguish roots from tips',()=>{
  const batches=JSON.parse(readFileSync('web/assets/terrain/scene.json'))
  const scene=readFileSync('web/assets/terrain/scene.bin')
  const weights=readFileSync('web/assets/terrain/grass.bin')
  const index=batches.findIndex(b=>b.name.includes('InteractiveGrass'))
  const offset=batches.slice(0,index).reduce((n,b)=>n+b.count*10+b.indices*2,0)
  assert.equal(weights.length,2*batches[index].count)
  const sums=[0,0],heights=[0,0],counts=[0,0]
  for(let i=0;i<weights.length;i+=2){
    sums[0]+=weights[i]
    sums[1]+=weights[i+1]
    const group=weights[i+1]===255?1:weights[i+1]===0?0:-1
    if(group<0)continue
    counts[group]++
    heights[group]+=scene.readInt16LE(offset+i*5+2)/256
  }
  assert.deepEqual(sums,[1404598,5782905])
  assert.ok(heights[1]/counts[1]-heights[0]/counts[0]>.75)
})

test('tree material sections align with both packed batches and their original APK sources',()=>{
  const {profiles,sections}=JSON.parse(readFileSync('web/assets/terrain/canopy.json'))
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  const batches=JSON.parse(readFileSync('web/assets/terrain/scene.json'))
  const mask=readFileSync('web/assets/terrain/canopy.bin')
  assert.equal(sources['terrain/foliage-shader'].key,'4aa0b50cd831e118')
  let offset=0,bytes=0,phase=0,bend=0,original=0
  const boundaries=new Set()
  assert.equal(Object.keys(profiles).length,11)
  for(const [id,count,channels,origin,x,y,z] of sections){
    assert.ok(sources['object:'+id].sha256)
    assert.ok(profiles[id].frequency>0&&profiles[id].wind[2]>.1)
    assert.ok([0,1,2].includes(channels))
    assert.ok(Math.hypot(x,y,z)<.5&&Math.abs(origin)+3.14*profiles[id].phase<256)
    for(let i=0;i<count;i++){
      const red=channels?mask[bytes+i]:255
      const alpha=channels===2?mask[bytes+count+i]:255
      phase+=red
      bend+=alpha
      original+=channels===2?alpha:red
    }
    bytes+=channels*count
    offset+=count
    boundaries.add(offset)
  }
  assert.equal(original,15995423)
  assert.deepEqual([phase,bend],[18691619,17812298])
  assert.equal(mask.length,bytes+offset/2)
  assert.ok(mask.subarray(bytes).includes(255)&&mask.subarray(bytes).includes(0))
  const vertices=offset
  offset=0
  for(const b of batches.filter(b=>b.name.includes('MYHDTree_'))){
    offset+=b.count
    assert.ok(boundaries.has(offset))
  }
  assert.equal(offset,vertices)
})

test('terrain streams use the dimensions and block formats from the APK Texture2D objects',()=>{
  const batches=JSON.parse(readFileSync('web/assets/terrain/scene.json'))
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  const keys=new Set()
  for(const {name,key,low} of batches){
    if(low){
      const small=sources['terrain/'+low+'.webp']
      assert.deepEqual([small.width,small.height,small.format],[256,256,34],name)
      assert.ok(sources[small.texture]?.sha256)
    }
    const file='terrain/'+key+'.webp'
    const info=sources[file]
    assert.ok(sources[info.texture]?.sha256,name)
    assert.ok([34,48,50,51].includes(info.format),name)
    const bytes=readFileSync('web/assets/'+file)
    const extended=bytes.toString('ascii',12,16)==='VP8X'
    const size=extended?[bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1]:
      [bytes.readUInt16LE(26),bytes.readUInt16LE(28)]
    assert.deepEqual(size,[info.width,info.height],name)
    if(name.includes('InteractiveGrass'))assert.deepEqual([...size,info.format],[256,256,48])
    if(name.includes('railRed'))keys.add(key)
  }
  assert.equal(keys.size,4)
})
