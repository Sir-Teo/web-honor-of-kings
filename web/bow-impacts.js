import * as T from './lib/three.module.min.js'
import {particleFrame} from './particle-frame.js'
import {effectPool} from './effect-pool.js'

const radians=Math.PI/180
const mix=([a,b],t)=>a+(b-a)*t

// Sample the cone and random ranges once per particle, independently of
// draw order and frame rate. Keep game RNG out of cosmetic effects.
export function bowBurst(layer,index,age,seed,reduced){
  const debris=layer.map==='fragment'
  if(reduced&&(debris||index))return
  function pick(offset){
    const n=Math.sin(seed+index*37.71+offset*13.49)*43758.5453
    return n-Math.floor(n)
  }
  const life=debris?layer.minLife+(layer.life-layer.minLife)*pick(0):layer.life
  if(age>=life)return
  const frame=particleFrame(layer,age*layer.life/life)
  if(!frame)return
  let [x,y,z]=layer.position
  let rotation=mix(layer.rotation,pick(1))
  if(layer.speed){
    const angle=Math.PI*2*pick(2),radius=Math.sqrt(pick(3))
    const spread=layer.angle*radians*radius
    const travel=mix(layer.speed,pick(4))*age
    const across=layer.radius*radius+Math.sin(spread)*travel
    // The impact prefab points down its local Z. Orient its ejected
    // fragments up and back from the arrow's arrival direction.
    const pitch=2*Math.atan2(layer.orientation[0],layer.orientation[3])
    const forward=Math.cos(spread)*travel,side=across*Math.sin(angle)
    x+=across*Math.cos(angle)
    y+=forward*Math.sin(pitch)+side*Math.cos(pitch)
    z-=forward*Math.cos(pitch)-side*Math.sin(pitch)
  }
  if(debris){
    y-=4.905*layer.gravity*age*age
    rotation+=age*mix(layer.spin,pick(5))
    frame.width*=mix(layer.size,pick(6))
    frame.height=frame.width
  }
  return {...frame,x,y,z,rotation}
}

function sprites(scene,name,map){
  const items=[]
  let used=0
  map.colorSpace=T.SRGBColorSpace
  return {
    take(){
      if(used===items.length){
        const blending=name==='fragment'||name==='glow'?T.NormalBlending:T.AdditiveBlending
        // Sparks start inside the struck mesh. Let the contact flash show
        // through it, while the flying debris still passes behind actors.
        const sprite=new T.Sprite(new T.SpriteMaterial({
          map,blending,depthWrite:false,depthTest:blending!==T.AdditiveBlending
        }))
        sprite.name='HouYi_hit_'+name
        scene.add(sprite)
        items.push(sprite)
      }
      const sprite=items[used++]
      sprite.visible=true
      return sprite
    },
    finish(){
      for(let i=used;i<items.length;i++)items[i].visible=false
      used=0
    }
  }
}

export async function bowImpacts(scene,low){
  const data=await fetch('assets/bow-hit-'+(low?4:3)+'.json').then(r=>r.json())
  const loader=new T.TextureLoader(),pools={}
  const names=new Set([...data.basic,...data.volley,...data.sun,...data.blast].map(l=>l.map))
  await Promise.all([...names].map(async name=>{
    const map=await loader.loadAsync('assets/bow-hit-'+name+'.png')
    if(name==='wave'){
      map.wrapS=map.wrapT=T.RepeatWrapping
      pools.wave=effectPool(scene,{...data.wave,name:'HouYi_hit_wave'},map,{blending:T.AdditiveBlending})
    }else pools[name]=sprites(scene,name,map)
  }))
  const all=Object.values(pools),sun=[...data.sun,...data.blast]
  function draw(f,age,reduced,scale=1){
    const layers=f.solar==='sun'?sun:data[f.solar]
    const seed=f.p.x*13+f.p.y*17+f.start*97
    const sin=Math.sin(f.yaw),cos=Math.cos(f.yaw)
    for(const layer of layers)for(let i=0;i<layer.count;i++){
      const frame=bowBurst(layer,i,age,seed,reduced)
      if(!frame)continue
      const {x,y,z,width,height,rotation,rgb,alpha}=frame
      const wave=layer.map==='wave'
      const object=pools[layer.map].take(alpha)
      const lift=f.height??(layer.position[1]?0:wave?.08:1.25)
      object.position.set(f.p.x+(x*cos+z*sin)*scale,Math.max(.08,lift+y*scale),f.p.y+(z*cos-x*sin)*scale)
      object.scale.set(width*scale,height*scale,1)
      if(wave)object.rotation.set(scene.isScene?-Math.PI/2:-1.18,f.yaw,rotation,'YXZ')
      else object.material.rotation=rotation
      if(!scene.isScene&&object.material.blending===T.AdditiveBlending)object.material.alphaMap=object.material.map
      const [r,g,b,a]=layer.tint
      object.material.color.setRGB(rgb[0]*r,rgb[1]*g,rgb[2]*b).multiplyScalar(layer.gain/255)
      object.material.opacity=alpha*a*(reduced?.55:1)
    }
  }
  function preview(solar,x,y,z,age,scale,reduced){
    if(age<0||age>=.5)return
    draw({solar,p:{x,y:z},height:y,yaw:0,start:0},age,reduced,scale)
  }
  return {draw,preview,finish(){for(const pool of all)pool.finish()}}
}
