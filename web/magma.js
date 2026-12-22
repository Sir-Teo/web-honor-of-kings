import {magmaRadius} from './lian-po-timing.js'
import * as T from './lib/three.module.min.js'
import {effectPool,impactSprites,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'

// The mask scrolls independently from the repeating color layer. Only clone
// UV transforms on first use so two casts can play at different ages.
function scroll(material,key,source,[sx,sy,u,v]){
  if(material[key]===source)material[key]=source.clone()
  material[key].repeat.set(sx,sy)
  material[key].offset.set(u,v)
}

export function magmaPool(scene,parts,low,{tide,cloud,vortex,glow,halo,crater,cracks,band,rocks}){
  const data=parts.magmaMotion
  const add={blending:T.AdditiveBlending}
  const repeat=map=>{map.wrapS=map.wrapT=T.RepeatWrapping;return map}
  // Each mask has its own sampler, even when two layers reuse a bitmap.
  const mask=(map,{mask:[x,y,u,v]})=>{
    const tex=repeat(map.clone())
    tex.repeat.set(x,y)
    tex.offset.set(u,v)
    return tex
  }
  // Project the lights onto the ground with the prefab's 0.1-unit quad.
  // A camera-facing sprite intersects the terrain halfway through the glow.
  const light=(name,map)=>effectPool(scene,{...parts.orbit,name},map,add)
  const pools={
    magma:effectPool(scene,parts.magma,mask(tide,data.magma),{...add,alphaMap:cloud}),
    pull:effectPool(scene,parts.pull,repeat(vortex),add),
    flash:light('baodian',glow),
    light:light('glow1',halo)
  }
  if(!low){
    pools.rim=effectPool(scene,parts.rim,mask(cracks,data.rim),{...add,alphaMap:band})
    pools.ground=effectPool(scene,parts.ground,crater)
    pools.halo=light('glow1_1',halo)
    pools.orbit=effectPool(scene,parts.orbit,glow,add)
    pools.debris=impactSprites(scene,'shitou',rocks,false)
  }
  function draw(age,point,reduced,landed=age>=1){
    if(age<0)return
    const preview=!point
    // Scale the outer rim to the six-unit area of effect in the arena.
    const scale=preview?.32:magmaRadius/(data.rim.size*.498)
    const x=point?.x??0,z=point?.y??0
    const place=(mesh,layer,width,opacity,r,g,b)=>{
      mesh.position.set(x,.035+scale*(low?layer.lowLift??layer.lift:layer.lift),z)
      mesh.scale.setScalar(scale*width)
      if(mesh.isMesh)mesh.rotation.set(-Math.PI/2,0,0)
      mesh.material.opacity=opacity
      mesh.material.color.setRGB(r,g,b)
      return mesh.material
    }
    function surface(key,seconds,texture){
      const layer=data[key]
      const [enabled,sx,sy,u,v,r,g,b,a]=sample(layer,seconds)
      if(!enabled||a<=0)return
      const mat=place(pools[key].take(a),layer,layer.size,preview?Math.min(1,a*1.6):a,r*layer.gain,g*layer.gain,b*layer.gain)
      scroll(mat,key==='pull'?'map':'alphaMap',texture,[sx,sy,u,v])
    }
    function emit(key,seconds){
      const layer=data[key],frame=particleFrame(layer,seconds-layer.delay)
      if(!frame||frame.width<=0)return
      const opacity=frame.alpha*layer.tint[3]
      const mesh=pools[key==='burst'?'pull':key].take(opacity)
      const rgb=frame.rgb.map((v,i)=>v/255*layer.tint[i]*layer.gain)
      const mat=place(mesh,layer,layer.size*frame.width,opacity,...rgb)
      if(key==='burst')scroll(mat,'map',vortex,[1,1,0,layer.offset])
      if(key==='light'||key==='halo'||key==='flash'){
        mesh.scale.multiplyScalar(10)
        mat.opacity*=preview?1:key==='flash'?.52:.38
        if(preview)mat.alphaMap=mat.map
      }
      return mesh
    }
    if(reduced){
      if(!landed)surface('magma',.3,cloud)
      else if(age<1.35)emit('flash',.32)
      return
    }
    surface('magma',age,cloud)
    emit('light',age)
    if(!low){
      surface('rim',age,band)
      emit('halo',age)
      emit('ground',age)
      const elapsed=age-data.debris.delay
      data.debris.stones.forEach((stone,i)=>{
        const frame=particleFrame(stone,elapsed)
        if(!frame)return
        const [dx,y,dz,angle]=sample(stone,elapsed)
        if(y<0)return
        const sprite=pools.debris.take()
        const mat=place(sprite,{lift:y},frame.width,frame.alpha,...frame.rgb.map(v=>v/255))
        sprite.position.x+=scale*dx
        sprite.position.z+=scale*dz
        mat.rotation=-angle
        scroll(mat,'map',rocks,[.5,.5,(i%2)*.5,i<2?.5:0])
      })
      // Spell02D leaves short-lived glints along the animated pivot's
      // orbit. Reconstruct each birth directly when seeking in a replay.
      const o=data.orbit
      for(let i=1;i<=o.duration*o.frequency;i++){
        const birth=i/o.frequency
        const spark=emit('orbit',age-birth)
        if(!spark)continue
        const angle=sample(o,birth+o.delay)[0]*Math.PI/180
        const [dx,dz]=o.offset,c=Math.cos(angle),s=Math.sin(angle)
        spark.position.x+=scale*o.radius*(dx*c-dz*s)
        spark.position.z-=scale*o.radius*(dx*s+dz*c)
      }
    }
    if(landed){
      if(low)emit('burst',age-1)
      else surface('pull',age-1,vortex)
      emit('flash',age-1)
    }
  }
  return {draw,finish(){for(const pool of Object.values(pools))pool.finish()}}
}
