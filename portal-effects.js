import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {portalProgress} from './portal.js'
import {inSight} from './vision.js'

export async function portalEffects(scene,game){
  const loader=new T.TextureLoader()
  const [{models,scale},band,ice]=await Promise.all([
    fetch('assets/portal.json').then(r=>r.json()),
    loader.loadAsync('assets/healing-band.png'),
    loader.loadAsync('assets/kaizer-trail.png')
  ])
  const options={blending:T.AdditiveBlending}
  // Fade the tips of the crossed strips where the APK material would taper.
  models.beam.colors=models.beam.position.map((_,i)=>Math.max(0,1+models.beam.position[i-i%3]/12))
  const beams=effectPool(scene,models.beam,band,options)
  const circles=effectPool(scene,models.circle,ice,options)
  const exits=effectPool(scene,models.exit,ice,options)
  function floor(pool,p,size,angle,opacity){
    const mesh=pool.take(opacity)
    mesh.position.set(p.x,.16,p.y)
    mesh.rotation.set(-Math.PI/2,angle,0,'YXZ')
    mesh.scale.setScalar(size)
  }
  function beam(p,t,reduced){
    const [length,y,z]=sample(scale,(reduced?.26:t)*(scale.frames.length-1)/scale.rate)
    const mesh=beams.take(.72)
    mesh.position.set(p.x,.12,p.y)
    // The beam runs along local -X. Cross two strips to keep it visible from above.
    mesh.rotation.set(0,Math.PI/4,-Math.PI/2,'YXZ')
    mesh.scale.set(.66*length,2*y,2*z)
    mesh.material.color.set(0x65caff)
    const cross=beams.take(.54)
    cross.position.copy(mesh.position)
    cross.rotation.set(0,-Math.PI/4,-Math.PI/2,'YXZ')
    cross.scale.copy(mesh.scale)
    cross.material.color.set(0xb7eeff)
  }
  function exit(channel,t,hidden,visible,reduced){
    const {v,u}=channel
    if(!visible(v)||v.hp&&hidden.has(v)||u.team!==game.player.team&&!inSight(game,v,game.player.team))return
    floor(exits,v,2.9,reduced?0:-t,.85)
    beam(v,portalProgress(channel,t),reduced)
  }
  return (hidden,visible,reduced)=>{
    const {open,ready,channel}=game.portal,t=game.time
    const spawn=game.sprite.spawn
    if(open&&visible(spawn)){
      floor(circles,spawn,5.8,reduced?0:t*.45,ready>t?.24:.9)
      if(channel&&!hidden.has(channel.u))beam(channel.u,portalProgress(channel,t),reduced)
    }
    if(channel)exit(channel,t,hidden,visible,reduced)
    for(const u of game.heroes)if(u.teleport){
      if(visible(u)&&!hidden.has(u)){
        floor(circles,u,3.5,reduced?0:t*.45,.85)
        beam(u,portalProgress(u.teleport,t),reduced)
      }
      exit(u.teleport,t,hidden,visible,reduced)
    }
    for(const fx of game.fx){
      if(!fx.portalArrival||!visible(fx.p)||!inSight(game,fx.p,game.player.team))continue
      const age=(t-fx.start)/fx.duration
      floor(exits,fx.p,reduced?3:2.9+age*2,reduced?0:-t,1-age)
    }
    circles.finish()
    beams.finish()
    exits.finish()
  }
}
