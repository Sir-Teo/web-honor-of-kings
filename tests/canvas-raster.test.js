import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {raster} from '../web/canvas-raster.js'

test('thin trails keep every covered pixel across all edge directions and padded rows',()=>{
  const width=119,height=43,stride=128
  const data=new Uint8ClampedArray(stride*height*4),depth=new Float32Array(stride*height)
  const frame={width,height,left:0,top:0,scale:1,image:{data}}
  const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide}))
  const points=[-25.13,-3.24,1,138.28,38.53,1,87.07,30.21,1]
  // Test pixel centers independently against all three half planes.
  const edge=(a,b,x,y)=>(x-points[a])*(points[b+1]-points[a+1])-(y-points[a+1])*(points[b]-points[a])
  const expected=new Uint8ClampedArray(data.length)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const inside=[0,3,6].map(a=>edge(a,(a+3)%9,x+.5,y+.5)>0)
    const i=(y*stride+x)*4
    if(inside.every(sign=>sign===inside[0]))expected.fill(255,i,i+4)
  }
  assert.ok(expected.some(Boolean))
  for(const order of [[0,1,2],[1,2,0],[2,0,1],[2,1,0],[1,0,2],[0,2,1]]){
    data.fill(0)
    depth.fill(-Infinity)
    mesh.geometry.setIndex(order)
    raster(mesh,points,frame,depth,stride)
    assert.deepEqual(data,expected)
  }
})
