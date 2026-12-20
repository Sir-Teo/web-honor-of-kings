import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {inSight} from './vision.js'
import {particleFrame} from './particle-frame.js'
import {magmaPool} from './magma.js'
import {tremorPool} from './tremor.js'
import {ramMotion} from './assets/ram-motion.js'
import {spiritEffects} from './battle-spirit.js'
import {heavyReady,spiritSpeed} from './lian-po.js'
import {sweepEnd} from './dash-sweep.js'
import {fieldLift,attackClock} from './attack-motion.js'

const root=new T.Matrix4(),parent=new T.Quaternion()
const punchContact=7/30

// The first and third punches descend from opposite sides. Atk2 rises
// from below. Both heavy punches drive the right gauntlet straight out.
export function punchPose(pools,index,age,point,yaw=0){
  const data=pools.punch.motion
  const scale=point?1.25:1
  const side=(point?-1:1)*(index===2?-1:1)
  root.makeRotationY(yaw).scale(size.set(side*scale,scale,scale))
  if(point)root.setPosition(point.x,fieldLift,point.y)
  if(index>=3){
    const clip=data.heavy
    const [enabled,x,y,z,dx,dy,dz,sx,sy,sz,r,g,b,a]=sample(clip,age)
    if(enabled<1||a<=0)return
    const mesh=pools.gauntlet.take(a*clip.gain)
    parent.fromArray(clip.parent)
    mesh.position.set(dx,dy,dz).applyQuaternion(parent).add(size.set(x,y,z))
    mesh.quaternion.fromArray(clip.rotation).premultiply(parent)
    mesh.scale.set(sx,sy,sz)
    mesh.material.color.setRGB(r,g,b)
    if(!point)mesh.material.alphaMap=mesh.material.map
    mesh.applyMatrix4(root)
    return
  }
  const pose=data.poses[index===1?1:0]
  const elapsed=age-pose.delay
  for(const name of ['punch','smoke']){
    const layer=data[name],frame=particleFrame(layer,elapsed)
    if(!frame)continue
    const f=elapsed/layer.life*(data.spin.length-1)
    const i=Math.floor(f),spin=T.MathUtils.lerp(data.spin[i],data.spin[i+1],f-i)
    const mesh=pools[name].take(frame.alpha*layer.tint[3])
    mesh.position.fromArray(pose.position)
    mesh.quaternion.fromArray(pose[name])
    mesh.rotateZ(-spin)
    mesh.scale.setScalar(frame.width)
    const [r,g,b]=frame.rgb.map((v,j)=>v*layer.tint[j]/255)
    mesh.material.color.setRGB(r,g,b)
    if(!point&&name==='punch')mesh.material.alphaMap=mesh.material.map
    mesh.applyMatrix4(root)
  }
}
const size=new T.Vector3()

// The glow faces the camera on both the field and the hero stage.
function glowPool(scene,map){
  map.colorSpace=T.SRGBColorSpace
  const lights=[]
  let used=0
  return {
    take(opacity){
      if(used===lights.length){
        const light=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending}))
        light.name='glow (1)'
        scene.add(light)
        lights.push(light)
      }
      const light=lights[used++]
      light.visible=true
      light.material.opacity=opacity
      return light
    },
    finish(){
      for(let i=used;i<lights.length;i++)lights[i].visible=false
      used=0
    }
  }
}

export function ramLayers(age,place){
  for(const key of ['shield','trail','glow']){
    const layer=ramMotion[key]
    const frame=particleFrame(layer,age-layer.delay)
    if(!frame)continue
    const {tint,gain,scale}=layer
    const size=frame.width*scale[0]
    const mesh=place(key==='shield'?'ram':key,size,frame.alpha*tint[3]*gain)
    const [r,g,b]=frame.rgb.map((v,i)=>v/255*tint[i]*gain)
    mesh.material.color.setRGB(r,g,b)
  }
}

