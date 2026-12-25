import * as T from './lib/three.module.min.js'
import {animate,bodyFactory,motion,registerVariation} from './models.js'
import {effectPool} from './effect-pool.js'
import {canvasStage} from './canvas-stage.js'
import {groundAspect} from './terrain.js'
import {fullSight,inSight,sightTeam} from './vision.js'
import {pulseEstimate} from './recovery.js'
import {dewPreview,dewRadius,firstDew,dewRegrowth} from './dew.js'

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
      const left=drop.ready-t,ready=left<=0,ally=fullSight(game)||drop.tower.team===sightTeam(game)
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
  function dispose(){
    stage?.dispose()
    for(const {body,ring,drop} of entries){
      if(models.get(drop)===body)models.delete(drop)
      for(const obj of [body,ring]){
        obj.parent?.remove(obj)
        obj.traverse(m=>{
          if(!m.isMesh&&!m.isSprite)return
          if(m.isMesh)m.geometry.dispose()
          m.material.map?.dispose()
          if(m.material.alphaMap!==m.material.map)m.material.alphaMap?.dispose()
          m.material.dispose()
          m.skeleton?.dispose()
        })
      }
    }
  }
  return {update,paint,dispose}
}

// Use the measured HUD and bar bounds. Try the preferred anchor and
// the edges of nearby obstacles, keeping the marker free for a second tap.
export function dewSlot(x,top,size,width,height,w,h,taken,touch){
  const pad=touch?24:7,above=top-pad-height,below=top+size+pad
  const near=taken.filter(r=>r.bottom>=above-height-80&&r.top<=below+height+80)
  const rows=[above,below],cols=[x-width/2]
  for(const r of near){
    rows.push(r.top-height-4,r.bottom+4)
    cols.push(r.left-width-4,r.right+4)
  }
  let best=Infinity,slot
  for(const y of new Set(rows)){
    const t=Math.round(Math.max(4,Math.min(y,h-height-4)))
    const blockers=near.filter(r=>t+height+3>r.top&&t-3<r.bottom)
    for(const a of cols){
      const l=Math.round(Math.max(4,Math.min(a,w-width-4)))
      let cost=Math.hypot(l+width/2-x,t-above)
      if(cost>=best)continue
      if(t+height>top-pad&&t<below&&l<x+size&&l+width>x-size)cost+=5000
      for(const b of blockers){
        const overlap=Math.min(l+width+3,b.right)-Math.max(l-3,b.left)
        if(overlap>0)cost+=100+overlap*(Math.min(t+height+3,b.bottom)-Math.max(t-3,b.top))
      }
      if(cost<best){
        best=cost
        slot={left:l,right:l+width,top:t,bottom:t+height}
      }
    }
  }
  return slot
}

export function drawDewPreview(ctx,game,{drop,x,top,size},w,h,taken){
  const preview=dewPreview(game,drop)
  const touch=game.input.dewPress===drop
  const lines=[preview?touch?'Tap to collect':'Right-click to collect':'Health and mana full']
  if(preview){
    lines.push('You · +'+pulseEstimate(preview.direct))
    if(preview.shared)lines.push(preview.ally.hero.name+' · +'+pulseEstimate(preview.shared))
  }
  ctx.save()
  ctx.font='bold 13px HoK'
  ctx.textAlign='center'
  const width=Math.min(w-10,Math.max(...lines.map(line=>ctx.measureText(line).width))+24)
  const height=18*lines.length+12
  const area=dewSlot(x,top,size,width,height,w,h,taken,touch)
  const {left,top:y}=area
  ctx.textBaseline='alphabetic'
  if(Math.abs(left+width/2-x)>width/2||Math.abs(y+height/2-top)>height+size+24){
    ctx.beginPath()
    ctx.moveTo(x,top+size/2)
    ctx.lineTo(left+width/2,y+height/2)
    ctx.strokeStyle='#9bffcfaa'
    ctx.lineWidth=1.5
    ctx.stroke()
  }
  ctx.fillStyle='#041a2af2'
  ctx.strokeStyle='#7adfb4'
  ctx.lineWidth=1
  ctx.beginPath()
  if(ctx.roundRect)ctx.roundRect(left,y,width,height,6)
  else ctx.rect(left,y,width,height)
  ctx.fill()
  ctx.stroke()
  lines.forEach((line,i)=>{
    ctx.fillStyle=i===0?'#fff1cf':i===1?'#afffc4':'#a6e6ff'
    ctx.fillText(line,left+width/2,y+19+i*18,width-12)
  })
  ctx.restore()
  return area
}
