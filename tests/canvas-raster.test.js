import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {raster} from '../web/canvas-raster.js'
import {reflectPixel} from '../web/canvas-reflection.js'
import {unitReflection} from '../web/assets/unit-light.js'

test('fixed soldier reflections match a white mask between draws with other materials',()=>{
  const image={data:Uint8Array.from(unitReflection),width:2}
  const light={gloss:1,metalness:1,glow:new T.Color(0),cap:{image,mipmaps:Array(8).fill(image)}}
  const white={w:1,rgba:Uint8Array.of(255,255,255,255)}
  const dark={w:1,rgba:Uint8Array.of(45,23,20,255)}
  const data=Float32Array.of(.2,.15,.3,.5,.9,-.2, .9,.4,.1,1,.3,.6, .4,.87,.7,.8,.2,.1)
  for(const u of [0,.35,.75]){
    const color=mask=>reflectPixel(light,mask,data,0,1,2,.75-u,u,.25,.3,.4,83,173,221).slice()
    const expected=color(white)
    const tinted=color(dark)
    assert.notDeepEqual(tinted,expected)
    assert.deepEqual(color(null),expected)
    assert.deepEqual(color(dark),tinted)
  }
})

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

test('skipping empty spans preserves pixel-center ties and depth on shared edges',()=>{
  const width=103,height=47,stride=112
  const frame={width,height,left:0,top:0,scale:1,image:{data:new Uint8ClampedArray(4*stride*height)}}
  const depth=new Float32Array(height*stride),expected=new Float32Array(depth.length)
  const mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide}))
  mesh.geometry.setIndex([0,1,2])
  let seed=83
  const random=n=>Math.floor(n*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296))
  for(let i=0;i<160;i++){
    const ax=random(160)-30,ay=random(80)-15,bx=random(160)-30,by=random(80)-15
    const cx=random(160)-30,cy=random(80)-15,det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(!det)continue
    const du=(cy-ay)/det,dv=(ay-by)/det
    const x0=Math.max(0,Math.min(ax,bx,cx))
    depth.fill(-Infinity)
    expected.fill(-Infinity)
    // Deliberately walk every column, including the full empty prefix.
    for(let y=0;y<height;y++){
      let u=(x0+.5-ax)*du-(y+.5-ay)*(cx-ax)/det
      let v=(x0+.5-ax)*dv+(y+.5-ay)*(bx-ax)/det
      for(let x=x0;x<width;x++,u+=du,v+=dv){
        const r=1-u-v
        if(u>=0&&v>=0&&r>=0)expected[y*stride+x]=r+u*2+v*3
      }
    }
    raster(mesh,[ax,ay,1,bx,by,2,cx,cy,3],frame,depth,stride)
    assert.deepEqual(depth,expected)
  }
})
