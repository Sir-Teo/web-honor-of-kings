import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {winterDelay} from './zhaojun-timing.js'
import {winterParticles} from './assets/winter-particles.js'
import {particleFrame} from './particle-frame.js'

// Precompute a repeatable cast. The APK supplies ranges rather than the random
// sequence. Skip emissions while all slots are occupied, including on a seek.
export function windSchedule(wind){
  let seed=152
  const pick=([a,b])=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return a+(b-a)*seed/4294967296
  }
  const particles=[]
  for(let i=0;i<wind.duration*wind.rate;i++){
    const start=i/wind.rate
    if(particles.filter(p=>p.start+p.life>start).length>=wind.limit)continue
    particles.push({start,life:pick(wind.life),size:pick(wind.size),angle:pick(wind.angle),
      spin:pick(wind.spin),alpha:pick(wind.alpha),width:wind.width,opacity:wind.opacity,color:wind.color})
  }
  return particles
}

// A fixed spiral distribution fills the warning cylinder. Depth, drift and
// descent are presentation choices. Use the same field for preview and play.
const snowPaths=Array.from({length:36},(_,i)=>({
  angle:i*2.399963,offset:(.17+i*.44872)%1,radius:.25+.64*Math.sqrt(i*.754878%1),
  life:1.1+.9*(i*.56984%1),width:.04+.076*(i*.41421%1),tile:i%4
}))
const iceColor=[192,230,255]

