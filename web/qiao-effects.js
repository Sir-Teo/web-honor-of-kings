import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {shape} from './aim.js'

export async function qiaoEffects(scene,game){
  const loader=new T.TextureLoader()
  const [data,fan,glow,light,flower]=await Promise.all([
    fetch('assets/xiao-qiao.json').then(r=>r.json()),
    ...['blossoming-fan','soul-blast','kaizer-trail','storm-flower'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  for(const map of [light,glow])map.wrapS=map.wrapT=T.RepeatWrapping
  const pools={}
  for(const [name,map] of Object.entries({fan,edge:light,spiral:glow,wind:light,warning:glow})){
    pools[name]=effectPool(scene,data[name],map,name==='fan'?{transparent:false,depthWrite:true}:{blending:T.AdditiveBlending})
  }
  // Spell03 supplies a particle texture without a mesh. Lay it on the ground.
  const plane=new T.PlaneGeometry()
  pools.flower=effectPool(scene,{name:'huazhen_xjj_02_1',position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:Array.from(plane.index.array)},flower,{blending:T.AdditiveBlending,color:0xff8add})
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(name==='spiral'||name==='wind'?0:-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible)=>{
    const t=game.time,seen=p=>visible(p)&&inSight(game,p,game.player.team)
    for(const u of game.heroes){
      if(u.hero.id!==106)continue
      const f=u.fan
      if(f?.x!=null&&seen(f)){
        const angle=(t-f.release)*22
        const blade=place('fan',f,1.45+.14*Math.sin(angle),angle,1.8)
        blade.rotation.x=.18*Math.cos(angle)
        blade.rotation.z=.22
        blade.castShadow=true
        place('edge',f,.17,angle*.35,2*f.width,.55)
      }
      if(u.meteorUntil>t&&!hidden.has(u)&&visible(u)){
        const left=u.meteorUntil-t
        const fade=Math.min(1,(6-left)*4,left*3)
        place('flower',u,.12,left*.4,shape(u.hero,2).reach*2,.28*fade)
      }
    }
    for(const f of game.fx){
      if((f.kind!=='whirlwind'&&!f.flower)||!seen(f.p))continue
      const age=t-f.start,a=age/f.duration
      if(a<0||a>=1)continue
      if(f.flower){
        place('flower',f.p,.18,a*2,2*f.r*(.6+a),1-a)
        continue
      }
      const fade=Math.min(1,(1-a)*5)
      if(!f.active){
        place('warning',f.p,.18,age*4,2*f.r*(1-a),.9)
      }else{
        const vortex=place('spiral',f.p,.1,-age*6,f.r/6.7,.42*fade)
        vortex.scale.y=.5*Math.sin(Math.PI*a)
        place('wind',f.p,.28,age*6,f.r/2.44,fade)
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
