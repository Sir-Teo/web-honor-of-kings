import * as T from './lib/three.module.min.js'
import {animate,bodyFactory,motion,registerVariation} from './models.js'
import {effectPool} from './effect-pool.js'
import {canvasStage} from './canvas-stage.js'
import {groundAspect} from './terrain.js'
import {inSight} from './vision.js'
import {dewRadius,firstDew,dewRegrowth} from './dew.js'

export function dewProgress(ready,t){
  const delay=ready===firstDew?firstDew:dewRegrowth
  return Math.min(1,Math.max(0,1-(ready-t)/delay))
}

export async function dewVisuals(game,scene,models,tex,flat){
  const [make,idle,open,data,band]=await Promise.all([
    bodyFactory('dew'),motion('dew','Idle'),motion('dew','Open'),
    fetch('assets/dew-countdown.json').then(r=>r.json()),tex('healing-band')
  ])
  const duration=(open.rows.length-1)/open.rate
  // The mask stream is unidentified. Reuse the APK healing gradient over
  // the countdown prefab's four bands of vertex opacity.
  band.wrapS=T.RepeatWrapping
  const color=new T.Color().fromArray(data.color).multiplyScalar(data.intensity)
  const radius=dewRadius/.407
  const entries=game.dew.map(drop=>{
    const body=make()
    registerVariation(body,idle,open)
    body.name='flower_Idle_mid'
    body.position.set(drop.x,.09,drop.y)
    body.rotation.y=drop.yaw+Math.PI
    models.set(drop,body)
    scene.add(body)
    const ring=effectPool(scene,data,band,{color,blending:T.AdditiveBlending}).take()
    ring.rotation.x=-Math.PI/2
    ring.scale.setScalar(radius)
    if(!flat)ring.position.set(drop.x,.12,drop.y)
    body.visible=ring.visible=false
    return {body,ring,drop}
  })
  function update(visible,reduced,ending){
    const t=game.time
    for(const {body,ring,drop} of entries){
      const left=drop.ready-t,ready=left<=0,ally=drop.tower.team===game.player.team
      body.visible=!!(ending==null&&drop.tower.hp&&(ready||ally)&&visible(drop)&&inSight(game,drop,game.player.team))
      ring.visible=body.visible&&ally
      if(!body.visible)continue
      const growth=dewProgress(drop.ready,t)
      const scale=2.65*(.36+.64*growth)
      body.scale.set(-scale,scale,scale)
      if(ready)animate(body,idle,reduced?0:-left)
      else animate(body,open,reduced?0:Math.max(0,duration-left),false,true)
      if(!ring.visible)continue
      const count=Math.floor(growth*data.sectors)
      ring.geometry.setDrawRange(0,count*(data.index.length/data.sectors))
      ring.material.opacity=ready?1:.73
    }
  }
  let stage,camera,paintedCount,paintedOpacity
  function paint(ctx,screen,s){
    for(const {drop,ring} of entries){
      if(!ring.visible||!ring.geometry.drawRange.count)continue
      if(!stage){
        stage=canvasStage(game.settings.quality)
        stage.setSize(64,64)
        camera=new T.OrthographicCamera(-2,2,2,-2,.1,20)
        camera.position.set(0,10*groundAspect,10*Math.sqrt(1-groundAspect**2))
        camera.lookAt(0,0,0)
      }
      // All drops share the same local projection and artwork. Only a
      // sector boundary or the ready state changes the ring's pixels.
      const {count}=ring.geometry.drawRange,{opacity}=ring.material
      if(count!==paintedCount||opacity!==paintedOpacity){
        stage.render(ring,camera)
        paintedCount=count
        paintedOpacity=opacity
      }
      const [x,y]=screen(drop)
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      ctx.drawImage(stage.domElement,x-2*s,y-2*s,4*s,4*s)
      ctx.restore()
    }
  }
  return {update,paint,dispose(){stage?.dispose()}}
}
