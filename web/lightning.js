import {legacyArt} from './assets/devara-link.js'
import {legacyFrame,legacyEndpoints} from './devara-link.js'
import {strikeBatches} from './awakening-effects.js'
import * as T from './lib/three.module.min.js'
import {sparkArt} from './assets/spark.js'
import {particleBatch} from './particle-batch.js'
import {linearValue,curveValue,particleFrame,particleVariation} from './particle-frame.js'
import {effectPool} from './effect-pool.js'
import {rangedPoint} from './ranged.js'
import {inSight} from './vision.js'

// Each ribbon runs along local Z. Its UVs cross the ribbon on V, while
// the APK streak is brightest down the middle of U.
export async function lightningPools(scene,preview=false){
  const [parts,map]=await Promise.all([
    fetch('assets/lightning.json').then(r=>r.json()),
    new T.TextureLoader().loadAsync('assets/healing-streak.png')
  ])
  map.center.set(.5,.5)
  map.rotation=Math.PI/2
  return parts.map(part=>effectPool(scene,part,map,{
    blending:T.AdditiveBlending,alphaMap:preview?map:null
  }))
}

export function arc(pools,start,end,age,color,seed,reduced=false){
  if(age<0||age>=1)return
  const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z
  const ground=Math.hypot(dx,dz),distance=Math.hypot(ground,dy)
  if(distance<.05)return
  const frame=(seed+(reduced?0:Math.floor(age*4)))%pools.length
  const width=Math.min(1.9,.43*distance)
  const bolt=pools[frame].take((1-age)*.95)
  bolt.material.color.set(color)
  bolt.position.copy(start)
  bolt.rotation.set(-Math.atan2(dy,ground),Math.atan2(dx,dz),0,'YXZ')
  bolt.scale.set(width,width,distance)
  return bolt
}

// A link and its flash have independent clocks. Sample from the hit
// timestamp so pausing, seeking or drawing two jumps never advances a peer.
export function sparkBatches(scene,camera,line,glow,impact){
  const links=particleBatch(scene,'Spark link',line,{additive:true})
  const lights=particleBatch(scene,'Spark flash',glow,{additive:true,depthTest:false})
  const bursts=impact&&particleBatch(scene,'Spark impact',impact,{additive:true})
  const {width,color,delay,fps,frames,columns,rows,burst}=sparkArt
  // The gradient turns white before the far end of the line.
  const stops=new Set([0,1,...color.map(([k])=>k)])
  const sections=[...stops].sort((a,b)=>a-b).map(k=>({
    k,half:curveValue(width,k)/2,r:linearValue(color,k,1),
    g:linearValue(color,k,2),b:linearValue(color,k,3)
  }))
  const point=new T.Vector3(),view=new T.Vector3(),normal=new T.Vector3()
  function discharge(end,age,seed){
    const {delays,life,angle,radius,tint,start,frames,columns,rows,size}=burst
    for(const [i,delay] of delays.entries()){
      const elapsed=age-delay
      if(elapsed<0)continue
      const pick=k=>particleVariation(seed,i*5+k)
      const t=elapsed/T.MathUtils.lerp(...life,pick(0))
      if(t>=1)continue
      const theta=pick(1)*2*Math.PI,r=radius*Math.sqrt(pick(2))
      point.set(end.x+r*Math.cos(theta),1,end.z+r*Math.sin(theta))
      const rgba=tint[0].map((value,k)=>T.MathUtils.lerp(value,tint[1][k],pick(3)))
      const frame=Math.floor((start+curveValue(frames,t))%1*columns*rows)
      bursts.add(point,camera.quaternion,size,size,T.MathUtils.lerp(...angle,pick(4)),
        rgba.slice(0,3).map(c=>255*c),rgba[3],frame,columns,rows)
    }
  }
  function draw(start,end,age,duration,reduced,seed=0){
    if(age<0||age>=duration)return
    const flash=!reduced&&particleFrame(sparkArt.glow,age)
    if(flash){
      point.set(end.x,1,end.z)
      lights.add(point,camera.quaternion,flash.width,flash.height,0,flash.rgb,flash.alpha)
    }
    if(bursts&&!reduced)discharge(end,age,seed)
    if(age<delay)return
    view.set(0,0,1).applyQuaternion(camera.quaternion)
    normal.subVectors(end,start).cross(view)
    if(normal.lengthSq()<1e-10)return
    normal.normalize()
    const frame=reduced?0:Math.min(frames-1,Math.floor((age-delay)*fps))
    const row=Math.floor(frame/columns)
    let previous
    for(const p of sections){
      point.lerpVectors(start,end,p.k)
      p.x=point.x;p.y=point.y;p.z=point.z
      p.alpha=reduced?1-age/duration:1
      p.u=(frame%columns+p.k)/columns
      if(previous)links.strip(previous,p,normal.x,normal.z,normal.y,row,rows)
      previous=p
    }
  }
  return {draw,finish(){links.finish();lights.finish();bursts?.finish()}}
}

