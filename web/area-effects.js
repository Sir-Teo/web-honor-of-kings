import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {intimidateMaps,intimidateBatches,intimidateGeometry} from './intimidate-effects.js'
import {executeMaps,executeBlades} from './execute-effects.js'
import {inSight} from './vision.js'

export const areaSpells=['execute','stun','intimidate']

export async function areaEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const guard=game.heroes.some(u=>u.common==='intimidate')
  const execute=game.heroes.some(u=>u.common==='execute')
  const [{models,blades,spiral},buff,bladeMaps,band,ice]=await Promise.all([
    fetch('assets/area-spells.json').then(r=>r.json()),
    guard&&intimidateMaps(loader,game).catch(console.warn),
    execute&&executeMaps(loader).catch(console.warn),
    ...['healing-band','kaizer-trail'].map(name=>loader.loadAsync('assets/'+name+'.png'))
  ])
  const drawGuard=buff&&intimidateBatches(scene,game,camera,models.spiral,...buff)
  const bladesFx=bladeMaps&&executeBlades(scene,game,models,blades,...bladeMaps)
  const pools={}
  for(const [key,map] of Object.entries({rim:band,shock:ice,spiral:buff?buff[1]:band})){
    map.wrapS=map.wrapT=T.RepeatWrapping
    const part=key==='spiral'&&buff?intimidateGeometry(models[key],buff[0].spiral):models[key]
    pools[key]=effectPool(scene,part,map,{blending:T.AdditiveBlending})
  }
  function place(name,p,height,size,angle,alpha,color){
    const mesh=pools[name].take(alpha)
    mesh.position.set(p.x,height,p.y)
    mesh.rotation.set(-Math.PI/2,angle,0,'YXZ')
    mesh.scale.setScalar(size)
    mesh.material.color.set(color)
    return mesh
  }
  return (visible,reduced,hidden,point,elevation)=>{
    if(drawGuard)drawGuard(hidden,visible,point,reduced,elevation)
    for(const fx of game.fx){
      if(!fx.areaSpell||!visible(fx.p)||!inSight(game,fx.p,game.player.team))continue
      const age=game.time-fx.start,t=age/fx.duration
      const fade=Math.min(1,(1-t)*2),progress=reduced?1:1-(1-t)**3
      const {p,r,color}=fx
      switch(fx.areaSpell){
        case 'stun':
          place('shock',p,.26,r*(.45+.55*progress)/2.1,reduced?0:t,.95*fade,0xffffff)
          place('rim',p,.16,2*r,0,.72*fade,color)
          break
        case 'execute':{
          if(bladesFx)bladesFx.draw(p,r,age,reduced)
          else place('rim',p,.16,2*r,0,.85*fade,color)
          break
        }
        case 'intimidate':{
          const [size,offset,opacity]=sample(spiral,age)
          const mesh=place('spiral',p,.18,(reduced?1:size/5.94)*r/.69,
            reduced?0:offset*Math.PI,opacity*1.5,color)
          if(buff){
            const {spiral,tint}=buff[0]
            const [red,green]=sample(tint,age)
            mesh.scale.z=spiral.scale[2]
            mesh.material.color.setRGB(red,green,spiral.color[2],T.SRGBColorSpace).multiplyScalar(spiral.gain)
            mesh.material.map.repeat.fromArray(spiral.layers[0].repeat)
            mesh.material.map.offset.y=reduced?0:offset
          }else mesh.scale.z=6.45
          place('rim',p,.14,2*r,0,.6*fade,buff?0xffaf64:color)
          break
        }
      }
    }
    if(bladesFx)bladesFx.finish()
    for(const pool of Object.values(pools))pool.finish()
  }
}
