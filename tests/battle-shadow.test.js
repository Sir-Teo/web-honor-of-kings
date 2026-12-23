import test from 'node:test'
import assert from 'node:assert/strict'
import {battleShadow} from '../web/battle-shadow.js'
import {groundAspect,shadowGrid} from '../web/terrain.js'

// Capture the terrain grid before the browser scales it onto the battlefield.
// Apply only the uploaded rectangle so old shadows left by a pan are visible.
function surface(){
  const canvas={dataset:{},getContext:()=>({
    createImageData(w,h){
      canvas.data=new Uint8ClampedArray(4*w*h)
      return {data:new Uint8ClampedArray(canvas.data.length)}
    },
    putImageData({data},dx,dy,x,y,w,h){
      for(let row=y;row<y+h;row++){
        const i=4*(row*canvas.width+x)
        canvas.data.set(data.subarray(i,i+4*w),i)
      }
    }
  })}
  return canvas
}
function view(){
  return {save(){},restore(){},drawImage(canvas){this.alpha=canvas.data.filter((v,i)=>i%4===3)}}
}

test('held shadows follow the camera and refresh on motion, fading, clipping and a new pose',t=>{
  globalThis.document={createElement:surface}
  t.after(()=>{delete globalThis.document})
  const {span,density,zero}=shadowGrid
  const heights=new Uint8Array((span*density)**2).fill(zero)
  // Raised ground, gaps and level terrain all cut the same footprint.
  for(let y=660;y<684;y++)for(let x=660;x<684;x++)
    heights[y*span*density+x]=x%9===0?0:zero+(x+y)%18
  const shadow=battleShadow(heights),fresh=battleShadow(heights)
  const body={position:{x:50,y:.08,z:50}}
  const depth=Float32Array.from({length:625},(_,i)=>i%7===0?-Infinity:(i%17)*.05)
  let reads=0
  const watched=new Proxy(depth,{get(a,i){reads++;return a[i]}})
  let pose={depth:watched,left:-12.4,top:-12.7,high:.8,width:25,height:25}
  const main=view(),inset=view(),reference=view()
  function draw(cx,cy,reuse,ctx=main,w=240,h=160,cover=false){
    const scale=20
    const screen=p=>[w/2+(p.x-cx)*scale,h/2+(p.y-cy)*groundAspect*scale]
    for(const [pass,target] of [[shadow,ctx],[fresh,reference]]){
      target.alpha=null
      pass.begin(target,screen,scale,w,h)
      if(cover)pass.add({position:body.position},{...pose,depth})
      // A fresh reference object always forces a complete depth test.
      pass.add(body,pass===shadow?pose:{...pose,depth})
      pass.draw(target,screen,scale)
    }
    assert.ok(reference.alpha?.some(Boolean))
    assert.deepEqual(ctx.alpha,reference.alpha)
    assert.equal(reads===0,reuse)
    reads=0
    return ctx.alpha
  }
  const first=draw(50,50,false)
  draw(50,50,true)
  draw(50.5,49.5,true)
  draw(50,50,false,inset,105,72)
  assert.deepEqual(draw(50,50,true),first)
  draw(55.8,50,false)
  draw(55.8,50,true)
  draw(50,50,false)
  body.position.x+=.25
  draw(50,50,false)
  body.position.y+=.5
  draw(50,50,false)
  body.position.z-=.5
  const solid=draw(50,50,false)
  body.fadeOpacity=.4
  // Removing an overlapping actor must expose the weaker shadow underneath.
  assert.deepEqual(draw(50,50,false,main,240,160,true),solid)
  const faded=draw(50,50,true)
  assert.notDeepEqual(solid,faded)
  // poseShadow updates the existing depth array in place.
  depth.fill(.75)
  pose={...pose}
  assert.notDeepEqual(draw(50,50,false),faded)
  draw(50,50,true)
  draw(50,50,false,main,180,100)
})
