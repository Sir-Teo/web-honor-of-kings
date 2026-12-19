import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {inSight} from './vision.js'

export async function spawnEffects(scene,game){
  const loader=new T.TextureLoader()
  const [data,trail,light]=await Promise.all([
    fetch('assets/spawn.json').then(r=>r.json()),
    loader.loadAsync('assets/spawn-trail.png'),
    loader.loadAsync('assets/recall-lift.png')
  ])
  const options={blending:T.AdditiveBlending}
  const ribbons=effectPool(scene,data.spiral,trail,options)
  const pillars=effectPool(scene,data.pillar,light,options)
  const {clip,tint}=data,end=(clip.frames.length-1)/clip.rate
  function place(mesh,node,p,width,height){
    mesh.quaternion.fromArray(node.rotation)
    mesh.position.set(p.x+node.position[0],node.position[1],p.y+node.position[2])
    mesh.scale.set(width*node.scale[0],width*node.scale[1],height*node.scale[2])
    mesh.material.color.fromArray(tint)
  }
  return (hidden,visible,reduced)=>{
    for(const u of game.heroes){
      const age=game.time-u.spawnedAt,p=u.spawn
      if(!u.hp||age<0||age>=end||hidden.has(u)||!visible(p))continue
      if(u.team!==game.player.team&&!inSight(game,p,game.player.team))continue
      const fade=Math.min(1,age*8,(end-age)*3)
      const beam=pillars.take(fade*(reduced?.26:.58))
      place(beam,data.column,p,6,3.4)
      if(reduced)continue
      const scroll=sample(clip,age)
      for(const [i,node] of data.layers.entries()){
        const spiral=ribbons.take(fade*.94)
        place(spiral,node,p,19,8)
        // Each slot keeps a separate UV clock, including simultaneous revives.
        if(spiral.material.map===trail)spiral.material.map=trail.clone()
        spiral.material.map.offset.x=scroll[i]
      }
    }
    pillars.finish()
    ribbons.finish()
  }
}