export function winterLayers(scene,pools,data,low,maps){
  const {mist,wind,ground,flash,cracks,fracture,ripple,spark,flakes,'spark-low':lowSpark}=maps
  const {tracks}=data
  const schedule=windSchedule(tracks.wind)
  const tier=low?tracks.eco:tracks.standard
  const plane=new T.PlaneGeometry()
  const sprite={position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:Array.from(plane.index.array)}
  const add={blending:T.AdditiveBlending}
  mist.wrapS=mist.wrapT=T.RepeatWrapping
  pools.wind=effectPool(scene,data.wind,wind,add)
  pools.storm=effectPool(scene,data.storm,mist,{})
  pools.burst=effectPool(scene,data.burst,mist,add)
  const circle=new T.CircleGeometry(.5,48)
  const disc={position:circle.attributes.position.array,uv:circle.attributes.uv.array,index:Array.from(circle.index.array)}
  pools.iceGround=effectPool(scene,{...disc,name:'Ice_bo_02'},ground,{})
  if(!low)pools.iceFlash=effectPool(scene,{...sprite,name:'Glow_CPxs_kx_035'},flash,add)
  pools.cracks=effectPool(scene,{...sprite,name:'magic_CPxs_kx_018'},cracks,add)
  pools.fracture=effectPool(scene,tracks.fracture,fracture,{...add,alphaMap:fracture})
  pools.wall=effectPool(scene,data.cage,mist,add)
  pools.freeze=effectPool(scene,{...sprite,name:'Ice_xjj_02'},maps.freeze,add)
  if(!low)pools.glint=effectPool(scene,{...sprite,name:'paokou_van_01'},maps.glint,add)

  const snow=pools.snow=particleBatch(scene,'Snow',flakes,{capacity:low?12:36})
  const position=new T.Vector3()
  function snowfall(x,z,r,time,fade,reduced,facing){
    const count=reduced?8:low?12:36
    for(let i=0;i<count;i++){
      const path=snowPaths[i]
      const phase=(path.offset+(reduced?0:time/path.life))%1
      const angle=path.angle+(reduced?0:time*.69)+.25*Math.sin(phase*2*Math.PI)
      const radius=r*path.radius
      position.set(x+Math.cos(angle)*radius,(.07+.95*(1-phase))*r,z+Math.sin(angle)*radius)
      const size=r*path.width
      const alpha=.91*fade*Math.min(1,phase*6,(1-phase)*4)
      snow.add(position,facing,size,size,angle,iceColor,alpha,path.tile,2,2)
    }
  }

  const flashKey=low?'spark-low':'spark'
  const sparkMap=low?lowSpark:spark
  pools.landingSpark=effectPool(scene,{...tracks.fracture,name:'WinterSpark'},sparkMap,add)
  if(!low)pools.landingRing=effectPool(scene,{...sprite,name:'Ice_bo_03'},ripple,add)

  // The source emits at 280 ms in its own drop. Align that instant with
  // the actual damage scan, as we do for the tip of the falling shard.
  function landing(place,x,z,scale,age,pitch=-Math.PI/2){
    const flash=winterParticles[flashKey],burst=particleFrame(flash,age)
    if(burst){
      // The shared burst mesh spans two units. Normalize the larger LOD4
      // flare so it reads as one hit even in a tightly packed wave.
      const width=burst.width*scale*(low?.27:.65)
      tint(place('landingSpark',x,flash.lift*scale,z,width,burst.alpha,low?pitch:0),burst)
    }
    if(low)return
    const layer=winterParticles.ripple,ring=particleFrame(layer,age)
    if(ring)tint(place('landingRing',x,layer.lift*scale,z,ring.width*scale*.75,ring.alpha,pitch),ring)
  }

  // Only a confirmed prison owns this mark. The cast's wall and cracks
  // stay on the ground when the target moves or cleanses the freeze.
  const patch=winterParticles[low?'freeze-low':'freeze']
  const fullWidth=patch.width.at(-1)[1]
  function freeze(place,x,z,scale,age,left,reduced,pitch=-Math.PI/2,facing){
    if(age<0||left<=0)return 0
    const fade=reduced?1:Math.min(1,left*6)
    const frame=particleFrame(patch,reduced?1:age,true)
    if(!frame)return 1
    if(frame.alpha){
      const sheet=place('freeze',x,patch.lift*scale,z,frame.width*scale,
        frame.alpha*fade*patch.gain*.65,patch.vertical?0:pitch)
      if(patch.vertical&&facing)sheet.quaternion.copy(facing)
      tint(sheet,frame)
    }
    if(!low&&!reduced){
      const layer=winterParticles.glint,flash=particleFrame(layer,age)
      if(flash?.width){
        // The flash is relative to the victim's center, not the terrain.
        const height=(1+layer.lift+layer.speed*age)*scale
        const mesh=place('glint',x,height,z,flash.width*scale,flash.alpha*layer.gain*.55,0)
        if(facing)mesh.quaternion.copy(facing)
        tint(mesh,flash)
      }
    }
    return frame.width/fullWidth
  }

  function prison(place,x,z,r,age,reduced,pitch=-Math.PI/2){
    const scale=r/4
    for(const [key,layer] of Object.entries(tier.prison)){
      if(reduced&&key==='fracture')continue
      const frame=particleFrame(layer,age)
      if(!frame)continue
      const lift=key==='wall'?.15:key==='cracks'?.05:.35
      const m=place(key,x,lift*scale,z,scale*frame.width,frame.alpha,pitch)
      tint(m,frame)
    }
  }

  function storm(place,x,z,r,age,reduced,pitch=-Math.PI/2,facing){
    if(age< -winterDelay||age>=tracks.wind.duration)return
    const fade=Math.min(1,(tracks.wind.duration-age)*2)
    const time=age+winterDelay
    if(facing)snowfall(x,z,r,time,Math.min(fade,time*6),reduced,facing)
    if(age<0)return
    const {rgba,life,period}=tracks.ground
    if(age%period<life||reduced){
      const sheet=place('storm',x,.1,z,r/5,rgba[3]*fade,pitch)
      sheet.material.color.setRGB(rgba[0],rgba[1],rgba[2],T.SRGBColorSpace)
    }
    if(reduced)return
    for(const p of schedule){
      const local=age-p.start
      if(local<0)break
      const frame=particleFrame(p,local)
      if(!frame)continue
      const m=place('wind',x,.12+r*.06,z,r/5*p.size*frame.width,p.alpha*frame.alpha*fade,pitch)
      m.rotateZ(-p.angle-local*p.spin)
      tint(m,frame)
    }
  }

  function impact(place,x,z,r,age,reduced,pitch=-Math.PI/2){
    if(age<0||age>=tier.floor.life)return
    const floor=particleFrame(tier.floor,age)
    if(floor){
      const m=place('iceGround',x,.09,z,r/5*(reduced?10:floor.width),floor.alpha,pitch)
      tint(m,floor)
    }
    if(reduced)return
    if(low){
      const frame=particleFrame(tier.impact,age)
      if(frame)tint(place('burst',x,.14,z,r/4*frame.width,frame.alpha,pitch),frame)
      return
    }
    const flash=particleFrame(tier.flash,age)
    if(flash)tint(place('iceFlash',x,.19,z,r/5*flash.width,flash.alpha*.7,pitch),flash)
    const [size,sx,sy,ox,oy,red,green,blue,alpha]=sample(tier.impact,age)
    if(alpha<=0)return
    const mesh=place('burst',x,.14,z,r/4*size,alpha*tier.impact.gain,pitch)
    const mat=mesh.material
    // A second cast may share this texture while its UV animation is at a
    // different frame. Never alter the storm sheet's coordinates.
    if(mat.map===mist)mat.map=mist.clone()
    if(mat.alphaMap)mat.alphaMap=mat.map
    mat.map.repeat.set(sx,sy)
    mat.map.offset.set(ox,oy)
    mat.color.setRGB(red,green,blue,T.SRGBColorSpace)
  }
  return {storm,impact,prison,freeze,landing}
}

function tint(mesh,frame){
  const [red,green,blue]=frame.rgb
  mesh.material.color.setRGB(red/255,green/255,blue/255,T.SRGBColorSpace)
}
