import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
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

export function winterLayers(scene,pools,data,low,{mist,wind,ground,flash,cracks,fracture}){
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

  function storm(place,x,z,r,age,reduced,pitch=-Math.PI/2){
    if(age<0||age>=tracks.wind.duration)return
    const fade=Math.min(1,(tracks.wind.duration-age)*2)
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
  return {storm,impact,prison}
}

function tint(mesh,frame){
  const [red,green,blue]=frame.rgb
  mesh.material.color.setRGB(red/255,green/255,blue/255,T.SRGBColorSpace)
}