export async function slamPools(scene,quality){
  const loader=new T.TextureLoader()
  const low=quality==='eco'
  const [parts,spirit,fissure,crater,vortex,flash,streak,light,dust,tide,cloud,halo,cracks,band,spiral,rocks]=await Promise.all([
    fetch('assets/lian-po.json').then(r=>r.json()),
    spiritEffects(scene,quality).catch(console.warn),
    ...['ram-fissure','slam-crater','slam-vortex','crystal-glow','blaze','level-glow_shan','slam-dust',
      'magma-tide','cinders-mask','barrage-halo','winter-cracks','halberd-attack-trail-mask','cinders-spiral',
      ...(low?[]:['hammer-rocks'])]
      .map(n=>loader.loadAsync('assets/'+n+'.png'))
  ])
  const pools={glow:glowPool(scene,light)}
  if(spirit)pools.spirit=spirit
  dust.repeat.set(.25,.25)
  dust.offset.set(0,.75)
  pools.smoke=effectPool(scene,parts.punch,dust,{blending:T.AdditiveBlending})
  pools.gauntlet=effectPool(scene,parts.gauntlet,light,{blending:T.AdditiveBlending})
  pools.magma=magmaPool(scene,parts,low,{tide,cloud,vortex,glow:light,halo,crater,cracks,band,rocks})
  pools.tremor=tremorPool(scene,parts,low,{crater,vortex,flash,light,tide,cloud,halo,cracks,band,spiral})
  for(const [name,map] of Object.entries({punch:streak,ram:streak,trail:fissure})){
    const additive=name!=='trail'
    pools[name]=effectPool(scene,parts[name],map,additive?{blending:T.AdditiveBlending}:{})
  }
  pools.punch.motion=parts.punchMotion
  return pools
}

