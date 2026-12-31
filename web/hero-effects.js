import {AdditiveBlending,Quaternion,Vector3} from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {defeatLayers} from './assets/hero-defeat.js'
import {particleBatch} from './particle-batch.js'
import {particleFrame,particleVariation} from './particle-frame.js'
import {stepTrails} from './footfalls.js'
import {defeatVisible} from './vision.js'

const {glow_baodian:glow,guangzhu:beam,trail}=defeatLayers
const duration=(trail.frames.length-1)/trail.rate
const meter=1/1.11
const wet=[134,222,245],dust=[227,209,169],leaf=[129,192,80]

export function heroEffects(scene,camera,game,point,waterShader=false){
  const low=game.settings.quality==='eco'
  const p=new Vector3(),q=camera.quaternion
  const up=new Quaternion(),flat=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.PI/2)
  const batches=[],wakes=[]
  let steps,light,column,clouds,rings,ribbons
  function attach(name,map){
    const batch=(label,additive=true)=>{
      const b=particleBatch(scene,label,map,{additive})
      batches.push(b)
      return b
    }
    if(name==='beam')column=batch('siwang_tongyong')
    if(name==='ribbon')ribbons=effectPool(scene,trail.mesh,map,{blending:AdditiveBlending})
    if(low)return
    if(name==='glow')light=batch('glow_baodian')
    if(name==='dust')clouds=batch('FootDust',false)
    if(name==='wave'&&!waterShader)rings=batch('FootWake')
  }

  function step(mark,f){
    const {dx,dy,leg,surface}=mark
    const drift=.24*f,side=leg===1?1:-1
    const x=mark.x-dx*drift,y=mark.y-dy*drift
    const age=Math.sqrt(f),alpha=(1-f)**2
    const phase=particleVariation(mark.x+mark.y*17,leg)
    const wetStep=surface==='water'
    if(wetStep){
      if(waterShader)wakes.push(mark.x,mark.y,f)
      else{
        const size=.4+1.36*age
        rings?.add(p.set(mark.x,.055,mark.y),flat,size,size,phase*6.28,wet,.72*alpha)
      }
    }else{
      const size=.36+.7*age
      clouds?.add(p.set(x,.13+.27*f,y),q,size,size,phase*6.28,
        surface==='grass'?leaf:dust,.56*alpha,Math.floor(phase*4),2,2)
    }
    if(!light||surface==='dust')return
    // Small droplets or flecks of grass travel out from the planted foot.
    for(let i=0;i<3;i++){
      const offset=side*(.2+.18*i)*f,back=f*(.08+i*.17)
      const height=.1+f*((1.1+i*.6)-2.45*f)
      if(height<=0)continue
      p.set(x+dy*offset-dx*back,height,y-dx*offset-dy*back)
      light.add(p,q,.09,.18,side*(phase+f*2.4),wetStep?wet:leaf,.88*(1-f))
    }
  }

  function burst(d,age){
    const flash=light&&particleFrame(glow,age)
    if(flash){
      p.set(d.x+glow.offset[0]*meter,glow.offset[1]*meter,d.y)
      light.add(p,q,flash.width*meter,flash.height*meter,glow.angle,flash.rgb,flash.alpha)
    }
    const ray=column&&particleFrame(beam,age)
    if(ray){
      const length=ray.height*meter
      p.set(d.x+beam.offset[0]*meter,(beam.offset[1]+beam.speed*age)*meter+length/2,d.y)
      // The local revival mask runs left to right. Turn its bright end
      // toward the body and keep the pillar vertical under perspective.
      up.setFromAxisAngle(axis,camera.isPerspectiveCamera?Math.atan2(camera.position.x-p.x,camera.position.z-p.z):0)
      column.add(p,up,length,ray.width*meter,Math.PI/2,ray.rgb,ray.alpha)
    }
    if(ribbons){
      const [x,y,z,scroll,alpha]=sample(trail,age)
      if(alpha<=0)return
      const mesh=ribbons.take(2*alpha)
      // Keep texture transforms local to each simultaneous defeat.
      if(!mesh.userData.scroll)mesh.userData.scroll=mesh.material.map=mesh.material.map.clone()
      mesh.material.map.offset.x=scroll
      const [a,b,c,w]=trail.rotation,[dx,dy,dz]=trail.position
      mesh.quaternion.set(-a,-b,c,w)
      mesh.position.set(d.x+dx*meter,dy*meter,d.y-dz*meter)
      mesh.scale.set(x*meter,y*meter,-z*meter)
    }
  }
  const axis=new Vector3(0,1,0)
  function draw(hidden,visible,reduced,ending,travelTime,now){
    wakes.length=0
    if(!reduced&&ending==null){
      if(!low){
        steps??=stepTrails()
        steps(game,travelTime,hidden,visible,point,step)
      }
      for(const u of game.heroes){
        const d=u.defeat
        if(u.hp||u.sanctuary||!d||now<d.at||now-d.at>=duration||!defeatVisible(game,d)||!visible(d))continue
        burst(d,now-d.at)
      }
    }else steps=null
    for(const b of batches)b.finish()
    ribbons?.finish()
    return wakes
  }
  return {attach,draw}
}
