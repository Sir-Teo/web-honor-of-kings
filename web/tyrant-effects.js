import {clawEffects} from './tyrant-claws.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {reignFlash} from './assets/reign.js'
import {inSight} from './vision.js'

function tint(mesh,frame,layer){
  const [r,g,b,a]=layer.tint
  const [x,y,z]=frame.rgb
  mesh.material.color.setRGB(r*x,g*y,b*z).multiplyScalar(layer.gain/255)
  mesh.material.opacity*=a
}

export async function tyrantEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const high=game.settings.quality!=='eco'
  const clawMaps=['edge','mask']
  if(high)clawMaps.push('trail')
  const [data,slam,pulse,halo,claws]=await Promise.all([
    fetch('assets/tyrant-impact.json').then(r=>r.json()),
    ...['slam','pulse','halo'].map(k=>loader.loadAsync('assets/tyrant-'+k+'.png')),
    Promise.all(clawMaps.map(k=>loader.loadAsync('assets/tyrant-claw-'+k+'.png'))).catch(console.warn)
  ])
  const light={depthTest:false,blending:T.AdditiveBlending}
  // The two half rings can occupy different cells of the sheet at the
  // same instant. Share the image, but keep the UV transforms separate.
  const arcs={}
  for(const [kind,sheet] of Object.entries({slam,pulse})){
    arcs[kind]=data[kind].arcs.map(()=>{
      const map=sheet.clone()
      map.repeat.set(.5,.5)
      // Mip levels blend adjacent cells and erase the thin forks.
      map.generateMipmaps=false
      map.minFilter=T.LinearFilter
      return effectPool(scene,data.mesh,map,light)
    })
  }
  const plane=new T.PlaneGeometry()
  function glowPool(name,options){
    return effectPool(scene,{name,position:plane.attributes.position.array,
      uv:plane.attributes.uv.array,index:Array.from(plane.index.array)},halo,options)
  }
  const flash=glowPool('p_glow',light),shadow=glowPool('p_Drak',{depthTest:false})
  // Only LOD3 includes a Reign hit emitter. Its detached glow is
  // approximated with the existing Tyrant halo texture.
  const reign=high&&glowPool('Reign hit',light)
  const swipe=claws&&clawEffects(scene,claws[0],claws[1],claws[2],high?glowPool('Claw flash',{}):null)
  const pools=[...arcs.slam,...arcs.pulse,flash,shadow]
  if(reign)pools.push(reign)
  const reach=Math.max(...data.mesh.position.map(Math.abs))
  function glow(pool,layer,zone,age,gain){
    const frame=particleFrame(layer,age)
    if(!frame)return
    const mesh=pool.take(frame.alpha*gain)
    tint(mesh,frame,layer)
    mesh.position.set(zone.x,.12,zone.y)
    mesh.rotation.x=-Math.PI/2
    mesh.scale.setScalar(zone.radius*2.6*frame.width/layer.width.at(-1)[1])
    mesh.renderOrder=pool===shadow?1:2
  }
  function burst(zone,t){
    const layer=data[zone.kind],age=t-zone.last
    if(layer.p_Drak)glow(shadow,layer.p_Drak,zone,t-zone.first,.6)
    glow(flash,layer.p_glow,zone,age,.58)
    const elapsed=age-layer.delay
    const extent=Math.max(...layer.arcs.map(arc=>arc.width.at(-1)[1]))
    for(const [i,arc] of layer.arcs.entries()){
      const frame=particleFrame(arc,elapsed)
      if(!frame)continue
      const mesh=arcs[zone.kind][i].take(frame.alpha)
      const tile=Math.min(3,Math.floor(4*elapsed/arc.life))
      mesh.material.map.offset.set((tile%2)/2,tile<2?.5:0)
      tint(mesh,frame,layer)
      mesh.material.color.multiplyScalar(1.8)
      mesh.position.set(zone.x,layer.height,zone.y)
      mesh.quaternion.fromArray(layer.rotation)
      mesh.rotateZ(i*Math.PI+zone.index*1.25+elapsed*arc.spin)
      mesh.scale.setScalar(zone.radius*.89*frame.width/(reach*extent))
      mesh.renderOrder=3
    }
  }
  return (visible,reduced,hidden)=>{
    if(!reduced)for(const boss of game.bosses){
      if(boss.buff!=='tyrant'||!boss.hp)continue
      if(!hidden.has(boss)&&visible(boss))swipe?.draw(boss,game.time)
      const z=boss.impact
      if(z?.last==null||!visible(z)||!inSight(game,z,game.player.team))continue
      if(game.time-z.last<.4||z.kind==='pulse'&&game.time-z.first<data.pulse.p_Drak.life)burst(z,game.time)
    }
    if(reign&&!reduced)for(const f of game.fx){
      if(!f.reign||!visible(f.end)||!inSight(game,f.end,game.player.team))continue
      const frame=particleFrame(reignFlash,game.time-f.start)
      if(!frame)continue
      const mesh=reign.take(frame.alpha)
      mesh.material.color.setRGB(...frame.rgb.map(n=>n/255))
      mesh.position.set(f.end.x,1,f.end.y)
      mesh.quaternion.copy(camera.quaternion)
      mesh.scale.set(frame.width,frame.height,1)
    }
    swipe?.finish()
    for(const pool of pools)pool.finish()
  }
}
