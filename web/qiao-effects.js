import {fanRelease,fanSpeed} from './xiao-qiao.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {shape} from './aim.js'
import {bloomTrail,stormLayers} from './meteor-storm.js'

export async function qiaoPools(scene,stage=false){
  const loader=new T.TextureLoader()
  const [data,fan,glow,light,flower,meteor,storm]=await Promise.all([
    fetch('assets/xiao-qiao.json').then(r=>r.json()),
    ...['blossoming-fan','soul-blast','kaizer-trail','storm-flower'].map(k=>loader.loadAsync('assets/'+k+'.png')),
    loader.loadAsync('assets/meteor.png'),
    Promise.all([
      fetch('assets/meteor-storm.json').then(r=>r.json()),
      ...['trail','impact','cast'].map(k=>loader.loadAsync('assets/meteor-'+k+'.png'))
    ]).catch(()=>null)
  ])
  for(const map of [light,glow])map.wrapS=map.wrapT=T.RepeatWrapping
  const pools={}
  for(const [name,map] of Object.entries({fan,edge:light,spiral:glow,wind:light,warning:glow})){
    pools[name]=effectPool(scene,data[name],map,name==='fan'?{transparent:false,depthWrite:true}:{blending:T.AdditiveBlending})
  }
  // Spell03 supplies a particle texture without a mesh. Lay it on the ground.
  const plane=new T.PlaneGeometry()
  const sprite={position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:Array.from(plane.index.array)}
  pools.meteor=effectPool(scene,{...sprite,name:'meteor'},meteor,{blending:T.AdditiveBlending})
  pools.flower=effectPool(scene,{...sprite,name:'huazhen_xjj_02_1'},flower,{blending:T.AdditiveBlending,color:0xff8add})
  if(storm){
    const [track,trail,impact,cast]=storm
    stormLayers(scene,pools,sprite,track,{trail,impact,cast,flower},stage)
  }
  return pools
}

export async function qiaoEffects(scene,game){
  const pools=await qiaoPools(scene)
  const storm=pools.meteor,scale=1/1.11
  const blooms=storm.track&&bloomTrail(storm.track.bloom)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(name==='spiral'||name==='wind'?0:-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  function draw(hidden,visible,reduced,displayPoint=u=>u){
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
        const origin=displayPoint(u)
        place('flower',origin,.12,left*.4,shape(u.hero,2).reach*2,.28*fade)
        storm.cast?.(6-left,origin.x,origin.y,scale,Math.atan2(u.face.x,u.face.y),reduced)
        blooms?.(u,reduced?null:6-left,(p,age)=>{
          if(seen(p))storm.bloom(age,p.x,p.y,scale,p.angle)
        },origin)
      }else blooms?.(u,null)
    }
    for(const f of game.fx){
      if(f.kind==='meteor'&&storm.strike){
        const e=f.target
        if(e.hp&&e.life===f.life&&!hidden.has(e)&&seen(e)){
          const {x,y}=displayPoint(e)
          storm.strike(t-f.start,x,y,scale,0,reduced)
        }
        continue
      }
      if((f.kind!=='whirlwind'&&!f.flower)||!seen(f.p))continue
      const age=t-f.start,a=age/f.duration
      if(a<0||a>=1)continue
      if(f.flower){
        if(storm.strike)storm.strike(age+storm.track.impact.delay,f.p.x,f.p.y,scale,0,reduced)
        else place('flower',f.p,.18,a*2,2*f.r*(.6+a),1-a)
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
  draw.meteor=!!storm.strike
  return draw
}

// The hero viewer has no world target. Keep the fan inside the stage and
// blend its position with the animated hand at launch and catch.
export function previewFan(body,release,pool){
  const hand=body.getObjectByName('Bip001 Prop1'),point=new T.Vector3()
  return (time,aspect)=>{
    const elapsed=time-fanRelease,progress=elapsed*fanSpeed/(2*shape({id:106},0).reach)
    const flying=progress>=0&&progress<1
    release(flying)
    if(flying){
      const fan=pool.take(),arc=Math.sin(progress*Math.PI)
      const reach=Math.min(1.05,aspect*.84)
      body.worldToLocal(hand.getWorldPosition(point))
      fan.position.set(reach*Math.sin(progress*2*Math.PI),1.5+.4*arc,1.2*arc)
      fan.position.lerp(point,Math.max(0,1-arc*3))
      fan.rotation.set(.85,elapsed*22,.2)
      fan.scale.setScalar(Math.min(.68,aspect*.56))
    }
  }
}