export function legacyBatch(scene,camera,map){
  const batch=particleBatch(scene,'Legacy lightning',map,{additive:true,depthTest:false})
  const view=new T.Vector3(),normal=new T.Vector3()
  const inverse=camera?null:new T.Matrix4()
  const [,r,g,b]=legacyArt.color[0]
  const [a,z]=legacyArt.width.map(([u,width])=>({u,half:width/2,r,g,b}))
  function draw(start,end,age,duration,reduced,eye=camera){
    const row=legacyFrame(age,duration,reduced)
    if(row==null||start.distanceToSquared(end)<.0025)return
    view.set(0,0,1).applyQuaternion(eye.quaternion)
    if(!camera)view.transformDirection(inverse.copy(scene.matrixWorld).invert())
    normal.subVectors(end,start).cross(view)
    if(normal.lengthSq()<1e-10)return
    if(!camera){
      // The viewer has a short, fixed target and a manually rotated model.
      // Fit the line to the visible hand-to-target span and the shot framing.
      const scale=Math.min(1,normal.length()*.5)/legacyArt.width[1][1]
      a.half=legacyArt.width[0][1]*scale/2
      z.half=legacyArt.width[1][1]*scale/2
    }
    normal.normalize()
    Object.assign(a,{x:start.x,y:start.y,z:start.z})
    Object.assign(z,{x:end.x,y:end.y,z:end.z})
    a.alpha=z.alpha=reduced?1-age/duration:1
    batch.strip(a,z,normal.x,normal.z,normal.y,row,legacyArt.rows)
  }
  return {draw,finish:batch.finish}
}

export async function lightningEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const [pools,link]=await Promise.all([lightningPools(scene),game.heroes.some(u=>u.hero.id===537)?
    loader.loadAsync('assets/devara-link.png').then(map=>legacyBatch(scene,camera,map)).catch(console.warn):null])
  const start=new T.Vector3(),end=new T.Vector3()
  let loading=false,sparks,line,stormLoading=false,storm
  const sheet=()=>line??=loader.loadAsync('assets/spark-line.png')
  return (visible,reduced,flight=game)=>{
    const team=game.player.team
    if(!loading&&(game.heroes.some(u=>u.weapons?.has(1135))||game.fx.some(f=>f.spark))){
      loading=true
      // The flash uses the level-up glow as a substitute for its detached texture.
      const maps=['level-glow_shan']
      if(game.settings.quality!=='eco')maps.push('spark-impact')
      Promise.all([sheet(),...maps.map(name=>loader.loadAsync('assets/'+name+'.png'))])
        .then(textures=>{
          sparks=sparkBatches(scene,camera,...textures)
          game.onReplayAsset?.()
        }).catch(console.warn)
    }
    if(!stormLoading&&(game.heroes.some(u=>u.stormUntil>game.time)||game.fx.some(f=>f.awakening))){
      stormLoading=true
      Promise.all([sheet(),loader.loadAsync('assets/awakening-fork.png')]).then(textures=>{
        storm=strikeBatches(scene,camera,...textures)
        game.onReplayAsset?.()
      }).catch(console.warn)
    }
    for(const s of flight.shots){
      if(!s.thunder&&!s.spark||!visible(s)||!inSight(game,s,team))continue
      const p=rangedPoint(s)
      start.set(s.boltX,s.boltHeight,s.boltY)
      end.set(p.x,s.height,p.y)
      arc(pools,start,end,Math.min(.65,(flight.time-s.flyAt)*1.5),'#9ffaff',Math.floor(s.flyAt*30),reduced)
    }
    for(const f of game.fx){
      if(f.kind!=='bolt')continue
      if(f.legacyLink&&link){
        const [from,to]=legacyEndpoints(game,f,team)
        if(!visible(from)&&!visible(to))continue
        if(!inSight(game,from,team)&&!inSight(game,to,team))continue
        start.set(from.x,f.height,from.y)
        end.set(to.x,f.endHeight,to.y)
        link.draw(start,end,game.time-f.start,f.duration,reduced)
        continue
      }
      // Reign binds its two actor slots. A hidden or respawned actor
      // leaves the line at the original contact instead of revealing it.
      const from=f.reign&&f.owner?.hp&&f.owner.life===f.ownerLife&&!game.concealed(f.owner,team)?f.owner:f.p
      const to=(f.reign||f.awakening)&&f.target?.hp&&f.target.life===f.targetLife&&!game.concealed(f.target,team)?f.target:f.end
      if(!visible(from)&&!visible(to))continue
      if(!inSight(game,from,team)&&!inSight(game,to,team))continue
      start.set(from.x,f.height??1,from.y)
      end.set(to.x,f.endHeight??1,to.y)
      const age=game.time-f.start
      if(f.awakening){
        if(storm)storm.draw(f,age,to,reduced)
        else if(age<.3){
          start.y+=10
          arc(pools,start,end,age/.3,f.color,0,reduced)
        }
      }else if(f.spark&&sparks)sparks.draw(start,end,age,f.duration,reduced,f.start+f.end.x+f.end.y)
      else arc(pools,start,end,age/f.duration,f.color,Math.floor(Math.abs(f.p.x+f.p.y)),reduced)
    }
    link?.finish()
    storm?.finish()
    sparks?.finish()
    for(const pool of pools)pool.finish()
  }
}
