import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function songPools(scene){
  const loader=new T.TextureLoader()
  const [data,note,pulse,light,gold]=await Promise.all([
    fetch('assets/cai-yan.json').then(r=>r.json()),
    ...['earworm','heal-pulse','kaizer-trail','arthur-trail'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools={}
  for(const [name,map] of Object.entries({hymn:light,pulse,edge:light,tune:gold,ward:pulse,impact:light,sound:note})){
    pools[name]=effectPool(scene,data[name],map,{blending:T.AdditiveBlending})
  }
  return pools
}

export async function songEffects(scene,game){
  const pools=await songPools(scene)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  function sound(p,y,size,rotation){
    const mesh=place('sound',p,y,0,size,.72)
    // The sound plane is in XZ, unlike the XY ground rings.
    mesh.rotation.set(.8,rotation,0)
  }
  return (hidden,visible,displayPoint=u=>u)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==184||hidden.has(u))continue
      if(u.songEnd>t&&visible(u)){
        const phase=Math.min(1,(t-(u.songPulse??t))*2)
        const fade=Math.min(1,(u.songEnd-t)*4)
        place('edge',displayPoint(u),.13,-t,16,.65*fade)
        place('hymn',displayPoint(u),.16,t*1.5,16,.58*fade)
        place('pulse',displayPoint(u),.19,-t,14*(.4+.6*phase),(1-phase)*.75)
      }
      if(!(u.tuneEnd>t))continue
      const fade=Math.min(1,(u.tuneEnd-t)*4)
      if(visible(u))place('tune',displayPoint(u),.2,t,17,.75*fade)
      const a=u.recipient
      if(!(a?.wardEnd>t)||hidden.has(a))continue
      const progress=Math.min(1,(t-u.tunePulse)*2)
      if(visible(a))place('ward',displayPoint(a),.25,t*3,9,.95*fade)
      if(a!==u){
        const from=displayPoint(u),to=displayPoint(a)
        const point={x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress}
        if(visible(point))sound(point,1.25+Math.sin(progress*Math.PI),1.8,progress*6)
      }
    }
    for(const n of game.notes){
      if(!visible(n)||n.u.team!==game.player.team&&!inSight(game,n,game.player.team))continue
      const progress=n.target?1-n.remaining/.25:0
      sound(n,1.4+Math.sin(progress*Math.PI),2.65,t*7)
    }
    for(const f of game.fx){
      if(f.kind!=='earworm'||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      place('impact',f.p,.6,a*4,f.r*(.6+a)/.59,1-a)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