export async function slamModels(scene,game,camera){
  const pools=await slamPools(scene,game.settings.quality)
  function flat(name,p,size,yaw,alpha,y=.13){
    const mesh=pools[name].take(alpha)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible,displayPoint,now=game.time,models,reduced)=>{
    const t=game.time,team=game.player.team
    for(const u of game.heroes){
      if(u.tremor&&u.hp&&!hidden.has(u)&&visible(u))
        pools.tremor.warning(now-u.tremor.start,displayPoint(u),u.team!==team,reduced)
      if(pools.spirit&&u.hero.id===105&&u.hp&&!hidden.has(u)&&visible(u)){
        const body=models?.get(u),heavy=heavyReady(u),full=spiritSpeed(u)>0
        if(body?.visible&&(heavy||full)){
          camera.updateMatrixWorld()
          const age=now-(u.fullSpiritAt??t)
          if(full)pools.spirit.draw(body,camera,false,false,age,reduced)
          pools.spirit.draw(body,camera,true,heavy,heavy?now-(u.heavyAt??t):age,reduced)
        }
      }
      if(!u.magma||hidden.has(u)||!visible(u.magma)||!inSight(game,u.magma,team))continue
      pools.magma.draw(1+now-u.magma.end,u.magma,reduced,false)
    }
    // Windup follows the moving actor until contact. Only a landed punch
    // leaves an afterimage at its original position and bearing.
    for(const s of game.shots){
      if(s.sweep?.kind!=='punch'||s.done)continue
      const u=s.u,m=u.swingMotion
      if(!m||m.contact!==s.meleeAt||hidden.has(u)||!visible(u)||!inSight(game,u,team))continue
      const age=punchContact*(attackClock(u,t,now)-m.start)/(m.contact-m.start)
      punchPose(pools,s.sweep.index,age,displayPoint(u),s.sweep.yaw)
    }
    for(const f of game.fx){
      if(f.sweep?.kind==='punch'){
        if(visible(f.end)&&inSight(game,f.end,team))
          punchPose(pools,f.sweep.index,punchContact+(t===f.start?0:now-f.start),f.end,f.sweep.yaw)
        continue
      }
      if(!f.slam||!(visible(f.p)&&inSight(game,f.p,team)||visible(f.end)&&inSight(game,f.end,team)))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      if(f.slam==='magma'){
        pools.magma.draw(1+now-f.start,f.p,reduced,true)
        continue
      }
      if(f.slam==='ram'){
        const end=sweepEnd(f,displayPoint)
        const dx=end.x-f.p.x,dz=end.y-f.p.y,d=Math.hypot(dx,dz)
        if(!d)continue
        ramLayers(now-f.start,(key,size,opacity)=>{
          if(key==='trail'){
            const mid={x:f.p.x+dx/2,y:f.p.y+dz/2}
            const trail=flat(key,mid,1,-Math.atan2(dz,dx),opacity)
            trail.scale.set(10*d,20*f.r,1)
            return trail
          }
          const mesh=pools[key].take(opacity)
          if(key==='glow'){
            mesh.position.set(end.x,ramMotion.glow.offset[1],end.y)
            mesh.scale.set(size,size,1)
          }else{
            // Local -Z runs from the dome back toward the origin of the dash.
            mesh.position.set(end.x,1.05,end.y)
            mesh.rotation.set(0,Math.atan2(dx,dz),0,'YXZ')
            mesh.scale.set(size,size,d/3.12)
          }
          return mesh
        })
        continue
      }
      pools.tremor.impact(f.slam,now-f.start,f.p,reduced)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}

export async function slamSprites(ctx,game,modeled){
  const [dust,fissure,crater]=await Promise.all((modeled?['slam-dust']:['slam-dust','ram-fissure','slam-crater']).map(async key=>{
    const img=new Image()
    img.src='assets/'+key+'.png'
    await img.decode()
    return img
  }))
  return (screen,s,aspect,hasModels=modeled,displayPoint,now=game.time)=>{
    for(const f of game.fx){
      if(!f.slam||!(inSight(game,f.p,game.player.team)||inSight(game,f.end,game.player.team)))continue
      const dash=f.slam==='ram',end=sweepEnd(f,displayPoint)
      const age=(dash?now:game.time)-f.start
      if(!dash&&hasModels)continue
      const a=age/(dash?f.duration:f.slam==='magma'?.4:.35)
      if(a<0||a>=1)continue
      ctx.save()
      ctx.translate(...screen(f.p))
      ctx.scale(s,s*aspect)
      const dx=end.x-f.p.x,dz=end.y-f.p.y,d=Math.hypot(dx,dz)
      if(dash)ctx.rotate(Math.atan2(dz,dx))
      ctx.globalAlpha=Math.min(1,(1-a)*3)
      if(!hasModels){
        if(dash){
          const frame=particleFrame(ramMotion.trail,age-ramMotion.trail.delay)
          if(frame&&d){
            ctx.save()
            ctx.globalAlpha=frame.alpha
            ctx.rotate(-Math.PI/2)
            ctx.drawImage(fissure,-f.r,0,2*f.r,d)
            ctx.restore()
          }
        }else ctx.drawImage(crater,-f.r,-f.r,2*f.r,2*f.r)
      }
      ctx.globalAlpha*=.62
      const count=dash?8:f.slam==='finish'?11:7
      for(let i=0;i<count;i++){
        const phase=a-i%4*.035
        if(phase<0)continue
        const frame=Math.floor(phase*16),angle=i*2*Math.PI/count+f.start
        const r=f.r*(.25+.72*Math.sqrt(phase))*(.84+.08*(i%3))
        const x=dash?d*(i+.5)/count:r*Math.cos(angle)
        const y=dash?(i%2?1:-1)*r*.8:r*Math.sin(angle)
        const size=f.r*(.14+.044*(i%3))
        ctx.drawImage(dust,frame%4*32,Math.floor(frame/4)*32,32,32,x-size,y-size,2*size,2*size)
      }
      ctx.restore()
    }
  }
}
