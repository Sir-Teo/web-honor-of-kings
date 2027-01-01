import {test} from 'node:test'
import assert from 'node:assert/strict'
import {slowKind,slowTrails} from '../web/slow-trail.js'
import {slowLayers} from '../web/assets/slow-trail.js'
import {clearSlows,slowFromCamp} from '../web/traits.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

function sample(u){
  const trails=slowTrails()
  return (time,{low=false,reduced=false,hidden=false}={})=>{
    const marks=[]
    trails([u],time,new Set(hidden?[u]:[]),()=>true,p=>p,low,reduced,
      (kind,{x,y},width,angle,alpha)=>marks.push({kind,x,y,width,angle,alpha}))
    return marks
  }
}

test('the same slow clears on Purify regardless of source, stacks or ice overlap',()=>{
  const u=new Match(heroes[0]).player
  slowFromCamp({buff:'boar'},u,1)
  assert.equal(slowKind(u,1),'regular')
  u.chill=12
  for(const key of ['frostEnd','coldUntil','freezeSlow','impactSlow','shockUntil','scarSlow']){
    u[key]=5
    assert.equal(slowKind(u,4),'snow')
    assert.equal(slowKind(u,5),'regular')
  }
  u.moonUntil=7
  assert.equal(slowKind(u,6),undefined)
  assert.equal(slowKind(u,7),'regular')
  clearSlows(u)
  assert.equal(slowKind(u,7),undefined)
})

test('APK ground particles grow, fade and stay at their birth positions independent of frame cadence',()=>{
  const u={x:0,y:2,life:1,hp:100,slow:4,runDistance:0}
  const sparse=sample(u),dense=sample(u)
  sparse(0)
  dense(0)
  for(let i=1;i<=14;i++){
    u.x=u.runDistance=i/8
    dense(i/32)
  }
  const marks=sparse(.4375)
  assert.deepEqual(marks,dense(.4375))
  assert.deepEqual(marks.map(m=>m.x),[0,.5,1,1.5])
  assert.ok(marks[0].width>marks[1].width&&marks[0].alpha<marks[1].alpha)
  assert.equal(slowLayers.regular.life,.6)
  u.x=12
  assert.deepEqual(sparse(.55).map(m=>m.x),[.5,1,1.5,12])
  assert.deepEqual(sparse(.6,{hidden:true}),[])
  assert.deepEqual(sparse(.65),[])
  assert.deepEqual(sparse(.7).map(m=>m.x),[12])
  u.life++
  assert.deepEqual(sparse(.72),[])
  u.hp=0
  assert.deepEqual(sparse(.8),[])
})

test('Low retains the APK snow budget and uses one steady ordinary mark, reduced motion holds both',()=>{
  const u={x:1,y:2,hp:100,slow:3,frostEnd:1}
  const frame=sample(u)
  frame(0,{low:true})
  assert.equal(frame(.45,{low:true}).length,4)
  assert.deepEqual(frame(.5,{reduced:true}),frame(.9,{reduced:true}))
  const fixed=frame(1,{low:true})
  assert.equal(fixed.length,1)
  assert.equal(fixed[0].kind,'regular')
  assert.deepEqual(frame(2,{reduced:true}),fixed)
  u.x=3
  assert.equal(frame(2.1,{low:true})[0].x,3)
  assert.deepEqual(frame(3),[])
})

test('replay seeks rebuild marks across a short blink, a slow refresh, an icy hit and a cleanse',()=>{
  const g=new Match(heroes.find(h=>h.id===166)),u=g.player
  Object.assign(u,{x:45,y:50,common:'flash'})
  beginRecording(g)
  const at=(t,props)=>{
    Object.assign(u,props)
    g.time=t
    captureFrame(g)
  }
  at(1,{smiteSlow:3})
  at(1.1,{x:45.5})
  at(1.2,{x:46.5,commonReady:90})
  at(1.3,{smiteSlow:5,x:47})
  at(1.4,{x:47.5})
  at(1.5,{frostEnd:2})
  at(2,{})
  clearSlows(u)
  at(2.3,{})
  at(3,{})
  const track=structuredClone(finishRecording(g).field)
  const actor=track.actors.find(a=>a.kind==='hero'&&a.slot===g.units.indexOf(u))
  assert.deepEqual(actor.changes.replaySlow,[1,{kind:'regular',at:1},1.5,{kind:'snow',at:1.5},2,{kind:'regular',at:2},2.3,null])
  const {game,seek}=fieldPlayback(g,track)
  const frame=sample(game.player)
  const marks=t=>{seek(t,0);return frame(t)}
  const after=marks(1.45)
  assert.deepEqual(after.map(m=>m.x),[45,45.5,46.75,47.375])
  assert.equal(marks(1.6)[0].kind,'snow')
  assert.deepEqual(marks(2.31),[])
  assert.equal(marks(2.1)[0].kind,'regular')
  assert.deepEqual(marks(.9),[])
  assert.deepEqual(marks(1.45),after)
})

test('ice slow flakes have world-space births, stable tiles and no reduced-motion or Low emissions',()=>{
  const u={hero:{id:152},x:1,y:2,hp:100,frostEnd:3,runDistance:0}
  const sample=()=>{
    const trails=slowTrails()
    return (t,low=false,reduced=false)=>{
      const out=[]
      trails([u],t,new Set(),()=>true,p=>p,low,reduced,()=>{},(...args)=>out.push(args))
      return out
    }
  }
  const a=sample(),b=sample()
  a(0);b(0)
  for(let i=1;i<=12;i++){
    u.runDistance=i/8;u.x=1+u.runDistance
    a(i/30)
  }
  const sparse=b(.4)
  assert.equal(sparse.length,2)
  const dense=a(.4)
  for(const [i,[x,y,z,size,yaw,color,alpha,cell]] of sparse.entries()){
    assert.ok(Math.abs(dense[i][0]-x)<1e-8)
    assert.deepEqual(dense[i].slice(1),sparse[i].slice(1))
    assert.ok(y>0&&size>0&&size<=.35&&alpha>0&&alpha<1)
    assert.ok(Number.isFinite(yaw+z)&&color.every(c=>c>=0&&c<=255))
    assert.ok(cell>=0&&cell<4&&Number.isInteger(cell))
  }
  assert.ok(sparse[0][0]<1.8&&sparse[1][0]>2)
  assert.deepEqual(a(.45,true),[])
  assert.deepEqual(a(.5,false,true),[])
  assert.deepEqual(a(.55),[])
})
